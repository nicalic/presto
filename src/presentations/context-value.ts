import { createContext, useContext } from 'react'
import type { ElementHistoryApi } from '../editor/history/useElementHistory'
import type { PrestoStore } from './store'

import type { SaveStatus } from './persistence/PresentationPersistence'
export type { SaveStatus } from './persistence/PresentationPersistence'
export type PresentationContextValue = {
  elementHistory: ElementHistoryApi
  store: PrestoStore | null
  loadError: string | null
  saveStatus: SaveStatus
  flushSave: () => Promise<void>
  restoreRevision: (_presentationId: string, _revisionId: string) => PrestoStore
  retryLoad: () => void
  retrySave: () => void
  applyChange: (_change: (_current: PrestoStore) => PrestoStore) => PrestoStore
}

export const PresentationContext = createContext<PresentationContextValue | null>(null)

export function usePresentations() {
  const context = useContext(PresentationContext)
  if (!context) throw new Error('usePresentations must be used inside PresentationProvider')
  return context
}
