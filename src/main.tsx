import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@fontsource-variable/inter'
import '@fontsource-variable/lora'
import '@fontsource-variable/montserrat'
import App from './App.tsx'
import '@mantine/core/styles.css'
import { MantineProvider, createTheme } from '@mantine/core'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'

const theme = createTheme({
  primaryColor: 'violet',
  fontFamily: '"Inter Variable", system-ui, sans-serif',
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>
  </StrictMode>,
)
