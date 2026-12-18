import { useState } from 'react'
import { Alert, Anchor, Button, Group, Modal } from '@mantine/core'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/context-value'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { PresentationProvider } from './presentations/PresentationProvider'
import { AuthPage } from './auth/AuthPage'
import { DashboardPage } from './presentations/pages/DashboardPage'
import { LandingPage } from './pages/LandingPage'
import { PresentationPage } from './presentations/pages/PresentationPage'
import './App.css'

function App() {
  const { token, signIn, signOut } = useAuth()
  const [error, setError] = useState('')

  async function handleSignOut() {
    try {
      await signOut()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not log out. Please try again.')
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <Anchor component={Link} to="/" className="brand">
          ✦ Presto
        </Anchor>
        {token && (
          <Button variant="default" onClick={handleSignOut}>
            Log out
          </Button>
        )}
      </header>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<LandingPage signedIn={Boolean(token)} />} />
          <Route
            path="/login"
            element={
              token ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <AuthPage mode="login" onAuthenticated={signIn} onError={setError} />
              )
            }
          />
          <Route
            path="/register"
            element={
              token ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <AuthPage mode="register" onAuthenticated={signIn} onError={setError} />
              )
            }
          />
          <Route element={<ProtectedRoute />}>
            <Route element={<PresentationProvider onError={setError} />}>
              <Route path="/dashboard" element={<DashboardPage onError={setError} />} />
              <Route
                path="/presentations/:id/slides/:slideNumber"
                element={<PresentationPage onError={setError} />}
              />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Modal opened={Boolean(error)} onClose={() => setError('')} title="Error" centered>
        <Alert color="red" role="alert">
          {error}
        </Alert>
        <Group justify="flex-end" mt="lg">
          <Button onClick={() => setError('')}>Close</Button>
        </Group>
      </Modal>
    </div>
  )
}

export default App
