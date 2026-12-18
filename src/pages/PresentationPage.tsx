import { useEffect, useState, type FormEvent } from 'react'
import { Button, Container, Group, Modal, Stack, Text, TextInput, Title } from '@mantine/core'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { usePresentations } from '../presentation-context-value'
import type { Presentation, PrestoStore } from '../presentations'
import { readImage } from '../readImage'
import { EditorControls } from '../presentation/EditorControls'
import { SlideCanvas } from '../presentation/SlideCanvas'
import { ThumbnailPicker } from '../presentation/ThumbnailPicker'
import './PresentationPage.css'

export function PresentationPage({ onError }: { onError: (_message: string) => void }) {
  const { store, loadError, retryLoad, saveStatus, mutate } = usePresentations()
  const { id, slideNumber } = useParams()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<'delete' | 'title' | 'thumbnail' | null>(null)
  const [thumbnail, setThumbnail] = useState<File | null>(null)
  const presentation = store?.presentations.find((item) => item.id === id)
  const current = Number(slideNumber) - 1
  const slide = presentation?.slides[current]

  async function persist(change: (_current: PrestoStore) => PrestoStore) {
    if (busy) return null
    setBusy(true)
    try {
      return await mutate(change)
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not save presentation.')
      return null
    } finally {
      setBusy(false)
    }
  }

  function replacePresentation(
    current: PrestoStore,
    change: (_latest: Presentation) => Presentation,
  ): PrestoStore {
    const latest = current.presentations.find((item) => item.id === id)
    if (!latest) throw new Error('This presentation no longer exists.')
    return {
      ...current,
      presentations: current.presentations.map((item) => (item.id === id ? change(latest) : item)),
    }
  }

  function goToSlide(index: number) {
    if (!presentation || index < 0 || index >= presentation.slides.length) return
    navigate(`/presentations/${id}/slides/${index + 1}`)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLElement &&
        (event.target.closest('input, textarea, [contenteditable="true"]') ||
          document.querySelector('[role="dialog"]'))
      )
        return
      if (event.key === 'ArrowLeft') goToSlide(current - 1)
      if (event.key === 'ArrowRight') goToSlide(current + 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  async function addSlide() {
    const slideId = crypto.randomUUID()
    const updated = await persist((current) =>
      replacePresentation(current, (latest) => ({
        ...latest,
        slides: [...latest.slides, { id: slideId, elements: [] }],
      })),
    )
    const slides = updated?.presentations.find((item) => item.id === id)?.slides
    if (slides)
      navigate(`/presentations/${id}/slides/${slides.findIndex((item) => item.id === slideId) + 1}`)
  }

  async function deleteSlide() {
    const slideId = slide?.id
    if (!slideId) return
    let nextIndex = 0
    const updated = await persist((currentStore) =>
      replacePresentation(currentStore, (latest) => {
        if (latest.slides.length === 1)
          throw new Error('This is the only slide. Delete the presentation instead.')
        const index = latest.slides.findIndex((item) => item.id === slideId)
        if (index < 0) throw new Error('This slide no longer exists.')
        nextIndex = Math.min(index, latest.slides.length - 2)
        return { ...latest, slides: latest.slides.filter((item) => item.id !== slideId) }
      }),
    )
    if (updated) navigate(`/presentations/${id}/slides/${nextIndex + 1}`)
  }

  async function deletePresentation() {
    if (
      await persist((current) => ({
        ...current,
        presentations: current.presentations.filter((item) => item.id !== id),
      }))
    )
      navigate('/dashboard')
  }

  async function editTitle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') || '').trim()
    if (
      name &&
      (await persist((current) => replacePresentation(current, (latest) => ({ ...latest, name }))))
    )
      setDialog(null)
  }

  async function editThumbnail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!thumbnail) return
    try {
      const image = await readImage(thumbnail)
      if (
        await persist((current) =>
          replacePresentation(current, (latest) => ({ ...latest, thumbnail: image })),
        )
      ) {
        setDialog(null)
        setThumbnail(null)
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not read image.')
    }
  }

  if (!store)
    return (
      <Container size="xl">
        {loadError ? (
          <Stack>
            <Text role="status">Could not load presentation.</Text>
            <Button onClick={retryLoad}>Retry</Button>
          </Stack>
        ) : (
          <Text role="status">Loading presentation...</Text>
        )}
      </Container>
    )
  if (!presentation)
    return (
      <Container size="xl">
        <Title order={1}>Presentation not found</Title>
        <Button component={Link} to="/dashboard" mt="md">
          Back to dashboard
        </Button>
      </Container>
    )
  if (!slide)
    return (
      <Container size="xl">
        <Title order={1}>Slide not found</Title>
        <Button component={Link} to={`/presentations/${id}/slides/1`} mt="md">
          Go to first slide
        </Button>
      </Container>
    )

  return (
    <Container size="xl" className="editor">
      <EditorControls
        name={presentation.name}
        busy={busy}
        saveStatus={saveStatus}
        onDeletePresentation={() => setDialog('delete')}
        onEditTitle={() => setDialog('title')}
        onEditThumbnail={() => setDialog('thumbnail')}
        onAddSlide={addSlide}
        onDeleteSlide={deleteSlide}
      />
      <SlideCanvas
        slideNumber={current + 1}
        slideCount={presentation.slides.length}
        onPrevious={() => goToSlide(current - 1)}
        onNext={() => goToSlide(current + 1)}
      />
      <Modal
        opened={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title="Delete presentation"
        centered
      >
        <Text>Are you sure?</Text>
        <Group justify="flex-end" mt="lg">
          <Button onClick={() => setDialog(null)} variant="default">
            No
          </Button>
          <Button color="red" onClick={deletePresentation} loading={busy}>
            Yes
          </Button>
        </Group>
      </Modal>
      <Modal
        opened={dialog === 'title'}
        onClose={() => setDialog(null)}
        title="Edit title"
        centered
      >
        <form onSubmit={editTitle}>
          <Stack>
            <TextInput
              label="Presentation title"
              name="name"
              defaultValue={presentation.name}
              required
            />
            <Button type="submit" loading={busy}>
              Save title
            </Button>
          </Stack>
        </form>
      </Modal>
      <Modal
        opened={dialog === 'thumbnail'}
        onClose={() => setDialog(null)}
        title="Update thumbnail"
        centered
      >
        <form onSubmit={editThumbnail}>
          <Stack>
            <ThumbnailPicker label="Thumbnail image" file={thumbnail} onChange={setThumbnail} />
            <Button type="submit" loading={busy} disabled={!thumbnail}>
              Save thumbnail
            </Button>
          </Stack>
        </form>
      </Modal>
    </Container>
  )
}
