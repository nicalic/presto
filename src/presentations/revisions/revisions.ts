import type { Presentation, PrestoStore } from '../store'
import type { Revision } from '../schema'

export const REVISION_INTERVAL = 60_000

/**
 * Copies presentation content into a restore point without nesting its existing revision
 * history.
 */
export function createRevision(presentation: Presentation, now: number): Revision {
  const { name, description, thumbnail, slides, defaultBackground } = presentation
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    content: structuredClone({ name, description, thumbnail, slides, defaultBackground }),
  }
}

/**
 * Preserves the starting content on the first edit, then records edited content at least one
 * minute apart.
 */
export function captureRevisions(
  before: PrestoStore,
  after: PrestoStore,
  now = Date.now(),
): PrestoStore {
  return {
    ...after,
    presentations: after.presentations.map((presentation) => {
      const previous = before.presentations.find((item) => item.id === presentation.id)
      if (previous === presentation) return presentation

      const revisions = presentation.revisions || []
      if (!revisions.length)
        return { ...presentation, revisions: [createRevision(previous || presentation, now)] }
      if (now - revisions[revisions.length - 1].createdAt < REVISION_INTERVAL) return presentation

      return { ...presentation, revisions: [...revisions, createRevision(presentation, now)] }
    }),
  }
}
