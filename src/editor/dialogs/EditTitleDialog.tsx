import { Button, Modal, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'

type Props = {
  name: string
  onClose: () => void
  onSave: (_name: string) => boolean
}

export function EditTitleDialog({ name, onClose, onSave }: Props) {
  const form = useForm({ initialValues: { name } })
  return (
    <Modal opened onClose={onClose} title="Edit title" centered>
      <form
        onSubmit={form.onSubmit((values) => {
          if (onSave(values.name)) onClose()
        })}
      >
        <Stack>
          <TextInput
            label="Presentation title"
            name="name"
            {...form.getInputProps('name')}
            required
          />
          <Button type="submit">Save title</Button>
        </Stack>
      </form>
    </Modal>
  )
}
