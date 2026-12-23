import { useRef } from 'react'
import type { OnDrag, OnResize } from 'react-moveable'
import type { Bounds, SlideElement } from '../../slides/elements/model'

type DragFrame = Pick<OnDrag, 'target' | 'beforeDist' | 'transform'>
type ResizeFrame = Pick<OnResize, 'target' | 'width' | 'height'> & { drag: DragFrame }

type Frame = { target: HTMLElement | SVGElement; bounds: Bounds }
type Gesture = { width: number; height: number; frames: Frame[]; changes: Record<string, Bounds> }

// Moveable owns gesture geometry. This adapter converts its pixel results to saved percentages.
export function useElementTransform(
  canvas: HTMLElement | null,
  elements: SlideElement[],
  onTransform: (_changes: Record<string, Bounds>) => void,
) {
  const gesture = useRef<Gesture | null>(null)

  /**
   * Captures the canvas size and selected element bounds so every movement uses the same
   * starting point.
   */
  function begin(targets: (HTMLElement | SVGElement)[]) {
    const rect = canvas?.getBoundingClientRect()
    if (!rect?.width || !rect.height) return false

    const frames = targets.flatMap((target) => {
      const element = elements.find((item) => item.id === target.dataset.elementId)
      return element
        ? [
            {
              target,
              bounds: { x: element.x, y: element.y, width: element.width, height: element.height },
            },
          ]
        : []
    })
    gesture.current = { width: rect.width, height: rect.height, frames, changes: {} }
    return true
  }

  /**
   * Shows Moveable’s current result on screen and records percentage bounds without saving
   * each movement.
   */
  function preview(event: DragFrame | ResizeFrame) {
    const current = gesture.current
    const frame = current?.frames.find((item) => item.target === event.target)
    if (!current || !frame) return

    const resizing = 'drag' in event
    const drag = resizing ? event.drag : event
    const bounds = {
      x: frame.bounds.x + (drag.beforeDist[0] / current.width) * 100,
      y: frame.bounds.y + (drag.beforeDist[1] / current.height) * 100,
      width: resizing ? (event.width / current.width) * 100 : frame.bounds.width,
      height: resizing ? (event.height / current.height) * 100 : frame.bounds.height,
    }
    current.changes[frame.target.dataset.elementId!] = bounds
    event.target.style.transform = drag.transform
    if (resizing) {
      event.target.style.width = `${event.width}px`
      event.target.style.height = `${event.height}px`
    }
  }

  /**
   * Clears temporary styles and saves a completed gesture as one edit. Cancelled gestures
   * keep their original bounds.
   */
  function finish(event: { isDrag: boolean; inputEvent?: Event }) {
    const current = gesture.current
    gesture.current = null
    if (!current) return

    for (const { target, bounds } of current.frames) {
      target.style.transform = ''
      target.style.width = `${bounds.width}%`
      target.style.height = `${bounds.height}%`
    }

    if (!event.isDrag || event.inputEvent?.type.includes('cancel')) return

    const changed = current.frames.some(({ target, bounds }) => {
      const next = current.changes[target.dataset.elementId!]
      return (
        next &&
        Object.keys(bounds).some((key) => Reflect.get(bounds, key) !== Reflect.get(next, key))
      )
    })
    if (changed) onTransform(current.changes)
  }

  return { begin, preview, finish }
}
