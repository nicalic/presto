import { useRef } from 'react'
import { ActionIcon, Button, FileButton, Group, Text, Tooltip } from '@mantine/core'
import { Image } from 'lucide-react'

type Props = {
  actionLabel?: string
  label: string
  file: File | null
  onChange: (_file: File | null) => void
}

export function ThumbnailPicker({
  label,
  file,
  onChange,
  actionLabel = 'Choose thumbnail image',
}: Props) {
  const resetFile = useRef<() => void>(null)

  function clear() {
    resetFile.current?.()
    onChange(null)
  }

  return (
    <div>
      <Text size="sm" fw={500} mb={6}>
        {label}
      </Text>
      <Group gap="sm">
        <FileButton onChange={onChange} accept="image/*" resetRef={resetFile}>
          {(props) => (
            <Tooltip label={actionLabel}>
              <ActionIcon
                {...props}
                type="button"
                variant="default"
                size={40}
                aria-label={actionLabel}
              >
                <Image size={20} aria-hidden="true" />
              </ActionIcon>
            </Tooltip>
          )}
        </FileButton>
        <Text size="sm" c={file ? undefined : 'dimmed'}>
          {file ? file.name : 'No image selected'}
        </Text>
        {file && (
          <Button type="button" variant="subtle" size="xs" onClick={clear}>
            Remove
          </Button>
        )}
      </Group>
    </div>
  )
}
