import { useState } from 'react'
import { Button } from '@mantine/core'
import { useAuth } from './context-value'
import { usePresentations } from '../presentations/context-value'

export function SaveAndLogoutButton({ onError }: { onError: (_message: string) => void }) {
  const { signOut } = useAuth()
  const { flushSave } = usePresentations()
  const [busy, setBusy] = useState(false)

  /**
   * Saves pending edits before signing out. If saving fails, the user stays signed in and
   * can retry.
   */
  async function logout() {
    setBusy(true)
    try {
      await flushSave()
      await signOut()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not log out. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="default" onClick={logout} loading={busy}>
      Log out
    </Button>
  )
}
