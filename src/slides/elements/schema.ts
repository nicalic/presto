import { z } from 'zod'

export const FONT_FAMILIES = ['Inter', 'Lora', 'Montserrat'] as const

/**
 * Accepts supported HTTPS YouTube embed URLs and removes query options so playback settings
 * are controlled by the app.
 */
export function youtubeUrl(value: string): string | null {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      ['youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname) &&
      /^\/embed\/[\w-]+$/.test(url.pathname)
      ? `${url.origin}${url.pathname}`
      : null
  } catch {
    return null
  }
}

export const imageSource = z
  .string()
  .regex(
    /^(https?:\/\/|data:image\/)/i,
    'Choose an image file or enter an HTTP or HTTPS image URL.',
  )
export const hexColour = z
  .string()
  .regex(/^#([\da-f]{3}|[\da-f]{6})$/i, 'Enter a valid HEX colour, such as #123ABC.')
const dimension = z
  .number({ error: 'Enter numeric dimensions and position.' })
  .min(1, 'Elements must be at least 1% wide and tall.')
  .max(100)
const fontSize = z
  .number({ error: 'Enter a positive font size.' })
  .positive('Enter a positive font size.')
const base = {
  id: z.string(),
  x: z.number().min(0),
  y: z.number().min(0),
  width: dimension,
  height: dimension,
}

export const elementSchema = z
  .discriminatedUnion('type', [
    z.object({
      ...base,
      type: z.literal('text'),
      text: z.string(),
      color: hexColour,
      fontSize,
      fontFamily: z.enum(FONT_FAMILIES).optional(),
    }),
    z.object({ ...base, type: z.literal('image'), src: imageSource, alt: z.string() }),
    z.object({
      ...base,
      type: z.literal('video'),
      src: z
        .string()
        .refine(
          (value) => !!youtubeUrl(value),
          'Enter a YouTube embed URL, such as https://www.youtube.com/embed/VIDEO_ID.',
        ),
      autoplay: z.boolean(),
    }),
    z.object({ ...base, type: z.literal('code'), code: z.string(), fontSize }),
  ])
  .refine(
    (value) => value.x + value.width <= 100.00001 && value.y + value.height <= 100.00001,
    'Elements must fit within the slide and be at least 1% wide and tall.',
  )

export type SlideElement = z.infer<typeof elementSchema>
