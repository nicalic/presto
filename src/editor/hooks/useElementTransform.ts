import { useRef } from 'react'
import type { OnDrag, OnResize } from 'react-moveable'
import type { Bounds, SlideElement } from '../../slides/elements/model'

type DragFrame = Pick<OnDrag, 'target' | 'beforeDist'>
type ResizeFrame = Pick<OnResize, 'target' | 'width' | 'height'> & { drag: DragFrame }

type Frame = { target: HTMLElement | SVGElement; bounds: Bounds }
type Gesture = { width: number; height: number; frames: Frame[]; changes: Record<string, Bounds> }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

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
    const rawX = frame.bounds.x + (drag.beforeDist[0] / current.width) * 100
    const rawY = frame.bounds.y + (drag.beforeDist[1] / current.height) * 100
    let bounds: Bounds
    if (resizing) {
      const rawRight = rawX + (event.width / current.width) * 100
      const rawBottom = rawY + (event.height / current.height) * 100
      const x = clamp(rawX, 0, 99)
      const y = clamp(rawY, 0, 99)
      bounds = {
        x,
        y,
        width: clamp(rawRight, x + 1, 100) - x,
        height: clamp(rawBottom, y + 1, 100) - y,
      }
    } else {
      // Every member of a group gets the same constrained delta, preserving its layout.
      const minX = Math.max(...current.frames.map(({ bounds }) => -bounds.x))
      const maxX = Math.min(...current.frames.map(({ bounds }) => 100 - bounds.x - bounds.width))
      const minY = Math.max(...current.frames.map(({ bounds }) => -bounds.y))
      const maxY = Math.min(...current.frames.map(({ bounds }) => 100 - bounds.y - bounds.height))
      const deltaX = clamp((drag.beforeDist[0] / current.width) * 100, minX, maxX)
      const deltaY = clamp((drag.beforeDist[1] / current.height) * 100, minY, maxY)
      bounds = {
        x: frame.bounds.x + deltaX,
        y: frame.bounds.y + deltaY,
        width: frame.bounds.width,
        height: frame.bounds.height,
      }
    }
    current.changes[frame.target.dataset.elementId!] = bounds
    event.target.style.transform = `translate(${((bounds.x - frame.bounds.x) / 100) * current.width}px, ${((bounds.y - frame.bounds.y) / 100) * current.height}px)`
    if (resizing) {
      event.target.style.width = `${(bounds.width / 100) * current.width}px`
      event.target.style.height = `${(bounds.height / 100) * current.height}px`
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
