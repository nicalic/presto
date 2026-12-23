import { useState } from 'react'
import { useForm } from '@mantine/form'
import {
  Button,
  Card,
  Container,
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
import { usePresentations } from '../presentations/context-value'
import { newPresentation } from '../presentations/store'
import { readImage } from '../media/readImage'
import { ThumbnailPicker } from '../media/ThumbnailPicker'
import './DashboardPage.css'

export function DashboardPage({ onError }: { onError: (_message: string) => void }) {
  const { store, loadError, retryLoad, applyChange } = usePresentations()
  const form = useForm({ initialValues: { name: '', description: '' } })
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [thumbnail, setThumbnail] = useState<File | null>(null)

  async function create(values: typeof form.values) {
    if (busy) return
    const name = values.name.trim()
    if (!name) return
    setBusy(true)
    try {
      const image = thumbnail ? await readImage(thumbnail) : ''
      const presentation = newPresentation(name, values.description.trim(), image)
      applyChange((current) => ({
        ...current,
        presentations: [...current.presentations, presentation],
      }))
      setCreating(false)
      form.reset()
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
        <form onSubmit={form.onSubmit(create)}>
          <Stack>
            <TextInput label="Name" {...form.getInputProps('name')} required autoFocus />
            <Textarea label="Description" {...form.getInputProps('description')} />
            <ThumbnailPicker label="Thumbnail" file={thumbnail} onChange={setThumbnail} />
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
