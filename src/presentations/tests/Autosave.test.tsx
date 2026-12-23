import '@testing-library/jest-dom/vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth/AuthProvider'
import { PresentationProvider } from '../PresentationProvider'
import { usePresentations } from '../context-value'
import { newPresentation } from '../store'

function Harness() {
  const { store, applyChange, saveStatus, retrySave } = usePresentations()
  if (!store) return <p>Loading</p>
  return (
    <>
      <p>{store.presentations[0].name}</p>
      <p>{saveStatus}</p>
      <button
        onClick={() => {
          applyChange((current) => ({
            ...current,
            presentations: current.presentations.map((item) => ({
              ...item,
              name: item.name + '!',
            })),
          }))
        }}
      >
        Edit
      </button>
      <button onClick={retrySave}>Retry</button>
    </>
  )
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('debounces rapid changes into one save and preserves them after a failure', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  let store = { presentations: [newPresentation('Deck', '', '')] }
  let writes = 0,
    fail = true
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (init?.method === 'PUT') {
      writes++
      if (fail) return new Response('{"error":"Offline"}', { status: 500 })
      store = JSON.parse(String(init.body)).store
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store }), { status: 200 })
  })
  localStorage.setItem('presto-token', 'test-token')
  const onError = vi.fn()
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
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10)
  })

  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1500)
  })
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1999)
  })
  expect(writes).toBe(0)
  expect(screen.getByText('Deck!!')).toBeInTheDocument()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10)
  })
  expect(writes).toBe(1)
  expect(screen.getByText('error')).toBeInTheDocument()
  expect(screen.getByText('Deck!!')).toBeInTheDocument()

  fail = false
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10)
  })
  expect(writes).toBe(2)
  expect(store.presentations[0].name).toBe('Deck!!')
  expect(screen.getByText('saved')).toBeInTheDocument()
  expect(onError).toHaveBeenCalledWith('Offline')
})
