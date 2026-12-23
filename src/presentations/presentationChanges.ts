import type { Presentation, PrestoStore, Slide } from './store'
import type { Revision } from './schema'
import type { SlideElement } from '../slides/elements/model'

type Change = { before: Presentation | undefined; after: Presentation | null }

export type PresentationChanges = Map<string, Change>

/**
 * Combines unsaved edits per presentation, keeping the original state and the latest edited
 * state.
 */
export function collectPresentationChanges(
  before: PrestoStore,
  after: PrestoStore,
  pending: PresentationChanges,
) {
  const ids = new Set([...before.presentations, ...after.presentations].map((item) => item.id))

  for (const id of ids) {
    const previous = before.presentations.find((item) => item.id === id)
    const next = after.presentations.find((item) => item.id === id)
    if (previous !== next)
      pending.set(id, {
        before: pending.has(id) ? pending.get(id)!.before : previous,
        after: next || null,
      })
  }
}

/**
 * Copies locally changed fields onto the server version, keeping server changes to other
 * fields.
 */
function mergeFields<T extends object>(before: T, after: T, remote: T): T {
  return {
    ...remote,
    ...Object.fromEntries(
      Object.entries(after).filter(([key, value]) => value !== before[key as keyof T]),
    ),
  }
}

/**
 * Merges items by ID, applying local edits and ordering while keeping new server items.
 * Refuses to edit an item that the server has already deleted.
 */
function mergeCollection<T extends { id: string }>(
  before: T[],
  after: T[],
  remote: T[],
  merge: (_before: T, _after: T, _remote: T) => T,
): T[] {
  const deleted = new Set(
    before.filter((item) => !after.some((next) => next.id === item.id)).map((item) => item.id),
  )

  for (const item of after) {
    const previous = before.find((candidate) => candidate.id === item.id)
    if (previous && previous !== item && !remote.some((candidate) => candidate.id === item.id))
      throw new Error('Content being edited no longer exists on the server.')
  }

  const orderChanged =
    before.length !== after.length || before.some((item, index) => item.id !== after[index].id)

  const ordered = orderChanged
    ? [
        ...after,
        ...remote.filter(
          (item) =>
            !before.some((previous) => previous.id === item.id) &&
            !after.some((next) => next.id === item.id),
        ),
      ]
    : [
        ...remote,
        ...after.filter(
          (item) =>
            !remote.some((current) => current.id === item.id) &&
            !before.some((previous) => previous.id === item.id),
        ),
      ]

  return (
    ordered
      // Reordering an existing item must not bring back content deleted on the server.
      .filter(
        (item) =>
          !deleted.has(item.id) &&
          (!before.some((previous) => previous.id === item.id) ||
            remote.some((current) => current.id === item.id)),
      )
      .map((item) => {
        const previous = before.find((candidate) => candidate.id === item.id)
        const next = after.find((candidate) => candidate.id === item.id)
        const current = remote.find((candidate) => candidate.id === item.id)
        if (!next || previous === next) return current || item
        if (!previous) return next
        if (!current) throw new Error('Content being edited no longer exists on the server.')
        return merge(previous, next, current)
      })
  )
}

/**
 * Merges slide settings and element changes separately so unrelated server edits are
 * preserved.
 */
function mergeSlide(before: Slide, after: Slide, remote: Slide): Slide {
  return {
    ...mergeFields(before, after, remote),
    elements:
      before.elements === after.elements
        ? remote.elements
        : mergeCollection<SlideElement>(
            before.elements,
            after.elements,
            remote.elements,
            mergeFields,
          ),
  }
}

/** Keeps restore points added by either tab; revisions are never removed by ordinary edits. */
function mergeRevisions(local: Revision[] = [], remote: Revision[] = []) {
  return [
    ...new Map([...remote, ...local].map((revision) => [revision.id, revision])).values(),
  ].sort((left, right) => left.createdAt - right.createdAt)
}

/** Applies pending presentation edits to a fresh store before saving or displaying it. */
export function applyPresentationChanges(
  store: PrestoStore,
  changes: PresentationChanges,
): PrestoStore {
  const presentations = store.presentations
    .filter((item) => changes.get(item.id)?.after !== null)
    .map((remote) => {
      const change = changes.get(remote.id)
      if (!change?.after) return remote
      if (!change.before) return change.after
      return {
        ...mergeFields(change.before, change.after, remote),
        revisions: mergeRevisions(change.after.revisions, remote.revisions),
        slides:
          change.before.slides === change.after.slides
            ? remote.slides
            : mergeCollection(change.before.slides, change.after.slides, remote.slides, mergeSlide),
      }
    })

  for (const [id, change] of changes) {
    if (change.after && !store.presentations.some((item) => item.id === id)) {
      if (change.before) throw new Error('This presentation no longer exists on the server.')
      presentations.push(change.after)
    }
  }

  return { ...store, presentations }
}
