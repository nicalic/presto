import { z } from 'zod'
import { backgroundSchema } from '../slides/background'
import { elementSchema } from '../slides/elements/schema'

export const slideSchema = z.looseObject({
  id: z.string(),
  elements: z.array(elementSchema),
  background: backgroundSchema.optional(),
})
export const contentShape = {
  name: z.string(),
  description: z.string().default(''),
  thumbnail: z.string().default(''),
  slides: z.array(slideSchema).min(1),
  defaultBackground: backgroundSchema.optional(),
}
export const revisionSchema = z.object({
  id: z.string(),
  createdAt: z.number().finite(),
  content: z.object(contentShape),
})
export const presentationSchema = z.looseObject({
  id: z.string(),
  ...contentShape,
  revisions: z.array(revisionSchema).optional(),
})
export type Slide = z.infer<typeof slideSchema>
export type Presentation = z.infer<typeof presentationSchema>
export type Revision = z.infer<typeof revisionSchema>
export type PresentationContent = z.infer<typeof revisionSchema>['content']

// Missing optional fields have defaults; invalid content must never disappear on a later save.
export const storeSchema = z.looseObject({
  presentations: z.array(presentationSchema).default([]),
})
