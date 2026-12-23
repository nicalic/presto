import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react'
import Moveable from 'react-moveable'
import Selecto from 'react-selecto'
import { EditableElement } from '../elements/EditableElement'
import type { Bounds, SlideElement } from '../../slides/elements/model'
import type { Slide } from '../../presentations/store'
import { backgroundStyle, type Background } from '../../slides/background'
import { useElementTransform } from '../hooks/useElementTransform'

type Props = {
  background?: Background
  slide: Slide
  slideNumber: number
  selection: string[]
  onSelectionChange: (_ids: string[]) => void
  marqueeActive: boolean
  onEdit: (_element: SlideElement) => void
  onDelete: (_ids: string[]) => void
  onTransform: (_changes: Record<string, Bounds>) => void
}

export function SlideEditorCanvas({
  slide,
  background,
  slideNumber,
  selection,
  onSelectionChange,
  marqueeActive,
  onEdit,
  onDelete,
  onTransform,
}: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [canvas, setCanvas] = useState<HTMLDivElement | null>(null)
  const moveable = useRef<Moveable>(null)
  const transform = useElementTransform(canvas, slide.elements, onTransform)
  const selector = `#${id} > .slide-element`

  useLayoutEffect(() => {
    moveable.current?.updateSelectors()
    if (!moveable.current?.isDragging()) moveable.current?.updateRect()
  }, [selection, slide.elements, canvas])

  /**
   * Updates selection before handing a drag to Moveable. Shift, Ctrl, and Cmd clicks change
   * selection without starting a drag.
   */
  function start(event: MouseEvent<HTMLDivElement> | TouchEvent<HTMLDivElement>) {
    if ('button' in event && event.button !== 0) return
    const target = event.target as HTMLElement
    if (target.closest('.moveable-control-box, button, iframe')) return

    const elementId = target.closest<HTMLElement>('[data-element-id]')?.dataset.elementId
    if (!elementId) {
      if (!marqueeActive) onSelectionChange([])
      return
    }

    const modified = event.shiftKey || event.ctrlKey || event.metaKey
    if (modified) {
      onSelectionChange(
        selection.includes(elementId)
          ? selection.filter((value) => value !== elementId)
          : [...selection, elementId],
      )
      return
    }

    const input = event.nativeEvent
    if (!selection.includes(elementId)) {
      onSelectionChange([elementId])
      void moveable.current?.waitToChangeTarget().then(() => moveable.current?.dragStart(input))
    } else if (!moveable.current?.isDragging()) moveable.current?.dragStart(input)
  }

  return (
    <div
      id={id}
      style={backgroundStyle(background)}
      ref={setCanvas}
      className={`slide-canvas${marqueeActive ? ' marquee-active' : ''}`}
      role="group"
      aria-label={`Slide ${slideNumber}`}
      onMouseDown={start}
      onTouchStart={start}
    >
      {slide.elements.map((element) => (
        <EditableElement
          key={element.id}
          element={element}
          selected={selection.includes(element.id)}
          onSelect={() => onSelectionChange([element.id])}
          onEdit={() => onEdit(element)}
          onDelete={() => onDelete([element.id])}
        />
      ))}
      {canvas && (
        <Moveable
          ref={moveable}
          target={[`${selector}.selected`]}
          container={canvas}
          snapContainer={canvas}
          className="slide-moveable"
          draggable
          resizable={selection.length === 1}
          renderDirections={selection.length === 1 ? ['nw', 'ne', 'sw', 'se'] : []}
          origin={false}
          keepRatio
          throttleResize={0}
          snappable
          bounds={{ position: 'css', left: 0, top: 0, right: 0, bottom: 0 }}
          passDragArea
          preventClickEventOnDrag
          checkInput
          onDragStart={(event) => {
            if (
              event.inputEvent.shiftKey ||
              event.inputEvent.ctrlKey ||
              event.inputEvent.metaKey ||
              !transform.begin([event.target])
            ) {
              return false
            }
            event.set([0, 0])
          }}
          onDrag={transform.preview}
          onDragEnd={transform.finish}
          onDragGroupStart={(event) => {
            if (
              event.inputEvent.shiftKey ||
              event.inputEvent.ctrlKey ||
              event.inputEvent.metaKey ||
              !transform.begin(event.targets)
            ) {
              return false
            }
            event.events.forEach((item) => item.set([0, 0]))
          }}
          onDragGroup={(event) => event.events.forEach(transform.preview)}
          onDragGroupEnd={transform.finish}
          onResizeStart={(event) => {
            if (!transform.begin([event.target])) {
              return false
            }
            const rect = canvas.getBoundingClientRect()
            event.setMin([rect.width / 100, rect.height / 100])
            if (event.dragStart) event.dragStart.set([0, 0])
          }}
          onResize={transform.preview}
          onResizeEnd={transform.finish}
        />
      )}
      {canvas && marqueeActive && (
        <Selecto
          container={canvas}
          dragContainer={canvas}
          boundContainer={canvas}
          selectableTargets={[selector]}
          selectByClick={false}
          selectFromInside={false}
          hitRate={0}
          checkInput
          onDragStart={(event) => {
            const target = event.inputEvent.target as HTMLElement
            if (target.closest('.slide-element, .moveable-control-box, button')) event.stop()
            else onSelectionChange([])
          }}
          onSelectEnd={(event) =>
            onSelectionChange(
              event.selected.flatMap((target) => {
                const elementId = (target as HTMLElement).dataset.elementId
                return elementId ? [elementId] : []
              }),
            )
          }
        />
      )}
      <span className="slide-number">{slideNumber}</span>
    </div>
  )
}
