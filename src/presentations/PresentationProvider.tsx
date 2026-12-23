import { useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '../auth/context-value'
import { PresentationContext } from './context-value'
import { usePresentationPersistence } from './persistence/usePresentationPersistence'

type Props = { onError: (_message: string) => void; children?: ReactNode }

function PresentationSession({ onError, children }: Props) {
  const { token } = useAuth()
  const persistence = usePresentationPersistence(token, onError)

  return (
    <PresentationContext.Provider value={persistence}>
      {children || <Outlet />}
    </PresentationContext.Provider>
  )
}

/**
 * Shares presentation state across routes. Changing the login token starts a fresh editing
 * session.
 */
export function PresentationProvider(props: Props) {
  const { token } = useAuth()
  const [client] = useState(() => new QueryClient())

  return (
    <QueryClientProvider client={client}>
      <PresentationSession key={token} {...props} />
    </QueryClientProvider>
  )
}
