import { useState, type SubmitEvent } from 'react'
import {
  Button,
  Checkbox,
  Group,
  Modal,
  NumberInput,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core'
import { ThumbnailPicker } from '../components/ThumbnailPicker'
import { readImage } from '../utils/readImage'
import type { SlideElement } from './model'
import { createDraft, elementFromDraft, type ElementDraft } from './elementDraft'

type Props = {
  initial: SlideElement
  editing: boolean
  onClose: () => void
  onSave: (_element: SlideElement) => boolean | Promise<boolean>
  onError: (_message: string) => void
}

export function ElementDialog({ initial, editing, onClose, onSave, onError }: Props) {
  const [draft, setDraft] = useState(() => createDraft(initial))
  const element = initial
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function update<K extends keyof ElementDraft>(key: K, value: ElementDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)

    try {
      const prepared =
        initial.type === 'image' && file ? { ...draft, src: await readImage(file) } : draft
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
      <form onSubmit={submit}>
        <Stack>
          {!editing && (
            <Group grow>
              <NumberInput
                label="Width (%)"
                min={1}
                max={100}
                required
                value={draft.width}
                onChange={(value) => update('width', value)}
              />
              <NumberInput
                label="Height (%)"
                min={1}
                max={100}
                required
                value={draft.height}
                onChange={(value) => update('height', value)}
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
                value={draft.text}
                onChange={(event) => update('text', event.currentTarget.value)}
              />
              <TextInput
                label="Text colour (HEX)"
                required
                value={draft.color}
                onChange={(event) => update('color', event.currentTarget.value)}
              />
            </>
          )}
          {(element.type === 'text' || element.type === 'code') && (
            <NumberInput
              label="Font size (em)"
              min={0.1}
              step={0.1}
              required
              value={draft.fontSize}
              onChange={(value) => update('fontSize', value)}
            />
          )}
          {element.type === 'code' && (
            <Textarea
              label="Code"
              required
              autosize
              minRows={6}
              value={draft.code}
              onChange={(event) => update('code', event.currentTarget.value)}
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
                  update('src', event.currentTarget.value)
                }}
              />
              <ThumbnailPicker label="Or upload an image" file={file} onChange={setFile} />
              <TextInput
                label="Image description"
                required
                value={draft.alt}
                onChange={(event) => update('alt', event.currentTarget.value)}
              />
            </>
          )}
          {element.type === 'video' && (
            <>
              <TextInput
                label="YouTube embed URL"
                required
                value={draft.src}
                onChange={(event) => update('src', event.currentTarget.value)}
              />
              <Checkbox
                label="Auto-play video (muted)"
                checked={draft.autoplay}
                onChange={(event) => update('autoplay', event.currentTarget.checked)}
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
