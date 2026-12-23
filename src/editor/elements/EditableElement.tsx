import { useState } from 'react'
import { ElementContent } from '../../slides/elements/ElementContent'
import type { SlideElement } from '../../slides/elements/model'

type Props = {
  element: SlideElement
  selected: boolean
  onSelect: () => void
  onEdit: () => void
  onDelete: () => void
}

export function EditableElement({ element, selected, onSelect, onEdit, onDelete }: Props) {
  const [interacting, setInteracting] = useState(false)

  return (
    <div
      className={`slide-element${selected ? ' selected' : ''}`}
      style={{
        left: `${element.x}%`,
        top: `${element.y}%`,
        width: `${element.width}%`,
        height: `${element.height}%`,
      }}
      data-element-id={element.id}
      role="group"
      aria-label={`${element.type} element`}
      tabIndex={0}
      onClick={(event) => {
        if (!event.shiftKey && !event.ctrlKey && !event.metaKey) onSelect()
      }}
      onDoubleClick={onEdit}
      onContextMenu={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onDelete()
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter') {
          event.preventDefault()
          onSelect()
          onEdit()
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
          event.preventDefault()
          onDelete()
        }
      }}
    >
      <ElementContent element={element} />
      {element.type === 'video' && (
        <>
          {!interacting && <div className="video-interaction-cover" />}
          <button
            className="video-mode"
            onMouseDown={(event) => event.stopPropagation()}
            onTouchStart={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation()
              setInteracting((value) => !value)
            }}
          >
            {interacting ? 'Edit video' : 'Use video controls'}
          </button>
        </>
      )}
    </div>
  )
}
