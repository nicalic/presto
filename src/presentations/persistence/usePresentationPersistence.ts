import { useEffect, useState, useSyncExternalStore } from 'react'
import { useDebouncedCallback } from '@mantine/hooks'
import { useMutation, useQuery } from '@tanstack/react-query'
import { getStore, updateStore, type PrestoStore } from '../store'
import { applyPresentationChanges, type PresentationChanges } from '../presentationChanges'
import { createPresentationPersistence } from './PresentationPersistence'

export const AUTOSAVE_DELAY = 2000

/** Connects the persistence controller to initial loading, network requests, and debounced saves. */
export function usePresentationPersistence(
  token: string | null,
  onError: (_message: string) => void,
) {
  // Query data is used only to initialize the controller; it is never the editable draft.
  const query = useQuery({
    queryKey: ['presentations', token],
    queryFn: () => getStore(token!),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const { mutateAsync } = useMutation({
    mutationFn: (batch: PresentationChanges) =>
      updateStore(token!, (remote) => applyPresentationChanges(remote, batch)),
    scope: { id: 'presto-store' },
    retry: false,
  })
  const [controller] = useState(() => createPresentationPersistence(null, mutateAsync))
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot)
  const scheduled = useDebouncedCallback(
    () => {
      void controller.savePending().catch(() => undefined)
    },
    { delay: AUTOSAVE_DELAY, flushOnUnmount: true },
  )

  useEffect(() => {
    if (query.data) controller.initialize(query.data)
  }, [query.data, controller])
  useEffect(() => {
    if (query.error && query.error.message.toLowerCase() !== 'invalid token')
      onError(query.error.message)
  }, [query.error, onError])
  useEffect(() => {
    if (snapshot.saveError) onError(snapshot.saveError)
  }, [snapshot.saveError, onError])

  /** Applies an edit synchronously; only a real change restarts the autosave timer. */
  function applyChange(change: (_current: PrestoStore) => PrestoStore) {
    const before = controller.getSnapshot().store
    const store = controller.applyChange(change)
    if (store !== before) scheduled()
    return store
  }

  /** Bypasses the debounce and waits until all pending edits have been saved. */
  async function flushSave() {
    scheduled.cancel()
    await controller.flush()
  }

  return {
    store: snapshot.store,
    loadError: query.error?.message || null,
    saveStatus: snapshot.saveStatus,
    retryLoad: () => {
      if (!snapshot.store) void query.refetch()
    },
    retrySave: () => {
      void flushSave().catch(() => undefined)
    },
    applyChange,
    flushSave,
    getCurrentStore: () => controller.getSnapshot().store,
  }
}
