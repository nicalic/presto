import { ActionIcon, Button, Group, Text, Title, Tooltip } from '@mantine/core'
import { Image, Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { SaveStatus } from '../../presentations/context-value'
import './EditorControls.css'

type Props = {
  name: string
  busy: boolean
  saveStatus: SaveStatus
  onDeletePresentation: () => void
  onEditTitle: () => void
  onEditThumbnail: () => void
  onAddSlide: () => void
  onDeleteSlide: () => void
}

export function EditorControls({
  name,
  busy,
  saveStatus,
  onDeletePresentation,
  onEditTitle,
  onEditThumbnail,
  onAddSlide,
  onDeleteSlide,
}: Props) {
  return (
    <>
      <Group justify="space-between" mb="lg" className="editor-top-row">
        <Button component={Link} to="/dashboard" variant="default">
          Back
        </Button>
        <Group>
          <Text role="status" c={saveStatus === 'error' ? 'red' : 'dimmed'}>
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'error'
                ? 'Save failed'
                : 'All changes saved'}
          </Text>
          <Button color="red" variant="light" onClick={onDeletePresentation}>
            Delete Presentation
          </Button>
        </Group>
      </Group>
      <div className="editor-heading-row">
        <div className="editor-title-group">
          <Title order={1} className="editor-title">
            {name}
          </Title>
          <div className="editor-title-actions">
            <Tooltip label="Edit title">
              <ActionIcon size={36} variant="default" aria-label="Edit title" onClick={onEditTitle}>
                <Pencil size={18} aria-hidden="true" />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Update thumbnail">
              <ActionIcon
                size={36}
                variant="default"
                aria-label="Update thumbnail"
                onClick={onEditThumbnail}
              >
                <Image size={18} aria-hidden="true" />
              </ActionIcon>
            </Tooltip>
          </div>
        </div>
        <Group gap="sm" wrap="nowrap" className="editor-slide-actions">
          <Button onClick={onAddSlide} loading={busy}>
            New slide
          </Button>
          <Button color="red" variant="light" onClick={onDeleteSlide} disabled={busy}>
            Delete slide
          </Button>
        </Group>
      </div>
    </>
  )
}
