import { z } from 'zod'
import type { CSSProperties } from 'react'
import { hexColour, imageSource } from '../elements/schema'

export const backgroundSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('solid'), color: hexColour }),
  z.object({
    type: z.literal('gradient'),
    from: hexColour,
    to: hexColour,
    angle: z.number().min(0).max(360),
  }),
  z.object({ type: z.literal('image'), src: imageSource }),
])
export type Background = z.infer<typeof backgroundSchema>
export const WHITE_BACKGROUND: Background = { type: 'solid', color: '#ffffff' }

export function backgroundStyle(background: Background = WHITE_BACKGROUND): CSSProperties {
  switch (background.type) {
    case 'solid':
      return { background: background.color }
    case 'gradient':
      return {
        background: `linear-gradient(${background.angle}deg, ${background.from}, ${background.to})`,
      }
    case 'image':
      return {
        backgroundImage: `url(${JSON.stringify(background.src)})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
  }
}
