import type { ReactNode } from 'react'
import { usePresentations } from '../../presentations/context-value'
import { restoreRevisionContent } from '../../presentations/revisions/revisions'
import { useElementHistory } from './useElementHistory'
import { EditorSessionContext } from './context-value'

/** Keeps editor history across route changes without making persistence depend on editing controls. */
export function EditorSessionProvider({ children }: { children: ReactNode }) {
  const { applyChange, getCurrentStore } = usePresentations()
  const { reset, ...elementHistory } = useElementHistory(applyChange, getCurrentStore)

  /** Starts a fresh undo history only after the revision has been accepted as a local edit. */
  function restoreRevision(presentationId: string, revisionId: string) {
    const store = applyChange((current) =>
      restoreRevisionContent(current, presentationId, revisionId),
    )
    reset(presentationId)
    return store
  }

  return (
    <EditorSessionContext.Provider value={{ elementHistory, restoreRevision }}>
      {children}
    </EditorSessionContext.Provider>
  )
}
