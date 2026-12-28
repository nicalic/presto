import type { PrestoStore } from '../presentations/store'
import { elementValidationError, type Bounds, type SlideElement } from '../slides/elements/model'

export type ElementChange = (_elements: SlideElement[]) => SlideElement[]

/**
 * Applies and validates an element change, returning a new store while leaving unrelated
 * slides untouched.
 */
export function updateSlideElements(
  store: PrestoStore,
  presentationId: string,
  slideId: string,
  change: ElementChange,
): PrestoStore {
  const presentation = store.presentations.find((item) => item.id === presentationId)
  if (!presentation) throw new Error('This presentation no longer exists.')

  const slide = presentation.slides.find((item) => item.id === slideId)
  if (!slide) throw new Error('This slide no longer exists.')

  const elements = change(slide.elements)
  for (const element of elements) {
    const error = elementValidationError(element)
    if (error) throw new Error(error)
  }

  return {
    ...store,
    presentations: store.presentations.map((item) =>
      item.id === presentationId
        ? {
            ...item,
            slides: item.slides.map((candidate) =>
              candidate.id === slideId ? { ...candidate, elements } : candidate,
            ),
          }
        : item,
    ),
  }
}

function requireElements(elements: SlideElement[], ids: string[]) {
  if (ids.some((id) => !elements.some((element) => element.id === id)))
    throw new Error('An element no longer exists.')
}

export function addElement(element: SlideElement): ElementChange {
  return (elements) => {
    if (elements.some((item) => item.id === element.id))
      throw new Error('This element already exists.')
    return [...elements, element]
  }
}

export function updateElement(element: SlideElement): ElementChange {
  return (elements) => {
    requireElements(elements, [element.id])
    return elements.map((item) => (item.id === element.id ? element : item))
  }
}

export function deleteElements(ids: string[]): ElementChange {
  return (elements) => {
    requireElements(elements, ids)
    return elements.filter((item) => !ids.includes(item.id))
  }
}

/**
 * Combines the bounds from a drag or resize into one element change, including group
 * movements.
 */
export function transformElements(changes: Record<string, Bounds>): ElementChange {
  return (elements) => {
    requireElements(elements, Object.keys(changes))
    return elements.map((item) => {
      const bounds = changes[item.id]
      if (!bounds) return item
      const scale = Math.max(1, 1 / bounds.width, 1 / bounds.height)
      return {
        ...item,
        ...bounds,
        width: bounds.width * scale,
        height: bounds.height * scale,
      }
    })
  }
}
