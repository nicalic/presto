import { useEffect, useState, type ReactNode } from 'react'
import { logout } from './api'
import { AuthContext } from './context-value'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => localStorage.getItem('presto-token'))
  const [signedOut, setSignedOut] = useState(false)

  useEffect(() => {
    const handleInvalidToken = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== token) return
      localStorage.removeItem('presto-token')
      setSignedOut(false)
      setToken(null)
    }
    window.addEventListener('presto-invalid-token', handleInvalidToken)
    return () => window.removeEventListener('presto-invalid-token', handleInvalidToken)
  }, [token])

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
