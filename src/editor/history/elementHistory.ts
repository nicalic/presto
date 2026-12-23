import type { SlideElement } from '../../slides/elements/model'

export const HISTORY_LIMIT = 50

export type HistoryFocus = { slideId: string; elementIds: string[] }
export type HistoryEntry = HistoryFocus & { before: SlideElement[]; after: SlideElement[] }
export type ElementHistory = { past: HistoryEntry[]; future: HistoryEntry[] }
export type HistoryDirection = 'undo' | 'redo'

export const EMPTY_HISTORY: ElementHistory = { past: [], future: [] }

function equalElement(left: SlideElement | undefined, right: SlideElement | undefined): boolean {
  if (left === right) return true
  if (!left || !right) return false

  return Object.keys({ ...left, ...right }).every(
    (key) => Reflect.get(left, key) === Reflect.get(right, key),
  )
}

/**
 * Records one undo step for a real content change, clears redo, and keeps the latest 50
 * steps.
 */
export function recordElementChange(
  history: ElementHistory,
  slideId: string,
  before: SlideElement[],
  after: SlideElement[],
): ElementHistory {
  if (
    before.length === after.length &&
    before.every((element, index) => equalElement(element, after[index]))
  )
    return history

  const ids = new Set([...before, ...after].map((element) => element.id))
  const elementIds = [...ids].filter(
    (id) =>
      !equalElement(
        before.find((element) => element.id === id),
        after.find((element) => element.id === id),
      ),
  )
  const entry = { slideId, elementIds, before, after }

  return { past: [...history.past, entry].slice(-HISTORY_LIMIT), future: [] }
}

/** Removes undo and redo steps for slides that have been deleted. */
export function availableHistory(history: ElementHistory, slideIds: string[]): ElementHistory {
  return {
    past: history.past.filter((entry) => slideIds.includes(entry.slideId)),
    future: history.future.filter((entry) => slideIds.includes(entry.slideId)),
  }
}

/**
 * Moves one step between undo and redo, returning the element content to restore without
 * changing the store.
 */
export function stepHistory(
  history: ElementHistory,
  direction: HistoryDirection,
): { history: ElementHistory; entry: HistoryEntry; elements: SlideElement[] } | null {
  if (direction === 'undo') {
    const entry = history.past.at(-1)
    if (!entry) return null

    return {
      entry,
      elements: entry.before,
      history: { past: history.past.slice(0, -1), future: [...history.future, entry] },
    }
  }

  const entry = history.future.at(-1)
  if (!entry) return null

  return {
    entry,
    elements: entry.after,
    history: { past: [...history.past, entry], future: history.future.slice(0, -1) },
  }
}
