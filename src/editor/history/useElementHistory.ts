import { useRef, useState } from 'react'
import type { PrestoStore } from '../../presentations/store'
import { updateSlideElements, type ElementChange } from '../operations'
import {
  availableHistory,
  EMPTY_HISTORY,
  recordElementChange,
  stepHistory,
  type ElementHistory,
  type HistoryDirection,
  type HistoryFocus,
} from './elementHistory'

type Mutate = (_change: (_store: PrestoStore) => PrestoStore) => Promise<PrestoStore>

/** Keeps separate undo histories for each presentation throughout the signed-in session. */
export function useElementHistory(mutate: Mutate, getStore: () => PrestoStore | null) {
  const [histories, setHistories] = useState<Record<string, ElementHistory>>({})
  const latest = useRef<Record<string, ElementHistory>>({})

  function publish(presentationId: string, history: ElementHistory) {
    latest.current = { ...latest.current, [presentationId]: history }
    setHistories(latest.current)
  }

  /** Applies an element change and records its before and after content as one undo step. */
  function edit(
    presentationId: string,
    slideId: string,
    change: ElementChange,
  ): Promise<PrestoStore> {
    let history: ElementHistory | undefined
    const persisted = mutate((store) => {
      const updated = updateSlideElements(store, presentationId, slideId, change)
      const before = store.presentations
        .find((item) => item.id === presentationId)!
        .slides.find((item) => item.id === slideId)!.elements
      const after = updated.presentations
        .find((item) => item.id === presentationId)!
        .slides.find((item) => item.id === slideId)!.elements
      history = recordElementChange(
        latest.current[presentationId] || EMPTY_HISTORY,
        slideId,
        before,
        after,
      )

      return history === latest.current[presentationId] ? store : updated
    })

    if (history) publish(presentationId, history)
    return persisted
  }

  /**
   * Applies an undo or redo step and returns the slide and surviving elements the editor
   * should focus.
   */
  function restore(
    presentationId: string,
    direction: HistoryDirection,
  ): { focus: HistoryFocus; persisted: Promise<PrestoStore> } | null {
    const presentation = getStore()?.presentations.find((item) => item.id === presentationId)
    if (!presentation) return null

    const history = availableHistory(
      latest.current[presentationId] || EMPTY_HISTORY,
      presentation.slides.map((slide) => slide.id),
    )
    const step = stepHistory(history, direction)
    if (!step) return null

    const persisted = mutate((store) =>
      updateSlideElements(store, presentationId, step.entry.slideId, () => step.elements),
    )
    publish(presentationId, step.history)

    return {
      focus: {
        slideId: step.entry.slideId,
        elementIds: step.entry.elementIds.filter((id) =>
          step.elements.some((element) => element.id === id),
        ),
      },
      persisted,
    }
  }

  function reset(presentationId?: string) {
    const next = { ...latest.current }
    if (presentationId) delete next[presentationId]
    latest.current = presentationId ? next : {}
    setHistories(latest.current)
  }

  return { histories, edit, restore, reset }
}

export type ElementHistoryApi = Omit<ReturnType<typeof useElementHistory>, 'reset'>
