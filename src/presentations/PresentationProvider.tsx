import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../auth/context-value'
import { PresentationContext, type SaveStatus } from './context-value'
import {
  applyPresentationChanges,
  collectPresentationChanges,
  type PresentationChanges,
} from './presentationChanges'
import { useElementHistory } from './history/useElementHistory'
import { getStore, updateStore, type PrestoStore } from './store'

export function PresentationProvider({ onError }: { onError: (_message: string) => void }) {
  const { token } = useAuth()
  const [store, setStore] = useState<PrestoStore | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [reload, setReload] = useState(0)
  const localStore = useRef<PrestoStore | null>(null)
  const pending = useRef<PresentationChanges>(new Map())
  const session = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const { reset: resetHistory, ...elementHistory } = useElementHistory(
    mutate,
    () => localStore.current,
  )

  useEffect(() => {
    if (!token) return

    const generation = ++session.current
    let active = true

    getStore(token)
      .then((value) => {
        if (active) {
          if (generation !== session.current) return
          pending.current.clear()
          resetHistory()
          localStore.current = value
          setStore(value)
          setLoadError(null)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          const message = error instanceof Error ? error.message : 'Could not load presentations.'
          setLoadError(message)
          onError(message)
        }
      })

    return () => {
      active = false
      session.current++
    }
  }, [token, reload, onError])

  function retryLoad() {
    setLoadError(null)
    setReload((value) => value + 1)
  }

  function enqueueSave(): Promise<void> {
    const generation = session.current
    setSaveStatus('saving')

    const operation = queue.current.then(async () => {
      if (!token || generation !== session.current) return

      setSaveStatus('saving')

      const batch = new Map(pending.current)
      if (!batch.size) {
        setSaveStatus('saved')
        return
      }

      try {
        const saved = await updateStore(token, (remote) => applyPresentationChanges(remote, batch))
        if (generation !== session.current) return

        for (const [id, value] of batch) {
          if (pending.current.get(id) === value) pending.current.delete(id)
        }

        const current = applyPresentationChanges(saved, pending.current)
        localStore.current = current
        setStore(current)
        setSaveStatus(pending.current.size ? 'saving' : 'saved')
      } catch (error) {
        if (generation === session.current) setSaveStatus('error')
        throw error
      }
    })

    queue.current = operation.catch(() => undefined)
    return operation
  }

  function mutate(change: (_current: PrestoStore) => PrestoStore): Promise<PrestoStore> {
    const before = localStore.current
    if (!token || !before) throw new Error('Presentations have not loaded yet.')

    const updated = change(before)

    collectPresentationChanges(before, updated, pending.current)
    localStore.current = updated
    setStore(updated)
    return enqueueSave().then(() => updated)
  }

  function retrySave() {
    void enqueueSave().catch((error: unknown) =>
      onError(error instanceof Error ? error.message : 'Could not save presentations.'),
    )
  }

  return (
    <PresentationContext.Provider
      value={{ store, loadError, saveStatus, retryLoad, retrySave, mutate, elementHistory }}
    >
      <Outlet />
    </PresentationContext.Provider>
  )
}
