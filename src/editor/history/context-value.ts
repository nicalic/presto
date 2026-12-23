import { createContext, useContext } from 'react'
import type { ElementHistoryApi } from './useElementHistory'
import type { PrestoStore } from '../../presentations/store'

type EditorSessionValue = {
  elementHistory: ElementHistoryApi
  restoreRevision: (_presentationId: string, _revisionId: string) => PrestoStore
}

export const EditorSessionContext = createContext<EditorSessionValue | null>(null)

export function useEditorSession() {
  const context = useContext(EditorSessionContext)
  if (!context) throw new Error('useEditorSession must be used inside EditorSessionProvider')
  return context
}
