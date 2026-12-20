import { useState, type SubmitEvent } from 'react'
import {
  Anchor,
  Button,
  Container,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { Link, useNavigate } from 'react-router-dom'
import { login, register } from './api'

type Props = {
  mode: 'login' | 'register'
  onAuthenticated: (_token: string) => void
  onError: (_message: string) => void
}

export function AuthPage({ mode, onAuthenticated, onError }: Props) {
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') || '').trim()
    const password = String(form.get('password') || '')
    const name = String(form.get('name') || '').trim()
    if (mode === 'register' && password !== form.get('confirmPassword')) {
      onError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const result =
        mode === 'register' ? await register(email, password, name) : await login(email, password)
      onAuthenticated(result.token)
      navigate('/dashboard', { replace: true })
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container size="xs">
      <Paper withBorder shadow="sm" radius="md" p="xl">
        <Title order={1} mb="xs">
          {mode === 'login' ? 'Log in' : 'Create an account'}
        </Title>
        <Text c="dimmed" mb="lg">
          {mode === 'login' ? 'Welcome back to Presto.' : 'Start making presentations.'}
        </Text>
        <form onSubmit={submit}>
          <Stack>
            {mode === 'register' && (
              <TextInput label="Name" name="name" autoComplete="name" required />
            )}
            <TextInput label="Email" name="email" type="email" autoComplete="email" required />
            <PasswordInput
              label="Password"
              name="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            {mode === 'register' && (
              <PasswordInput
                label="Confirm password"
                name="confirmPassword"
                autoComplete="new-password"
                required
              />
            )}
            <Button type="submit" loading={busy}>
              {mode === 'login' ? 'Log in' : 'Register'}
            </Button>
          </Stack>
        </form>
        <Text mt="lg">
          {mode === 'login' ? 'New to Presto? ' : 'Already have an account? '}
          <Anchor component={Link} to={mode === 'login' ? '/register' : '/login'}>
            {mode === 'login' ? 'Register' : 'Log in'}
          </Anchor>
        </Text>
      </Paper>
    </Container>
  )
}
