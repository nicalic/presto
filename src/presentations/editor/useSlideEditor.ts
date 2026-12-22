import { usePresentations } from '../context-value'
import {
  addElement,
  updateElement,
  deleteElements,
  transformElements,
  updateSlideElements,
  type ElementChange,
} from './operations'
import type { Bounds, SlideElement } from '../elements/model'

export function useSlideEditor(
  presentationId: string | undefined,
  onError: (_message: string) => void,
) {
  const { mutate } = usePresentations()

  function execute(slideId: string, change: ElementChange): boolean {
    try {
      if (!presentationId) throw new Error('No presentation is open.')

      const saved = mutate((store) => updateSlideElements(store, presentationId, slideId, change))
      void saved.catch((error) =>
        onError(error instanceof Error ? error.message : 'Could not save slide changes.'),
      )
      return true
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not edit slide.')
      return false
    }
  }

  return {
    addElement: (slideId: string, element: SlideElement) => execute(slideId, addElement(element)),
    updateElement: (slideId: string, element: SlideElement) =>
      execute(slideId, updateElement(element)),
    deleteElements: (slideId: string, ids: string[]) => execute(slideId, deleteElements(ids)),
    transformElements: (slideId: string, changes: Record<string, Bounds>) =>
      execute(slideId, transformElements(changes)),
  }
}
