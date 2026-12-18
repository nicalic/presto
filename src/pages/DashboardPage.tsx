import { useState, type FormEvent } from 'react'
import {
  Button,
  Card,
  Container,
  FileInput,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core'
import { Link } from 'react-router-dom'
import { usePresentations } from '../presentation-context-value'
import { newPresentation } from '../presentations'
import { readImage } from '../readImage'
import './DashboardPage.css'

export function DashboardPage({ onError }: { onError: (_message: string) => void }) {
  const { store, loadError, retryLoad, mutate } = usePresentations()
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [thumbnail, setThumbnail] = useState<File | null>(null)

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    if (!name) return
    setBusy(true)
    try {
      const image = thumbnail ? await readImage(thumbnail) : ''
      const presentation = newPresentation(
        name,
        String(form.get('description') || '').trim(),
        image,
      )
      await mutate((current) => ({
        ...current,
        presentations: [...current.presentations, presentation],
      }))
      setCreating(false)
      setThumbnail(null)
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not create presentation.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container size="xl">
      <Group justify="space-between" mb="xl">
        <div>
          <Title order={1}>Dashboard</Title>
          <Text c="dimmed">Your presentations</Text>
        </div>
        <Button onClick={() => setCreating(true)} disabled={!store}>
          New presentation
        </Button>
      </Group>
      {!store ? (
        loadError ? (
          <Stack>
            <Text role="status">Could not load presentations.</Text>
            <Button onClick={retryLoad}>Retry</Button>
          </Stack>
        ) : (
          <Text role="status">Loading presentations...</Text>
        )
      ) : store.presentations.length === 0 ? (
        <Text>No presentations yet. Create your first one.</Text>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {store.presentations.map((presentation) => (
            <Card
              component={Link}
              to={`/presentations/${presentation.id}/slides/1`}
              withBorder
              shadow="sm"
              p={0}
              className="presentation-card"
              key={presentation.id}
            >
              <div className="presentation-thumbnail">
                {presentation.thumbnail ? (
                  <img src={presentation.thumbnail} alt="" />
                ) : (
                  <span aria-hidden="true" />
                )}
              </div>
              <Stack gap={2} className="presentation-details">
                <Text fw={700} size="md" lineClamp={1}>
                  {presentation.name}
                </Text>
                {presentation.description && (
                  <Text size="sm" lineClamp={1}>
                    {presentation.description}
                  </Text>
                )}
                <Text size="xs" className="presentation-slide-count">
                  {presentation.slides.length}{' '}
                  {presentation.slides.length === 1 ? 'slide' : 'slides'}
                </Text>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}
      <Modal opened={creating} onClose={() => setCreating(false)} title="New presentation" centered>
        <form onSubmit={create}>
          <Stack>
            <TextInput label="Name" name="name" required autoFocus />
            <Textarea label="Description" name="description" />
            <FileInput
              label="Thumbnail"
              accept="image/*"
              value={thumbnail}
              onChange={setThumbnail}
              clearable
            />
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setCreating(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={busy}>
                Create
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Container>
  )
}
