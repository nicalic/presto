import { Button, Group } from '@mantine/core'
import { History, Layers, Palette, Play } from 'lucide-react'

type Props = {
  onSlides: () => void
  onBackground: () => void
  onPreview: () => void
  onRevisions: () => void
}

export function PresentationTools({ onSlides, onBackground, onPreview, onRevisions }: Props) {
  return (
    <Group gap="xs" mb="md" aria-label="Presentation tools">
      <Button variant="default" leftSection={<Layers size={16} />} onClick={onSlides}>
        Slides
      </Button>
      <Button variant="default" leftSection={<Palette size={16} />} onClick={onBackground}>
        Theme and background
      </Button>
      <Button variant="default" leftSection={<Play size={16} />} onClick={onPreview}>
        Preview
      </Button>
      <Button variant="default" leftSection={<History size={16} />} onClick={onRevisions}>
        Revision history
      </Button>
    </Group>
  )
}
