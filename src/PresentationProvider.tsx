import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from './auth-context-value'
import { PresentationContext, type SaveStatus } from './presentation-context-value'
import { getStore, updateStore, type PrestoStore } from './presentations'

export function PresentationProvider({ onError }: { onError: (_message: string) => void }) {
  const { token } = useAuth()
  const [store, setStore] = useState<PrestoStore | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [reload, setReload] = useState(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    if (!token) return
    let active = true
    getStore(token)
      .then((value) => {
        if (active) {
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
    }
  }, [token, reload, onError])

  function retryLoad() {
    setLoadError(null)
    setReload((value) => value + 1)
  }

  function mutate(change: (_current: PrestoStore) => PrestoStore): Promise<PrestoStore> {
    if (!token || !store) return Promise.reject(new Error('Presentations have not loaded yet.'))
    setSaveStatus('saving')
    const operation = queue.current
      .then(() => updateStore(token, change))
      .then((updated) => {
        setStore(updated)
        setSaveStatus('saved')
        return updated
      })
      .catch((error: unknown) => {
        setSaveStatus('error')
        throw error
      })
    queue.current = operation.catch(() => undefined)
    return operation
  }

  return (
    <PresentationContext.Provider value={{ store, loadError, saveStatus, retryLoad, mutate }}>
      <Outlet />
    </PresentationContext.Provider>
  )
}
