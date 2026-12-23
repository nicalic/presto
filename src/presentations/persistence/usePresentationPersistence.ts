import { useEffect, useRef, useState } from 'react'
import { useDebouncedCallback } from '@mantine/hooks'
import { useMutation, useQuery } from '@tanstack/react-query'
import { getStore, updateStore, type PrestoStore } from '../store'
import {
  applyPresentationChanges,
  collectPresentationChanges,
  type PresentationChanges,
} from '../presentationChanges'
import { captureRevisions } from '../revisions/revisions'
import type { SaveStatus } from '../context-value'

export const AUTOSAVE_DELAY = 2000

/** Keeps edits visible immediately and saves them after two seconds without further changes. */
export function usePresentationPersistence(
  token: string | null,
  onError: (_message: string) => void,
) {
  const query = useQuery({
    queryKey: ['presentations', token],
    queryFn: () => getStore(token!),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const mutation = useMutation({
    mutationFn: (batch: PresentationChanges) =>
      updateStore(token!, (remote) => applyPresentationChanges(remote, batch)),
    scope: { id: 'presto-store' },
    retry: false,
  })
  const [local, setLocal] = useState<PrestoStore | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const latest = useRef<PrestoStore | null>(null)
  const pending = useRef<PresentationChanges>(new Map())
  const flight = useRef<Promise<void> | null>(null)
  const scheduled = useDebouncedCallback(
    () => {
      void flushSave().catch(() => undefined)
    },
    { delay: AUTOSAVE_DELAY, flushOnUnmount: true },
  )

  useEffect(() => {
    if (query.error) onError(query.error.message)
  }, [query.error, onError])

  function getCurrentStore() {
    return latest.current || query.data || null
  }

  /**
   * Saves pending changes, waiting for any earlier request to finish. Failed changes stay
   * pending for retry.
   */
  async function flushSave(): Promise<void> {
    scheduled.cancel()
    if (flight.current) {
      await flight.current
      return flushSave()
    }
    if (!pending.current.size) return

    const batch = new Map(pending.current)
    setSaveStatus('saving')
    const operation = mutation
      .mutateAsync(batch)
      .then((saved) => {
        for (const [id, change] of batch) {
          if (pending.current.get(id) === change) pending.current.delete(id)
        }
        const current = applyPresentationChanges(saved, pending.current)
        latest.current = current
        setLocal(current)
        setSaveStatus(pending.current.size ? 'saving' : 'saved')
      })
      .catch((error: unknown) => {
        setSaveStatus('error')
        onError(error instanceof Error ? error.message : 'Could not save presentations.')
        throw error
      })
      .finally(() => {
        if (flight.current === operation) flight.current = null
      })
    flight.current = operation
    await operation
  }

  /**
   * Applies a local edit and schedules autosave. The returned promise does not wait for the
   * server.
   */
  function mutate(change: (_current: PrestoStore) => PrestoStore): Promise<PrestoStore> {
    const before = getCurrentStore()
    if (!token || !before) throw new Error('Presentations have not loaded yet.')

    const changed = change(before)
    if (changed === before) return Promise.resolve(before)

    const updated = captureRevisions(before, changed)
    collectPresentationChanges(before, updated, pending.current)
    latest.current = updated
    setLocal(updated)
    setSaveStatus('saving')
    scheduled()
    return Promise.resolve(updated)
  }

  return {
    store: local || query.data || null,
    loadError: query.error?.message || null,
    saveStatus,
    retryLoad: () => {
      void query.refetch()
    },
    retrySave: () => {
      void flushSave().catch(() => undefined)
    },
    mutate,
    flushSave,
    getCurrentStore,
  }
}
