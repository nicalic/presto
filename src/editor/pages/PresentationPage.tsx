import { useState } from 'react'
import { useForm } from '@mantine/form'
import { Button, Container, Group, Modal, Stack, Text, TextInput, Title } from '@mantine/core'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { usePresentations } from '../../presentations/context-value'
import type { Presentation, PrestoStore } from '../../presentations/store'
import { readImage } from '../../media/readImage'
import { EditorControls } from '../components/EditorControls'
import { SlideCanvas } from '../components/SlideCanvas'
import { ThumbnailPicker } from '../../media/ThumbnailPicker'
import { ElementDialog } from '../elements/ElementDialog'
import { SlideEditorCanvas } from '../components/SlideEditorCanvas'
import type { HistoryFocus } from '../history/elementHistory'
import { EditorToolbar } from '../components/EditorToolbar'
import { useEditorShortcuts } from '../hooks/useEditorShortcuts'
import { useSlideEditor } from '../hooks/useSlideEditor'
import { newElement, type ElementType, type SlideElement } from '../../slides/elements/model'
import { PresentationTools } from '../components/PresentationTools'
import { usePresentationActions } from '../hooks/usePresentationActions'
import { BackgroundDialog } from '../components/BackgroundDialog'
import { SlideControlPanel } from '../components/SlideControlPanel'
import { RevisionHistory } from '../components/RevisionHistory'
import { openPreview } from '../../preview/openPreview'
import '../elements/elements.css'
import './PresentationPage.css'

export function PresentationPage({ onError }: { onError: (_message: string) => void }) {
  const { store, loadError, retryLoad, retrySave, saveStatus, mutate, flushSave, restoreRevision } =
    usePresentations()
  const { id, slideNumber } = useParams()
  const navigate = useNavigate()
  const titleForm = useForm({ initialValues: { name: '' } })
  const thumbnailForm = useForm({ initialValues: { file: null as File | null } })
  const editor = useSlideEditor(id, onError)
  const actions = usePresentationActions(id, onError)
  const [panel, setPanel] = useState<'slides' | 'background' | 'revisions' | null>(null)
  const [backgroundTarget, setBackgroundTarget] = useState<string | null>(null)
  const [elementDialog, setElementDialog] = useState<{
    slideId: string
    element: SlideElement
    editing: boolean
  } | null>(null)
  const [marqueeActive, setMarqueeActive] = useState(false)
  const [selection, setSelection] = useState<HistoryFocus | null>(null)
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<'delete' | 'title' | 'thumbnail' | null>(null)
  const thumbnail = thumbnailForm.values.file
  const presentation = store?.presentations.find((item) => item.id === id)
  const current = Number(slideNumber) - 1
  const slide = presentation?.slides[current]
  const backgroundSlide = presentation?.slides.find((item) => item.id === backgroundTarget)
  const selectedIds =
    slide && selection?.slideId === slide.id
      ? selection.elementIds.filter((id) => slide.elements.some((element) => element.id === id))
      : []

  /**
   * Accepts a local presentation change and handles form errors; autosave sends the change
   * to the server later.
   */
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

  function openElement(type: ElementType) {
    if (slide) setElementDialog({ slideId: slide.id, element: newElement(type), editing: false })
  }

  function goToSlide(index: number) {
    if (!presentation || index < 0 || index >= presentation.slides.length) return
    setSelection(null)
    navigate(`/presentations/${id}/slides/${index + 1}`)
  }

  /**
   * Follows the undo or redo step to its slide and restores the selection of affected
   * elements.
   */
  function restoreHistory(direction: 'undo' | 'redo') {
    const focus = direction === 'undo' ? editor.undo() : editor.redo()
    if (!focus || !presentation) return

    const index = presentation.slides.findIndex((item) => item.id === focus.slideId)
    setSelection(focus)
    if (index !== current) navigate(`/presentations/${id}/slides/${index + 1}`)
  }

  useEditorShortcuts({
    onUndo: () => restoreHistory('undo'),
    onRedo: () => restoreHistory('redo'),
    onPrevious: () => goToSlide(current - 1),
    onNext: () => goToSlide(current + 1),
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

  /**
   * Deletes the current slide and chooses the nearest remaining slide, while preventing an
   * empty presentation.
   */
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

  async function editTitle(values: typeof titleForm.values) {
    const name = values.name.trim()
    if (
      name &&
      (await persist((current) => replacePresentation(current, (latest) => ({ ...latest, name }))))
    )
      setDialog(null)
  }

  async function editThumbnail() {
    if (!thumbnail) return
    try {
      const image = await readImage(thumbnail)
      if (
        await persist((current) =>
          replacePresentation(current, (latest) => ({ ...latest, thumbnail: image })),
        )
      ) {
        setDialog(null)
        thumbnailForm.reset()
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
        onEditTitle={() => {
          titleForm.setFieldValue('name', presentation.name)
          setDialog('title')
        }}
        onEditThumbnail={() => setDialog('thumbnail')}
        onAddSlide={addSlide}
        onDeleteSlide={deleteSlide}
      />
      {saveStatus === 'error' && (
        <Button onClick={retrySave} color="red" variant="light" mb="md">
          Retry saving
        </Button>
      )}
      <PresentationTools
        onSlides={() => setPanel('slides')}
        onBackground={() => {
          setBackgroundTarget(slide.id)
          setPanel('background')
        }}
        onPreview={() => {
          void openPreview(`/preview/${id}/slides/${current + 1}`, flushSave).catch((error) =>
            onError(error instanceof Error ? error.message : 'Could not open preview.'),
          )
        }}
        onRevisions={() => setPanel('revisions')}
      />
      <EditorToolbar
        onAddElement={openElement}
        selectedCount={selectedIds.length}
        marqueeActive={marqueeActive}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onToggleMarquee={() => setMarqueeActive((active) => !active)}
        onDelete={() => {
          editor.deleteElements(slide.id, selectedIds)
        }}
        onUndo={() => restoreHistory('undo')}
        onRedo={() => restoreHistory('redo')}
      />
      <Text size="xs" c="dimmed" mb="sm">
        Shift/Ctrl/Cmd-click to select multiple · Drag to move · Drag a single selection’s corner to
        resize · Double-click to edit · Right-click to remove
      </Text>
      <SlideCanvas
        slideNumber={current + 1}
        slideCount={presentation.slides.length}
        onPrevious={() => goToSlide(current - 1)}
        onNext={() => goToSlide(current + 1)}
        canvas={
          <SlideEditorCanvas
            key={slide.id}
            slide={slide}
            background={slide.background || presentation.defaultBackground}
            slideNumber={current + 1}
            selection={selectedIds}
            onSelectionChange={(elementIds) => setSelection({ slideId: slide.id, elementIds })}
            marqueeActive={marqueeActive}
            onEdit={(element) => setElementDialog({ slideId: slide.id, element, editing: true })}
            onDelete={(ids) => {
              editor.deleteElements(slide.id, ids)
            }}
            onTransform={(changes) => {
              editor.transformElements(slide.id, changes)
            }}
          />
        }
      />
      {panel === 'background' && backgroundSlide && (
        <BackgroundDialog
          key={backgroundSlide.id}
          presentation={presentation}
          slide={backgroundSlide}
          onClose={() => setPanel(null)}
          onError={onError}
          onApply={(scope, background) =>
            actions.setBackground(backgroundSlide.id, scope, background)
          }
        />
      )}
      {panel === 'slides' && (
        <SlideControlPanel
          presentation={presentation}
          currentId={slide.id}
          onClose={() => setPanel(null)}
          onNavigate={(slideId) => {
            goToSlide(presentation.slides.findIndex((item) => item.id === slideId))
            setPanel(null)
          }}
          onReorder={(slides) => {
            if (actions.reorderSlides(slides))
              navigate(
                `/presentations/${id}/slides/${
                  Math.max(
                    0,
                    slides.findIndex((item) => item.id === slide.id),
                  ) + 1
                }`,
              )
          }}
        />
      )}
      {panel === 'revisions' && (
        <RevisionHistory
          presentation={presentation}
          onClose={() => setPanel(null)}
          onRestore={(revision) => {
            try {
              void restoreRevision(presentation.id, revision.id)
                .then(() => {
                  setPanel(null)
                  setSelection(null)
                  navigate(`/presentations/${id}/slides/1`)
                })
                .catch((error) =>
                  onError(error instanceof Error ? error.message : 'Could not restore revision.'),
                )
            } catch (error) {
              onError(error instanceof Error ? error.message : 'Could not restore revision.')
            }
          }}
        />
      )}
      {elementDialog && (
        <ElementDialog
          key={`${elementDialog.slideId}:${elementDialog.element.id}`}
          initial={elementDialog.element}
          editing={elementDialog.editing}
          onClose={() => setElementDialog(null)}
          onError={onError}
          onSave={(element) =>
            elementDialog.editing
              ? editor.updateElement(elementDialog.slideId, element)
              : editor.addElement(elementDialog.slideId, element)
          }
        />
      )}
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
        <form onSubmit={titleForm.onSubmit(editTitle)}>
          <Stack>
            <TextInput
              label="Presentation title"
              name="name"
              {...titleForm.getInputProps('name')}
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
        <form onSubmit={thumbnailForm.onSubmit(editThumbnail)}>
          <Stack>
            <ThumbnailPicker
              label="Thumbnail image"
              file={thumbnail}
              onChange={(file) => thumbnailForm.setFieldValue('file', file)}
            />
            <Button type="submit" loading={busy} disabled={!thumbnail}>
              Save thumbnail
            </Button>
          </Stack>
        </form>
      </Modal>
    </Container>
  )
}
