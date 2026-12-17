import { createContext, useContext } from 'react'

type AuthContextValue = {
  token: string | null
  signedOut: boolean
  signIn: (_token: string) => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
