import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { BrowserRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth/AuthProvider'
import App from '../../App'

beforeEach(() => {
  localStorage.setItem('presto-token', 'test-token')
  window.history.replaceState({}, '', '/dashboard')
  vi.restoreAllMocks()
})

it('creates a deck, navigates slides, and deletes the deck', async () => {
  const decks: {
    id: string
    name: string
    description: string
    thumbnail: string
    slides: { id: string; elements: unknown[] }[]
  }[] = []
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (init?.method === 'PUT') {
      const body = JSON.parse(String(init.body)) as { store: { presentations: typeof decks } }
      decks.splice(0, decks.length, ...body.store.presentations)
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store: { presentations: decks } }), { status: 200 })
  })
  render(
    <MantineProvider env="test">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )
  await screen.findByText('No presentations yet. Create your first one.')
  fireEvent.click(screen.getByRole('button', { name: 'New presentation' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Name' }), {
    target: { value: 'Demo deck' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Create' }))
  fireEvent.click(await screen.findByRole('link', { name: /Demo deck.*1 slide/ }))
  await screen.findByRole('heading', { name: 'Demo deck' })
  await screen.findByText('All changes saved')
  expect(decks[0].slides).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: 'Delete slide' }))
  expect(
    await screen.findByText('This is the only slide. Delete the presentation instead.'),
  ).toBeTruthy()
  fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
  fireEvent.click(screen.getByRole('button', { name: 'Edit title' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Presentation title' }), {
    target: { value: 'Revised deck' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save title' }))
  await screen.findByRole('heading', { name: 'Revised deck' })
  await screen.findByText('All changes saved')
  expect(decks[0].name).toBe('Revised deck')
  await waitFor(() => expect(screen.getByRole('button', { name: 'New slide' })).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: 'New slide' }))
  await waitFor(() => expect(window.location.pathname).toMatch(/\/slides\/2$/))
  expect(await screen.findByRole('group', { name: 'Slide 2' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }))
  expect(await screen.findByRole('group', { name: 'Slide 1' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Delete Presentation' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Yes' }))
  await screen.findByText('No presentations yet. Create your first one.')
  await waitFor(() => expect(decks).toHaveLength(0))
  expect(fetchMock).toHaveBeenCalled()
})

it('preserves presentations saved by another tab before creating', async () => {
  const decks: {
    id: string
    name: string
    description: string
    thumbnail: string
    slides: { id: string; elements: unknown[] }[]
  }[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (init?.method === 'PUT') {
      decks.splice(0, decks.length, ...JSON.parse(String(init.body)).store.presentations)
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store: { presentations: decks } }), { status: 200 })
  })
  render(
    <MantineProvider env="test">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )
  await screen.findByText('No presentations yet. Create your first one.')
  decks.push({
    id: 'other',
    name: 'Other tab',
    description: '',
    thumbnail: '',
    slides: [{ id: 'other-slide', elements: [] }],
  })
  fireEvent.click(screen.getByRole('button', { name: 'New presentation' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Name' }), {
    target: { value: 'New deck' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Create' }))
  await screen.findByRole('link', { name: /New deck.*1 slide/ })
  await waitFor(() => expect(decks.map((deck) => deck.name)).toEqual(['Other tab', 'New deck']))
})

it('preserves concurrent deck changes when editing a title', async () => {
  const decks = [
    {
      id: 'first',
      name: 'First deck',
      description: '',
      thumbnail: '',
      slides: [{ id: 'slide-1', elements: [] as unknown[] }],
    },
  ]
  window.history.replaceState({}, '', '/presentations/first/slides/1')
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (init?.method === 'PUT') {
      decks.splice(0, decks.length, ...JSON.parse(String(init.body)).store.presentations)
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store: { presentations: decks } }), { status: 200 })
  })
  render(
    <MantineProvider env="test">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )
  await screen.findByRole('heading', { name: 'First deck' })
  decks[0].slides.push({ id: 'slide-2', elements: [] })
  decks.push({
    id: 'second',
    name: 'Second deck',
    description: '',
    thumbnail: '',
    slides: [{ id: 'slide-3', elements: [] }],
  })
  fireEvent.click(screen.getByRole('button', { name: 'Edit title' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Presentation title' }), {
    target: { value: 'Renamed deck' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save title' }))
  await screen.findByRole('heading', { name: 'Renamed deck' })
  await screen.findByText('All changes saved')
  expect(screen.getByRole('status', { name: '' }).textContent).toContain('All changes saved')
  expect(decks).toHaveLength(2)
  expect(decks[0].slides).toHaveLength(2)
})

it('offers a retry after the dashboard fails to load', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(new Response(JSON.stringify({ store: {} }), { status: 200 }))
  render(
    <MantineProvider env="test">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )
  expect(await screen.findByText('Could not load presentations.')).toBeTruthy()
  fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('No presentations yet. Create your first one.')).toBeTruthy()
})

it('offers a retry after the editor fails to load', async () => {
  window.history.replaceState({}, '', '/presentations/first/slides/1')
  vi.spyOn(globalThis, 'fetch')
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          store: {
            presentations: [
              {
                id: 'first',
                name: 'First deck',
                description: '',
                thumbnail: '',
                slides: [{ id: 'slide-1', elements: [] }],
              },
            ],
          },
        }),
        { status: 200 },
      ),
    )
  render(
    <MantineProvider env="test">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )
  expect(await screen.findByText('Could not load presentation.')).toBeTruthy()
  fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('heading', { name: 'First deck' })).toBeTruthy()
})
