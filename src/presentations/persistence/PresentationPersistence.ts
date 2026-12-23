import type { PrestoStore } from '../store'

import {
  applyPresentationChanges,
  collectPresentationChanges,
  type PresentationChanges,
} from '../presentationChanges'
import { captureRevisions } from '../revisions/revisions'

export type SaveStatus = 'saved' | 'saving' | 'error'

export type PersistenceSnapshot = {
  savedStore: PrestoStore | null
  store: PrestoStore | null
  saveStatus: SaveStatus
  saveError: string | null
}
type Save = (_changes: PresentationChanges) => Promise<PrestoStore>

/** Owns the saved snapshot, pending edits, and save requests independently of React. */
export function createPresentationPersistence(initial: PrestoStore | null, save: Save) {
  let snapshot: PersistenceSnapshot = {
    savedStore: initial,
    store: initial,
    saveStatus: 'saved',
    saveError: null,
  }
  let pending: PresentationChanges = new Map()
  let flight: Promise<void> | null = null
  const listeners = new Set<() => void>()

  function publish(next: PersistenceSnapshot) {
    snapshot = next
    listeners.forEach((listener) => listener())
  }

  /** Accepts an immutable local edit; the hook decides when to send it to the server. */
  function applyChange(change: (_store: PrestoStore) => PrestoStore) {
    const before = snapshot.store
    if (!before) throw new Error('Presentations have not loaded yet.')
    const changed = change(before)
    if (changed === before) return changed
    const store = captureRevisions(before, changed)
    collectPresentationChanges(before, store, pending)
    publish({ ...snapshot, store, saveStatus: 'saving', saveError: null })
    return store
  }

  /** Serializes saves and leaves newer edits pending when an earlier request succeeds. */
  async function savePending(): Promise<void> {
    if (flight) {
      await flight
      return savePending()
    }
    if (!pending.size) return
    const batch = new Map(pending)
    publish({ ...snapshot, saveStatus: 'saving', saveError: null })
    const operation = save(batch)
      .then((savedStore) => {
        snapshot = { ...snapshot, savedStore }
        const remaining = new Map(pending)
        for (const [id, change] of batch) {
          if (remaining.get(id) === change) remaining.delete(id)
        }
        const store = applyPresentationChanges(savedStore, remaining)
        pending = remaining
        publish({
          savedStore,
          store,
          saveStatus: pending.size ? 'saving' : 'saved',
          saveError: null,
        })
      })
      .catch((error: unknown) => {
        publish({
          ...snapshot,
          saveStatus: 'error',
          saveError: error instanceof Error ? error.message : 'Could not save presentations.',
        })
        throw error
      })
      .finally(() => {
        flight = null
      })
    flight = operation
    await operation
  }

  /** Used before preview or logout: also saves edits accepted while a request was running. */
  async function flush() {
    do {
      await savePending()
    } while (pending.size)
  }

  return {
    getSnapshot: () => snapshot,
    /** Accepts the initial server load once; later query refreshes must not replace pending edits. */
    initialize(store: PrestoStore) {
      if (!snapshot.store) publish({ ...snapshot, savedStore: store, store })
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    applyChange,
    savePending,
    flush,
  }
}
