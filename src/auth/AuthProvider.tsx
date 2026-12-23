import { useState, type ReactNode } from 'react'
import { logout } from './api'
import { AuthContext } from './context-value'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => localStorage.getItem('presto-token'))
  const [signedOut, setSignedOut] = useState(false)

  function signIn(value: string) {
    localStorage.setItem('presto-token', value)
    setSignedOut(false)
    setToken(value)
  }

  /**
   * Clears the local session only after the server confirms logout, keeping the user signed
   * in if the request fails.
   */
  async function signOut() {
    if (!token) return
    await logout(token)
    localStorage.removeItem('presto-token')
    setSignedOut(true)
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ token, signedOut, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
