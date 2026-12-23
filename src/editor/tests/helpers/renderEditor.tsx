import { render, screen } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { BrowserRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { AuthProvider } from '../../../auth/AuthProvider'
import App from '../../../App'
import type { Presentation, PrestoStore } from '../../../presentations/store'

export async function renderEditor(presentation: Presentation, others: Presentation[] = []) {
  let store: PrestoStore = { presentations: [presentation, ...others] }
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (init?.method === 'PUT') {
      store = JSON.parse(String(init.body)).store as PrestoStore
      return new Response('{}', { status: 200 })
    }
    return new Response(JSON.stringify({ store }), { status: 200 })
  })

  localStorage.setItem('presto-token', 'test-token')
  window.history.replaceState({}, '', `/presentations/${presentation.id}/slides/1`)
  render(
    <MantineProvider env="test">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>,
  )
  await screen.findByRole('heading', { name: presentation.name })

  return { getStore: () => store }
}
