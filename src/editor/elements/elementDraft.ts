import {
  elementValidationError,
  FONT_FAMILIES,
  youtubeUrl,
  type SlideElement,
} from '../../slides/elements/model'

// Form inputs can be empty or incomplete without creating invalid saved elements.

export type ElementDraft = {
  width: string | number
  height: string | number
  fontSize: string | number
  fontFamily: (typeof FONT_FAMILIES)[number]
  text: string
  color: string
  code: string
  src: string
  alt: string
  autoplay: boolean
}

export function createDraft(element: SlideElement): ElementDraft {
  return {
    width: element.width,
    height: element.height,
    fontSize: 'fontSize' in element ? element.fontSize : 1,
    fontFamily: element.type === 'text' ? element.fontFamily || 'Inter' : 'Inter',
    text: element.type === 'text' ? element.text : '',
    color: element.type === 'text' ? element.color : '#000000',
    code: element.type === 'code' ? element.code : '',
    src: 'src' in element ? element.src : '',
    alt: element.type === 'image' ? element.alt : '',
    autoplay: element.type === 'video' && element.autoplay,
  }
}

/** Treats an empty number field as invalid instead of converting it to zero. */
function number(value: number | string): number {
  return typeof value === 'string' && !value.trim() ? NaN : Number(value)
}

/**
 * Builds and validates the saved element from form values, keeping its original ID and
 * position.
 */
export function elementFromDraft(initial: SlideElement, draft: ElementDraft): SlideElement {
  const base = {
    id: initial.id,
    x: initial.x,
    y: initial.y,
    width: number(draft.width),
    height: number(draft.height),
  }

  let result: SlideElement

  switch (initial.type) {
    case 'text':
      result = {
        ...base,
        type: 'text',
        text: draft.text,
        color: draft.color,
        fontFamily: draft.fontFamily,
        fontSize: number(draft.fontSize),
      }
      break

    case 'code':
      result = { ...base, type: 'code', code: draft.code, fontSize: number(draft.fontSize) }
      break

    case 'image':
      result = { ...base, type: 'image', src: draft.src.trim(), alt: draft.alt }
      break

    case 'video':
      result = {
        ...base,
        type: 'video',
        src: youtubeUrl(draft.src) || draft.src,
        autoplay: draft.autoplay,
      }
      break
  }

  const error = elementValidationError(result)
  if (error) throw new Error(error)

  return result
}
