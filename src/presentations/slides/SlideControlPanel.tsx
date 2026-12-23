import { ActionIcon, Drawer, Group, Paper, Text, UnstyledButton } from '@mantine/core'
import { DragDropProvider } from '@dnd-kit/react'
import { useSortable } from '@dnd-kit/react/sortable'
import { move } from '@dnd-kit/helpers'
import { GripVertical } from 'lucide-react'
import type { Presentation, Slide } from '../store'
import { SlideRenderer } from '../components/SlideRenderer'
import './SlideControlPanel.css'

type ThumbnailProps = {
  slide: Slide
  index: number
  presentation: Presentation
  currentId: string
  onNavigate: (_id: string) => void
}

function SortableThumbnail({ slide, index, presentation, currentId, onNavigate }: ThumbnailProps) {
  const { ref, handleRef, isDragging } = useSortable({ id: slide.id, index })

  return (
    <Paper ref={ref} withBorder p="xs" style={{ opacity: isDragging ? 0.5 : 1 }}>
      <Group justify="space-between" mb="xs">
        <Text size="sm" fw={600}>
          Slide {index + 1}
        </Text>
        <ActionIcon ref={handleRef} variant="subtle" aria-label={`Reorder slide ${index + 1}`}>
          <GripVertical size={18} />
        </ActionIcon>
      </Group>
      <UnstyledButton
        className="slide-thumbnail-button"
        aria-label={`Go to slide ${index + 1}`}
        aria-current={currentId === slide.id ? 'true' : undefined}
        onClick={() => onNavigate(slide.id)}
      >
        <div aria-hidden="true">
          <SlideRenderer
            slide={slide}
            defaultBackground={presentation.defaultBackground}
            slideNumber={index + 1}
            thumbnail
          />
        </div>
      </UnstyledButton>
    </Paper>
  )
}

type Props = {
  presentation: Presentation
  currentId: string
  onClose: () => void
  onNavigate: (_id: string) => void
  onReorder: (_slides: Slide[]) => void
}

export function SlideControlPanel({
  presentation,
  currentId,
  onClose,
  onNavigate,
  onReorder,
}: Props) {
  return (
    <Drawer opened onClose={onClose} title="Slides" size="lg">
      <Text size="sm" c="dimmed" mb="md">
        Choose a slide to edit it. Drag a handle to rearrange slides.
      </Text>
      <DragDropProvider
        onDragEnd={(event) => {
          if (!event.canceled) onReorder(move(presentation.slides, event))
        }}
      >
        <div className="slide-control-grid">
          {presentation.slides.map((slide, index) => (
            <SortableThumbnail
              key={slide.id}
              slide={slide}
              index={index}
              presentation={presentation}
              currentId={currentId}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </DragDropProvider>
    </Drawer>
  )
}
