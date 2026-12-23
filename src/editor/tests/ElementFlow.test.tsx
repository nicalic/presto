import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth/AuthProvider'
import App from '../../App'
import { newPresentation, type PrestoStore } from '../../presentations/store'

afterEach(() => vi.restoreAllMocks())

it('adds, edits, persists, and right-click deletes a text element', async () => {
  const deck = newPresentation('Element demo', '', '')
  let store: PrestoStore = { presentations: [deck] }
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (init?.method === 'PUT') {
      store = JSON.parse(String(init.body)).store as PrestoStore
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store }), { status: 200 })
  })
  localStorage.setItem('presto-token', 'test-token')
  window.history.replaceState({}, '', `/presentations/${deck.id}/slides/1`)

  render(
    <MantineProvider env="test">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )

  fireEvent.click(await screen.findByRole('button', { name: 'Add Element' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Text' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Text' }), {
    target: { value: 'Hello slides' },
  })

  fireEvent.click(screen.getByRole('button', { name: 'Add element' }))
  const block = await screen.findByRole('group', { name: 'text element' })

  expect(block).toHaveTextContent('Hello slides')
  await screen.findByText('All changes saved')
  expect(store.presentations[0].slides[0].elements[0]).toMatchObject({
    type: 'text',
    x: 0,
    y: 0,
    text: 'Hello slides',
  })

  fireEvent.keyDown(block, { key: 'Enter' })
  const input = await screen.findByRole('textbox', { name: 'Text' })

  expect(screen.queryByRole('textbox', { name: 'Width (%)' })).not.toBeInTheDocument()

  fireEvent.change(input, { target: { value: 'Updated text' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save element' }))

  await waitFor(() => expect(block).toHaveTextContent('Updated text'))

  await screen.findByText('All changes saved')
  expect(store.presentations[0].slides[0].elements[0]).toMatchObject({ text: 'Updated text' })

  fireEvent.contextMenu(block)

  await waitFor(() =>
    expect(screen.queryByRole('group', { name: 'text element' })).not.toBeInTheDocument(),
  )

  await screen.findByText('All changes saved')
  expect(store.presentations[0].slides[0].elements).toEqual([])
})
