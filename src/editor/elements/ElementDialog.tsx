import { useState } from 'react'
import { useForm } from '@mantine/form'
import {
  Button,
  Checkbox,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core'
import { ThumbnailPicker } from '../../media/ThumbnailPicker'
import { readImage } from '../../media/readImage'
import { FONT_FAMILIES, type SlideElement } from '../../slides/elements/model'
import { createDraft, elementFromDraft, type ElementDraft } from './elementDraft'

type Props = {
  initial: SlideElement
  editing: boolean
  onClose: () => void
  onSave: (_element: SlideElement) => boolean | Promise<boolean>
  onError: (_message: string) => void
}

export function ElementDialog({ initial, editing, onClose, onSave, onError }: Props) {
  const form = useForm({ initialValues: createDraft(initial) })
  const draft = form.values
  const element = initial
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  /**
   * Reads any selected image, validates the form values, and closes only after the editor
   * accepts the element.
   */
  async function submit(values: ElementDraft) {
    setSubmitting(true)

    try {
      const prepared =
        initial.type === 'image' && file ? { ...values, src: await readImage(file) } : values
      const result = elementFromDraft(initial, prepared)

      if (await onSave(result)) onClose()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not save element.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal opened onClose={onClose} title={`${editing ? 'Edit' : 'Add'} ${element.type}`} centered>
      <form onSubmit={form.onSubmit(submit)}>
        <Stack>
          {!editing && (
            <Group grow>
              <NumberInput
                label="Width (%)"
                min={1}
                max={100}
                required
                {...form.getInputProps('width')}
              />
              <NumberInput
                label="Height (%)"
                min={1}
                max={100}
                required
                {...form.getInputProps('height')}
              />
            </Group>
          )}
          {element.type === 'text' && (
            <>
              <Textarea
                label="Text"
                required
                autosize
                minRows={3}
                {...form.getInputProps('text')}
              />
              <TextInput label="Text colour (HEX)" required {...form.getInputProps('color')} />
            </>
          )}
          {element.type === 'text' && (
            <Select
              label="Font family"
              data={[...FONT_FAMILIES]}
              allowDeselect={false}
              {...form.getInputProps('fontFamily')}
            />
          )}
          {(element.type === 'text' || element.type === 'code') && (
            <NumberInput
              label="Font size (em)"
              min={0.1}
              step={0.1}
              required
              {...form.getInputProps('fontSize')}
            />
          )}
          {element.type === 'code' && (
            <Textarea
              label="Code"
              required
              autosize
              minRows={6}
              {...form.getInputProps('code')}
              description="C, Python, or JavaScript is detected automatically."
            />
          )}
          {element.type === 'image' && (
            <>
              <TextInput
                label="Image URL"
                value={draft.src}
                onChange={(event) => {
                  setFile(null)
                  form.setFieldValue('src', event.currentTarget.value)
                }}
              />
              <ThumbnailPicker label="Or upload an image" file={file} onChange={setFile} />
              <TextInput label="Image description" required {...form.getInputProps('alt')} />
            </>
          )}
          {element.type === 'video' && (
            <>
              <TextInput label="YouTube embed URL" required {...form.getInputProps('src')} />
              <Checkbox
                label="Auto-play video (muted)"
                {...form.getInputProps('autoplay', { type: 'checkbox' })}
              />
            </>
          )}
          <Button type="submit" loading={submitting}>
            {editing ? 'Save element' : 'Add element'}
          </Button>
        </Stack>
      </form>
    </Modal>
  )
}
