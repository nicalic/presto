import { z } from 'zod'
import { backgroundSchema } from '../slides/background'
import { elementSchema } from '../slides/elements/schema'

const elements = z.array(z.unknown()).transform((values) =>
  values.flatMap((value) => {
    const result = elementSchema.safeParse(value)
    return result.success ? [result.data] : []
  }),
)

export const slideSchema = z.looseObject({
  id: z.string(),
  elements,
  background: backgroundSchema.optional().catch(undefined),
})
export const contentShape = {
  name: z.string(),
  description: z.string().catch(''),
  thumbnail: z.string().catch(''),
  slides: z.array(slideSchema).min(1),
  defaultBackground: backgroundSchema.optional().catch(undefined),
}
export const revisionSchema = z.object({
  id: z.string(),
  createdAt: z.number().finite(),
  content: z.object(contentShape),
})
export const presentationSchema = z.looseObject({
  id: z.string(),
  ...contentShape,
  revisions: z.array(revisionSchema).optional().catch(undefined),
})
export type Slide = z.infer<typeof slideSchema>
export type Presentation = z.infer<typeof presentationSchema>
export type Revision = z.infer<typeof revisionSchema>
export type PresentationContent = z.infer<typeof revisionSchema>['content']

export const storeSchema = z.looseObject({
  presentations: z
    .array(z.unknown())
    .catch([])
    .transform((values) =>
      values.flatMap((value) => {
        const result = presentationSchema.safeParse(value)
        return result.success ? [result.data] : []
      }),
    ),
})
