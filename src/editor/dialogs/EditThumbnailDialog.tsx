import { useState } from 'react'
import { Button, Modal, Stack } from '@mantine/core'
import { useForm } from '@mantine/form'
import { ThumbnailPicker } from '../../media/ThumbnailPicker'
import { readImage } from '../../media/readImage'

type Props = {
  onClose: () => void
  onSave: (_image: string) => boolean
  onError: (_message: string) => void
}

export function EditThumbnailDialog({ onClose, onSave, onError }: Props) {
  const form = useForm({ initialValues: { file: null as File | null } })
  const [reading, setReading] = useState(false)

  /** Reads the selected file before applying the local edit; autosave handles persistence. */
  async function submit({ file }: typeof form.values) {
    if (!file) return
    setReading(true)
    try {
      if (onSave(await readImage(file))) onClose()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not read image.')
    } finally {
      setReading(false)
    }
  }

  return (
    <Modal opened onClose={onClose} title="Update thumbnail" centered>
      <form onSubmit={form.onSubmit(submit)}>
        <Stack>
          <ThumbnailPicker
            label="Thumbnail image"
            file={form.values.file}
            onChange={(file) => form.setFieldValue('file', file)}
          />
          <Button type="submit" loading={reading} disabled={!form.values.file}>
            Save thumbnail
          </Button>
        </Stack>
      </form>
    </Modal>
  )
}
