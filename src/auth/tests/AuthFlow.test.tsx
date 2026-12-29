import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { BrowserRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import App from '../../App'
import { AuthProvider } from '../AuthProvider'

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState({}, '', '/')
  vi.restoreAllMocks()
})

function mount() {
  render(
    <MantineProvider>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )
}

function passwordField(name: string) {
  // Mantine PasswordInput wraps the native input, so its label is not directly queryable in jsdom.
  const input = document.querySelector<HTMLInputElement>(`input[name="${name}"]`)
  if (!input) throw new Error(`Missing ${name} field`)
  return input
}

it('registers and logs out through the backend', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ token: 'example-token' }), { status: 200 }),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify({ store: {} }), { status: 200 }))
    .mockResolvedValueOnce(new Response('{}', { status: 200 }))
  mount()
  fireEvent.click(screen.getByRole('link', { name: 'Get started' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Alex' } })
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'alex@example.com' },
  })
  fireEvent.change(passwordField('password'), { target: { value: 'secret123' } })
  fireEvent.change(passwordField('confirmPassword'), { target: { value: 'secret123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))
  await screen.findByRole('heading', { name: 'Dashboard' })
  expect(window.location.pathname).toBe('/dashboard')
  expect(localStorage.getItem('presto-token')).toBe('example-token')
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
  await waitFor(() => expect(localStorage.getItem('presto-token')).toBeNull())
  expect(window.location.pathname).toBe('/')
  await screen.findByRole('heading', { name: /Your next great idea/ })
  expect(localStorage.getItem('presto-token')).toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(3)
})

it('rejects mismatched passwords before requesting registration', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch')
  window.history.replaceState({}, '', '/register')
  mount()
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Alex' } })
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'alex@example.com' },
  })
  fireEvent.change(passwordField('password'), { target: { value: 'secret123' } })
  fireEvent.change(passwordField('confirmPassword'), { target: { value: 'different' } })
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))
  expect(await screen.findByText('Passwords do not match.')).toBeTruthy()
  expect(fetchMock).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByText('Passwords do not match.')).toBeNull())
})

it('logs in through form submission and displays a dismissible server error', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 400 }),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify({ token: 'login-token' }), { status: 200 }))
  window.history.replaceState({}, '', '/login')
  mount()
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'alex@example.com' },
  })
  fireEvent.change(passwordField('password'), { target: { value: 'secret123' } })
  fireEvent.submit(screen.getByRole('button', { name: 'Log in' }).closest('form')!)
  expect(await screen.findByText('Invalid credentials')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByText('Invalid credentials')).toBeNull())
  fireEvent.submit(screen.getByRole('button', { name: 'Log in' }).closest('form')!)
  await screen.findByRole('heading', { name: 'Dashboard' })
})

it('redirects an unauthenticated dashboard visit to login', async () => {
  window.history.replaceState({}, '', '/dashboard')
  mount()
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy()
  expect(window.location.pathname).toBe('/login')
})

it('returns to login when the saved token is rejected by the backend', async () => {
  localStorage.setItem('presto-token', 'old-token')
  window.history.replaceState({}, '', '/dashboard')
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({ error: 'Invalid token' }), { status: 403 }),
  )
  mount()
  await screen.findByRole('heading', { name: 'Log in' })
  expect(localStorage.getItem('presto-token')).toBeNull()
})
