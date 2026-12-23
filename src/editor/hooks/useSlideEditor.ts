import { usePresentations } from '../../presentations/context-value'
import {
  addElement,
  updateElement,
  deleteElements,
  transformElements,
  type ElementChange,
} from '../operations'
import { availableHistory, EMPTY_HISTORY, type HistoryDirection } from '../history/elementHistory'
import type { Bounds, SlideElement } from '../../slides/elements/model'

export function useSlideEditor(
  presentationId: string | undefined,
  onError: (_message: string) => void,
) {
  const { store, elementHistory } = usePresentations()
  const presentation = store?.presentations.find((item) => item.id === presentationId)
  const history = availableHistory(
    elementHistory.histories[presentationId || ''] || EMPTY_HISTORY,
    presentation?.slides.map((slide) => slide.id) || [],
  )

  /**
   * Returns whether the local edit was accepted so dialogs can close; autosave handles the
   * server request later.
   */
  function execute(slideId: string, change: ElementChange): boolean {
    try {
      if (!presentationId) throw new Error('No presentation is open.')

      const saved = elementHistory.edit(presentationId, slideId, change)
      void saved.catch((error) =>
        onError(error instanceof Error ? error.message : 'Could not save slide changes.'),
      )
      return true
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not edit slide.')
      return false
    }
  }

  function restore(direction: HistoryDirection) {
    try {
      if (!presentationId) return null

      const result = elementHistory.restore(presentationId, direction)
      if (!result) return null

      void result.persisted.catch((error) =>
        onError(error instanceof Error ? error.message : 'Could not save history change.'),
      )
      return result.focus
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not restore slide content.')
      return null
    }
  }

  return {
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo: () => restore('undo'),
    redo: () => restore('redo'),
    addElement: (slideId: string, element: SlideElement) => execute(slideId, addElement(element)),
    updateElement: (slideId: string, element: SlideElement) =>
      execute(slideId, updateElement(element)),
    deleteElements: (slideId: string, ids: string[]) => execute(slideId, deleteElements(ids)),
    transformElements: (slideId: string, changes: Record<string, Bounds>) =>
      execute(slideId, transformElements(changes)),
  }
}
