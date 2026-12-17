import { Button, Container, Group, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router-dom'

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  return (
    <Container size="xs">
      <Stack align="center" gap="lg" className="welcome">
        <Text className="eyebrow">Presentations, made simple</Text>
        <Title order={1} ta="center">
          Your next great idea starts here.
        </Title>
        <Text ta="center" c="dimmed">
          Create and share presentations with Presto.
        </Text>
        <Group>
          <Button component={Link} to={signedIn ? '/dashboard' : '/register'}>
            Get started
          </Button>
          <Button component={Link} to={signedIn ? '/dashboard' : '/login'} variant="light">
            Log in
          </Button>
        </Group>
      </Stack>
    </Container>
  )
}
