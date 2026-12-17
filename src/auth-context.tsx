import { useState, type ReactNode } from 'react'
import { logout } from './auth'
import { AuthContext } from './auth-context-value'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => localStorage.getItem('presto-token'))
  const [signedOut, setSignedOut] = useState(false)

  function signIn(value: string) {
    localStorage.setItem('presto-token', value)
    setSignedOut(false)
    setToken(value)
  }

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
