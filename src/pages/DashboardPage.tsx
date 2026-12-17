import { Container, Stack, Text, Title } from '@mantine/core'

export function DashboardPage() {
  return (
    <Container size="xl">
      <Stack>
        <Title order={1}>Dashboard</Title>
        <Text c="dimmed">Your presentations will appear here.</Text>
      </Stack>
    </Container>
  )
}
