import { Button, Group, Modal, Text } from '@mantine/core'

type Props = { onClose: () => void; onDelete: () => void }

export function DeletePresentationDialog({ onClose, onDelete }: Props) {
  return (
    <Modal opened onClose={onClose} title="Delete presentation" centered>
      <Text>Are you sure?</Text>
      <Group justify="flex-end" mt="lg">
        <Button onClick={onClose} variant="default">
          No
        </Button>
        <Button color="red" onClick={onDelete}>
          Yes
        </Button>
      </Group>
    </Modal>
  )
}
