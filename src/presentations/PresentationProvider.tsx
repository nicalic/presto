import { useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '../auth/context-value'
import { PresentationContext } from './context-value'
import { useElementHistory } from '../editor/history/useElementHistory'
import { usePresentationPersistence } from './persistence/usePresentationPersistence'

type Props = { onError: (_message: string) => void; children?: ReactNode }

function PresentationSession({ onError, children }: Props) {
  const { token } = useAuth()
  const persistence = usePresentationPersistence(token, onError)
  const { reset, ...elementHistory } = useElementHistory(
    persistence.applyChange,
    persistence.getCurrentStore,
  )

  /**
   * Restores a copy of the saved content and clears undo history so old edits cannot undo
   * the restoration.
   */
  function restoreRevision(presentationId: string, revisionId: string) {
    const accepted = persistence.applyChange((store) => ({
      ...store,
      presentations: store.presentations.map((presentation) => {
        if (presentation.id !== presentationId) return presentation
        const revision = presentation.revisions?.find((item) => item.id === revisionId)
        if (!revision) throw new Error('This revision no longer exists.')
        return { ...presentation, ...structuredClone(revision.content) }
      }),
    }))
    reset(presentationId)
    return accepted
  }

  return (
    <PresentationContext.Provider value={{ ...persistence, elementHistory, restoreRevision }}>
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
