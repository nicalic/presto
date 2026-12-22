import { useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '../auth/context-value'
import { PresentationContext } from './context-value'
import { useElementHistory } from './history/useElementHistory'
import { usePresentationPersistence } from './persistence/usePresentationPersistence'

type Props = { onError: (_message: string) => void; children?: ReactNode }

function PresentationSession({ onError, children }: Props) {
  const { token } = useAuth()
  const persistence = usePresentationPersistence(token, onError)
  const elementHistory = useElementHistory(persistence.mutate, persistence.getCurrentStore)

  return (
    <PresentationContext.Provider value={{ ...persistence, elementHistory }}>
      {children || <Outlet />}
    </PresentationContext.Provider>
  )
}

export function PresentationProvider(props: Props) {
  const { token } = useAuth()
  const [client] = useState(() => new QueryClient())

  return (
    <QueryClientProvider client={client}>
      <PresentationSession key={token} {...props} />
    </QueryClientProvider>
  )
}
