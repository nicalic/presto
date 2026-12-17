import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './auth-context-value'

export function ProtectedRoute() {
  const { token, signedOut } = useAuth()
  return token ? <Outlet /> : <Navigate to={signedOut ? '/' : '/login'} replace />
}
