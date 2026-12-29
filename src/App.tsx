import { useState } from 'react'
import { Alert, Anchor, Button, Group, Modal } from '@mantine/core'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/context-value'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { EditorSessionProvider } from './editor/history/EditorSessionProvider'
import { PresentationProvider } from './presentations/PresentationProvider'
import { AuthPage } from './auth/AuthPage'
import { DashboardPage } from './dashboard/DashboardPage'
import { PreviewPage } from './preview/PreviewPage'
import { SaveAndLogoutButton } from './auth/SaveAndLogoutButton'
import { LandingPage } from './pages/LandingPage'
import { PresentationPage } from './editor/pages/PresentationPage'
import './App.css'

function Application({ onError }: { onError: (_message: string) => void }) {
  const { token, signIn } = useAuth()
  const { pathname } = useLocation()
  const isPreview = pathname.startsWith('/preview/')

  return (
    <div className={`app-shell${isPreview ? ' preview-shell' : ''}`}>
      {!isPreview && (
        <header className="site-header">
          <Anchor component={Link} to="/" className="site-logo">
            ✦ Presto
          </Anchor>
          {token && <SaveAndLogoutButton onError={onError} />}
        </header>
      )}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<LandingPage signedIn={Boolean(token)} />} />
          <Route
            path="/login"
            element={
              token ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <AuthPage mode="login" onAuthenticated={signIn} onError={onError} />
              )
            }
          />
          <Route
            path="/register"
            element={
              token ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <AuthPage mode="register" onAuthenticated={signIn} onError={onError} />
              )
            }
          />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage onError={onError} />} />
            <Route
              path="/presentations/:id/slides/:slideNumber"
              element={<PresentationPage onError={onError} />}
            />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/preview/:id/slides/:slideNumber" element={<PreviewPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  const { token } = useAuth()
  const [error, setError] = useState('')
  const application = <Application onError={setError} />

  return (
    <>
      {token ? (
        <PresentationProvider onError={setError}>
          <EditorSessionProvider>{application}</EditorSessionProvider>
        </PresentationProvider>
      ) : (
        application
      )}
      <Modal opened={Boolean(error)} onClose={() => setError('')} title="Error" centered>
        <Alert color="red" role="alert">
          {error}
        </Alert>
        <Group justify="flex-end" mt="lg">
          <Button onClick={() => setError('')}>Close</Button>
        </Group>
      </Modal>
    </>
  )
}

export default App
