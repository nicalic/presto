import { Button, Group, Paper, Text } from '@mantine/core'
import { Redo2, Scan, Trash2, Undo2 } from 'lucide-react'
import { AddElementMenu } from './AddElementMenu'
import type { ElementType } from '../../slides/elements/model'
import './EditorToolbar.css'

type Props = {
  onAddElement: (_type: ElementType) => void
  selectedCount: number
  marqueeActive: boolean
  canUndo: boolean
  canRedo: boolean
  onToggleMarquee: () => void
  onDelete: () => void
  onUndo: () => void
  onRedo: () => void
}

export function EditorToolbar({
  onAddElement,
  selectedCount,
  marqueeActive,
  canUndo,
  canRedo,
  onToggleMarquee,
  onDelete,
  onUndo,
  onRedo,
}: Props) {
  return (
    <Paper
      role="toolbar"
      aria-label="Slide editing tools"
      withBorder
      p="sm"
      mb="md"
      className="editor-toolbar"
    >
      <Group justify="space-between" gap="sm">
        <Group gap="xs">
          <AddElementMenu onAdd={onAddElement} />
          <Button
            variant={marqueeActive ? 'filled' : 'default'}
            aria-pressed={marqueeActive}
            leftSection={<Scan size={16} aria-hidden="true" />}
            onClick={onToggleMarquee}
          >
            Marquee selection
          </Button>
          <Button
            variant="light"
            color="red"
            leftSection={<Trash2 size={16} aria-hidden="true" />}
            disabled={!selectedCount}
            onClick={onDelete}
          >
            Delete selected
          </Button>
          <Text size="sm" c="dimmed" aria-live="polite">
            {selectedCount} selected
          </Text>
        </Group>
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<Undo2 size={16} aria-hidden="true" />}
            disabled={!canUndo}
            onClick={onUndo}
          >
            Undo
          </Button>
          <Button
            variant="default"
            leftSection={<Redo2 size={16} aria-hidden="true" />}
            disabled={!canRedo}
            onClick={onRedo}
          >
            Redo
          </Button>
        </Group>
      </Group>
    </Paper>
  )
}
