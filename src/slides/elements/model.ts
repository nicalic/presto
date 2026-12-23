import { elementSchema, type SlideElement } from './schema'
export { youtubeUrl, FONT_FAMILIES } from './schema'
export type { SlideElement } from './schema'

export type Bounds = Pick<SlideElement, 'x' | 'y' | 'width' | 'height'>

export type ElementType = SlideElement['type']

export function newElement(type: ElementType): SlideElement {
  const base = { id: crypto.randomUUID(), x: 0, y: 0, width: 40, height: 30 }

  switch (type) {
    case 'text':
      return { ...base, type, text: '', fontSize: 1, color: '#000000', fontFamily: 'Inter' }

    case 'image':
      return { ...base, type, src: '', alt: '' }

    case 'video':
      return { ...base, type, src: '', autoplay: false }

    case 'code':
      return { ...base, type, code: '', fontSize: 1 }
  }
}

export function elementValidationError(value: unknown): string | null {
  const result = elementSchema.safeParse(value)
  return result.success ? null : result.error.issues[0].message
}

export function isSlideElement(value: unknown): value is SlideElement {
  return elementSchema.safeParse(value).success
}
