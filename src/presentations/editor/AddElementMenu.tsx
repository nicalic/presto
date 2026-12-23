import { Button, Menu } from '@mantine/core'
import { ChevronDown, Code2, Image, Plus, Type, Video } from 'lucide-react'
import type { ElementType } from '../../slides/elements/model'

const elements = [
  { type: 'text', label: 'Text', Icon: Type },
  { type: 'image', label: 'Image', Icon: Image },
  { type: 'video', label: 'Video', Icon: Video },
  { type: 'code', label: 'Code', Icon: Code2 },
] as const

export function AddElementMenu({ onAdd }: { onAdd: (_type: ElementType) => void }) {
  return (
    <Menu trigger="click-hover" position="bottom-start" width={180} closeDelay={150} withinPortal>
      <Menu.Target>
        <Button
          color="violet"
          variant="filled"
          leftSection={<Plus size={16} aria-hidden="true" />}
          rightSection={<ChevronDown size={14} aria-hidden="true" />}
        >
          Add Element
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {elements.map(({ type, label, Icon }) => (
          <Menu.Item
            key={type}
            color="violet"
            leftSection={<Icon size={18} aria-hidden="true" />}
            onClick={() => onAdd(type)}
          >
            {label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}
