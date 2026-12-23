import { useState } from 'react'
import { useEditorSession } from '../history/context-value'
import { Button, Container, Stack, Text, Title } from '@mantine/core'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { usePresentations } from '../../presentations/context-value'
import { EditorControls } from '../components/EditorControls'
import { SlideCanvas } from '../components/SlideCanvas'
import { ElementDialog } from '../elements/ElementDialog'
import { SlideEditorCanvas } from '../components/SlideEditorCanvas'
import type { HistoryFocus } from '../history/elementHistory'
import { EditorToolbar } from '../components/EditorToolbar'
import { useEditorShortcuts } from '../hooks/useEditorShortcuts'
import { useSlideEditor } from '../hooks/useSlideEditor'
import { newElement, type ElementType } from '../../slides/elements/model'
import { PresentationTools } from '../components/PresentationTools'
import { usePresentationActions } from '../hooks/usePresentationActions'
import { BackgroundDialog } from '../components/BackgroundDialog'
import { SlideControlPanel } from '../components/SlideControlPanel'
import { RevisionHistory } from '../components/RevisionHistory'
import { EditTitleDialog } from '../dialogs/EditTitleDialog'
import { EditThumbnailDialog } from '../dialogs/EditThumbnailDialog'
import { DeletePresentationDialog } from '../dialogs/DeletePresentationDialog'
import type { EditorDialog } from '../dialogs/types'
import { openPreview } from '../../preview/openPreview'
import '../elements/elements.css'
import './PresentationPage.css'

export function PresentationPage({ onError }: { onError: (_message: string) => void }) {
  const { store, loadError, retryLoad, retrySave, saveStatus, flushSave } = usePresentations()
  const { restoreRevision } = useEditorSession()
  const { id, slideNumber } = useParams()
  const navigate = useNavigate()
  const editor = useSlideEditor(id, onError)
  const actions = usePresentationActions(id, onError)
  const [dialog, setDialog] = useState<EditorDialog | null>(null)
  const [marqueeActive, setMarqueeActive] = useState(false)
  const [selection, setSelection] = useState<HistoryFocus | null>(null)
  const presentation = store?.presentations.find((item) => item.id === id)
  const current = Number(slideNumber) - 1
  const slide = presentation?.slides[current]
  const backgroundSlide =
    dialog?.type === 'background'
      ? presentation?.slides.find((item) => item.id === dialog.slideId)
      : undefined
  const selectedIds =
    slide && selection?.slideId === slide.id
      ? selection.elementIds.filter((id) => slide.elements.some((element) => element.id === id))
      : []

  function openElement(type: ElementType) {
    if (slide)
      setDialog({ type: 'element', slideId: slide.id, element: newElement(type), editing: false })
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

  function addSlide() {
    const updated = actions.addSlide()
    if (updated) navigate(`/presentations/${id}/slides/${updated.slides.length}`)
  }

  function deleteSlide() {
    if (!slide) return
    const updated = actions.deleteSlide(slide.id)
    if (updated)
      navigate(`/presentations/${id}/slides/${Math.min(current, updated.slides.length - 1) + 1}`)
  }

  function deletePresentation() {
    if (actions.deletePresentation()) navigate('/dashboard')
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
        saveStatus={saveStatus}
        onDeletePresentation={() => setDialog({ type: 'delete' })}
        onEditTitle={() => setDialog({ type: 'title' })}
        onEditThumbnail={() => setDialog({ type: 'thumbnail' })}
        onAddSlide={addSlide}
        onDeleteSlide={deleteSlide}
      />
      {saveStatus === 'error' && (
        <Button onClick={retrySave} color="red" variant="light" mb="md">
          Retry saving
        </Button>
      )}
      <PresentationTools
        onSlides={() => setDialog({ type: 'slides' })}
        onBackground={() => setDialog({ type: 'background', slideId: slide.id })}
        onPreview={() => {
          void openPreview(`/preview/${id}/slides/${current + 1}`, flushSave).catch((error) =>
            onError(error instanceof Error ? error.message : 'Could not open preview.'),
          )
        }}
        onRevisions={() => setDialog({ type: 'revisions' })}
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
            onEdit={(element) =>
              setDialog({ type: 'element', slideId: slide.id, element, editing: true })
            }
            onDelete={(ids) => {
              editor.deleteElements(slide.id, ids)
            }}
            onTransform={(changes) => {
              editor.transformElements(slide.id, changes)
            }}
          />
        }
      />
      {dialog?.type === 'background' && backgroundSlide && (
        <BackgroundDialog
          key={backgroundSlide.id}
          presentation={presentation}
          slide={backgroundSlide}
          onClose={() => setDialog(null)}
          onError={onError}
          onApply={(scope, background) =>
            !!actions.setBackground(backgroundSlide.id, scope, background)
          }
        />
      )}
      {dialog?.type === 'slides' && (
        <SlideControlPanel
          presentation={presentation}
          currentId={slide.id}
          onClose={() => setDialog(null)}
          onNavigate={(slideId) => {
            goToSlide(presentation.slides.findIndex((item) => item.id === slideId))
            setDialog(null)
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
      {dialog?.type === 'revisions' && (
        <RevisionHistory
          presentation={presentation}
          onClose={() => setDialog(null)}
          onRestore={(revision) => {
            try {
              restoreRevision(presentation.id, revision.id)
              setDialog(null)
              setSelection(null)
              navigate(`/presentations/${id}/slides/1`)
            } catch (error) {
              onError(error instanceof Error ? error.message : 'Could not restore revision.')
            }
          }}
        />
      )}
      {dialog?.type === 'element' && (
        <ElementDialog
          key={`${dialog.slideId}:${dialog.element.id}`}
          initial={dialog.element}
          editing={dialog.editing}
          onClose={() => setDialog(null)}
          onError={onError}
          onSave={(element) =>
            dialog.editing
              ? editor.updateElement(dialog.slideId, element)
              : editor.addElement(dialog.slideId, element)
          }
        />
      )}
      {dialog?.type === 'delete' && (
        <DeletePresentationDialog onClose={() => setDialog(null)} onDelete={deletePresentation} />
      )}
      {dialog?.type === 'title' && (
        <EditTitleDialog
          name={presentation.name}
          onClose={() => setDialog(null)}
          onSave={(name) => !!actions.rename(name)}
        />
      )}
      {dialog?.type === 'thumbnail' && (
        <EditThumbnailDialog
          onClose={() => setDialog(null)}
          onSave={(image) => !!actions.setThumbnail(image)}
          onError={onError}
        />
      )}
    </Container>
  )
}
