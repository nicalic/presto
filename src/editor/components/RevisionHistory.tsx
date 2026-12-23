import { Button, Drawer, Group, Modal, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import type { Presentation } from '../../presentations/store'
import type { Revision } from '../../presentations/schema'
import { SlideRenderer } from '../../slides/components/SlideRenderer'

type Props = {
  presentation: Presentation
  onClose: () => void
  onRestore: (_revision: Revision) => void
}

export function RevisionHistory({ presentation, onClose, onRestore }: Props) {
  const [chosen, setChosen] = useState<Revision | null>(null)

  return (
    <>
      <Drawer opened onClose={onClose} title="Revision history" position="right" size="lg">
        <Stack>
          {!presentation.revisions?.length && <Text>No restore points yet.</Text>}
          {[...(presentation.revisions || [])].reverse().map((revision) => (
            <div key={revision.id}>
              <Group justify="space-between" mb="xs">
                <div>
                  <Text fw={600}>{new Date(revision.createdAt).toLocaleString()}</Text>
                  <Text size="sm">{revision.content.slides.length} slides</Text>
                </div>
                <Button variant="light" onClick={() => setChosen(revision)}>
                  Restore revision
                </Button>
              </Group>
              <SlideRenderer
                slide={revision.content.slides[0]}
                defaultBackground={revision.content.defaultBackground}
                slideNumber={1}
                thumbnail
              />
            </div>
          ))}
        </Stack>
      </Drawer>
      <Modal
        opened={!!chosen}
        onClose={() => setChosen(null)}
        title="Restore this revision?"
        centered
      >
        <Text>The current slides and presentation settings will be replaced.</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setChosen(null)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (chosen) onRestore(chosen)
            }}
          >
            Restore
          </Button>
        </Group>
      </Modal>
    </>
  )
}
