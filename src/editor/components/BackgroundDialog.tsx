import { useState } from 'react'
import { useForm } from '@mantine/form'
import {
  Button,
  ColorInput,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  TextInput,
} from '@mantine/core'
import type { Presentation, Slide } from '../../presentations/store'
import {
  backgroundSchema,
  backgroundStyle,
  WHITE_BACKGROUND,
  type Background,
} from '../../slides/background'
import { ThumbnailPicker } from '../../media/ThumbnailPicker'
import { readImage } from '../../media/readImage'

/**
 * Expands a saved background into fields the form can edit, filling unused fields with
 * defaults.
 */
function fields(background: Background) {
  return {
    type: background.type,
    color: background.type === 'solid' ? background.color : '#ffffff',
    from: background.type === 'gradient' ? background.from : '#7950f2',
    to: background.type === 'gradient' ? background.to : '#ffffff',
    angle: background.type === 'gradient' ? background.angle : 90,
    src: background.type === 'image' ? background.src : '',
  }
}

type Props = {
  presentation: Presentation
  slide: Slide
  onClose: () => void
  onError: (_message: string) => void
  onApply: (_scope: 'slide' | 'default', _background?: Background) => boolean
}

export function BackgroundDialog({ presentation, slide, onClose, onError, onApply }: Props) {
  const form = useForm({
    initialValues: {
      scope: 'slide' as 'slide' | 'default',
      ...fields(slide.background || presentation.defaultBackground || WHITE_BACKGROUND),
    },
  })
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(values: typeof form.values) {
    setBusy(true)
    try {
      const input =
        values.type === 'solid'
          ? { type: values.type, color: values.color }
          : values.type === 'gradient'
            ? { type: values.type, from: values.from, to: values.to, angle: Number(values.angle) }
            : { type: values.type, src: file ? await readImage(file) : values.src }
      const result = backgroundSchema.safeParse(input)
      if (!result.success) {
        onError(result.error.issues[0].message)
        return
      }
      if (onApply(values.scope, result.data)) onClose()
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update background.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal opened onClose={onClose} title="Theme and background" centered>
      <form onSubmit={form.onSubmit(submit)}>
        <Stack>
          <Select
            label="Apply to"
            data={[
              { value: 'slide', label: 'Current slide' },
              { value: 'default', label: 'Presentation default' },
            ]}
            value={form.values.scope}
            allowDeselect={false}
            onChange={(value) => {
              const scope = value === 'default' ? 'default' : 'slide'
              form.setValues({
                scope,
                ...fields(
                  (scope === 'slide' ? slide.background : undefined) ||
                    presentation.defaultBackground ||
                    WHITE_BACKGROUND,
                ),
              })
              setFile(null)
            }}
          />
          <Select
            label="Background style"
            data={[
              { value: 'solid', label: 'Solid colour' },
              { value: 'gradient', label: 'Gradient' },
              { value: 'image', label: 'Image' },
            ]}
            allowDeselect={false}
            {...form.getInputProps('type')}
          />
          {form.values.type === 'solid' && (
            <ColorInput
              label="Background colour"
              format="hex"
              required
              {...form.getInputProps('color')}
            />
          )}
          {form.values.type === 'gradient' && (
            <>
              <ColorInput
                label="Gradient start"
                format="hex"
                required
                {...form.getInputProps('from')}
              />
              <ColorInput
                label="Gradient end"
                format="hex"
                required
                {...form.getInputProps('to')}
              />
              <NumberInput
                label="Gradient angle"
                min={0}
                max={360}
                required
                {...form.getInputProps('angle')}
              />
            </>
          )}
          {form.values.type === 'image' && (
            <>
              <TextInput label="Background image URL" {...form.getInputProps('src')} />
              <ThumbnailPicker
                label="Or upload a background"
                actionLabel="Choose background image"
                file={file}
                onChange={setFile}
              />
            </>
          )}
          <Group justify="space-between">
            {form.values.scope === 'slide' && (
              <Button
                variant="default"
                onClick={() => {
                  if (onApply('slide', undefined)) onClose()
                }}
              >
                Use presentation default
              </Button>
            )}
            <Button type="submit" loading={busy}>
              Apply background
            </Button>
          </Group>
          <div
            aria-label="Background preview"
            style={{
              ...backgroundStyle(
                form.values.type === 'solid'
                  ? { type: 'solid', color: form.values.color }
                  : form.values.type === 'gradient'
                    ? {
                        type: 'gradient',
                        from: form.values.from,
                        to: form.values.to,
                        angle: Number(form.values.angle),
                      }
                    : { type: 'image', src: form.values.src },
              ),
              height: 60,
              borderRadius: 4,
            }}
          />
        </Stack>
      </form>
    </Modal>
  )
}
