export type Bounds = { x: number; y: number; width: number; height: number }

type Base = Bounds & { id: string }

export type SlideElement = Base &
  (
    | { type: 'text'; text: string; fontSize: number; color: string }
    | { type: 'image'; src: string; alt: string }
    | { type: 'video'; src: string; autoplay: boolean }
    | { type: 'code'; code: string; fontSize: number }
  )

export type ElementType = SlideElement['type']

export function newElement(type: ElementType): SlideElement {
  const base = { id: crypto.randomUUID(), x: 0, y: 0, width: 40, height: 30 }

  switch (type) {
    case 'text':
      return { ...base, type, text: '', fontSize: 1, color: '#000000' }

    case 'image':
      return { ...base, type, src: '', alt: '' }

    case 'video':
      return { ...base, type, src: '', autoplay: false }

    case 'code':
      return { ...base, type, code: '', fontSize: 1 }
  }
}

export function youtubeUrl(value: string): string | null {
  try {
    const url = new URL(value)
    if (
      url.protocol !== 'https:' ||
      !['youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)
    )
      return null
    if (!/^\/embed\/[\w-]+$/.test(url.pathname)) return null
    return `${url.origin}${url.pathname}`
  } catch {
    return null
  }
}

export function elementValidationError(value: unknown): string | null {
  if (!value || typeof value !== 'object') return 'Invalid element.'

  const e = value as Record<string, unknown>
  if (typeof e.id !== 'string') return 'Invalid element identity.'
  if (
    !['x', 'y', 'width', 'height'].every(
      (key) => typeof e[key] === 'number' && Number.isFinite(e[key]),
    )
  )
    return 'Enter numeric dimensions and position.'

  const { x, y, width, height } = e as Bounds
  if (x < 0 || y < 0 || width < 1 || height < 1 || x + width > 100.00001 || y + height > 100.00001)
    return 'Elements must fit within the slide and be at least 1% wide and tall.'
  if (
    (e.type === 'text' || e.type === 'code') &&
    (typeof e.fontSize !== 'number' || !Number.isFinite(e.fontSize) || e.fontSize <= 0)
  )
    return 'Enter a positive font size.'

  switch (e.type) {
    case 'text':
      if (typeof e.text !== 'string') return 'Enter text.'
      return typeof e.color === 'string' && /^#([\da-f]{3}|[\da-f]{6})$/i.test(e.color)
        ? null
        : 'Enter a valid HEX colour, such as #123ABC.'

    case 'code':
      return typeof e.code === 'string' ? null : 'Enter code.'

    case 'image':
      return typeof e.alt === 'string' &&
        typeof e.src === 'string' &&
        /^(https?:\/\/|data:image\/)/i.test(e.src)
        ? null
        : 'Choose an image file or enter an HTTP or HTTPS image URL.'

    case 'video':
      return typeof e.src === 'string' && youtubeUrl(e.src) && typeof e.autoplay === 'boolean'
        ? null
        : 'Enter a YouTube embed URL, such as https://www.youtube.com/embed/VIDEO_ID.'

    default:
      return 'Unknown element type.'
  }
}

export function isSlideElement(value: unknown): value is SlideElement {
  return elementValidationError(value) === null
}
