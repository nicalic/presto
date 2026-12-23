import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth/AuthProvider'
import { PresentationProvider } from '../PresentationProvider'
import { usePresentations } from '../context-value'
import { newPresentation, type PrestoStore } from '../store'
import { newElement } from '../../slides/elements/model'
import { addElement, updateElement, updateSlideElements } from '../../editor/operations'

const deck = newPresentation('Demo', '', '')
const slideId = deck.slides[0].id
const element = {
  ...newElement('text'),
  type: 'text' as const,
  text: 'Hello',
  fontSize: 1,
  color: '#000000',
}
const onError = vi.fn()
afterEach(() => vi.restoreAllMocks())

function Harness() {
  const { store, mutate, saveStatus, retrySave } = usePresentations()
  if (!store) return <p>Loading</p>

  const change = (edit: boolean) => {
    void mutate((current) =>
      updateSlideElements(
        current,
        deck.id,
        slideId,
        edit ? updateElement({ ...element, text: 'Edited' }) : addElement(element),
      ),
    ).catch(onError)
  }

  return (
    <>
      <p>{saveStatus}</p>
      <p>{JSON.stringify(store.presentations[0].slides[0].elements)}</p>
      <button onClick={() => change(false)}>Add</button>
      <button onClick={() => change(true)}>Edit</button>
      <button onClick={retrySave}>Retry saving</button>
    </>
  )
}

function setup(fetch: typeof globalThis.fetch) {
  localStorage.setItem('presto-token', 'test-token')
  vi.spyOn(globalThis, 'fetch').mockImplementation(fetch)

  render(
    <MemoryRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PresentationProvider onError={onError} />}>
            <Route path="/" element={<Harness />} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

it('keeps edits visible after a save failure and retries the retained changes', async () => {
  let remote: PrestoStore = { presentations: [deck] },
    fail = true

  setup(async (_url, init) => {
    if (init?.method === 'PUT') {
      if (fail) return new Response('{"error":"Save failed"}', { status: 500 })
      remote = JSON.parse(String(init.body)).store as PrestoStore
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store: remote }), { status: 200 })
  })

  fireEvent.click(await screen.findByRole('button', { name: 'Add' }))
  await screen.findByText('error')

  expect(screen.getByText(/"text":"Hello"/)).toBeInTheDocument()
  expect(remote.presentations[0].slides[0].elements).toEqual([])
  fail = false

  fireEvent.click(screen.getByRole('button', { name: 'Retry saving' }))
  await screen.findByText('saved')

  expect(remote.presentations[0].slides[0].elements).toEqual([element])
})

it('accepts edits during an in-flight save without snapping back or losing the newer edit', async () => {
  let remote: PrestoStore = { presentations: [deck] }
  let complete: (() => void) | undefined
  let puts = 0

  setup(async (_url, init) => {
    if (init?.method === 'PUT') {
      puts++
      if (puts === 1)
        await new Promise<void>((resolve) => {
          complete = resolve
        })
      remote = JSON.parse(String(init.body)).store as PrestoStore
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store: remote }), { status: 200 })
  })

  fireEvent.click(await screen.findByRole('button', { name: 'Add' }))

  await waitFor(() => expect(complete).toBeDefined())

  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))

  expect(screen.getByText(/"text":"Edited"/)).toBeInTheDocument()
  complete!()
  await screen.findByText('saved')

  expect(remote.presentations[0].slides[0].elements[0]).toMatchObject({ text: 'Edited' })
})
