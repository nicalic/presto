import { usePresentations } from '../../presentations/context-value'
import type { Background } from '../../slides/background'
import type { Presentation, PrestoStore, Slide } from '../../presentations/store'
import {
  updatePresentation,
  removePresentation,
  appendSlide,
  removeSlide,
  setBackground,
  reorderSlides,
} from '../../presentations/operations'

/** Runs presentation operations against the latest draft and reports local validation errors. */
export function usePresentationActions(
  id: string | undefined,
  onError: (_message: string) => void,
) {
  const { applyChange } = usePresentations()

  function perform(change: (_store: PrestoStore) => PrestoStore) {
    try {
      return applyChange(change)
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update presentation.')
      return null
    }
  }

  function update(change: (_presentation: Presentation) => Presentation) {
    return (
      perform((store) => updatePresentation(store, id, change))?.presentations.find(
        (item) => item.id === id,
      ) || null
    )
  }

  return {
    addSlide: () => update((presentation) => appendSlide(presentation, crypto.randomUUID())),
    deleteSlide: (slideId: string) => update((presentation) => removeSlide(presentation, slideId)),
    deletePresentation: () => !!perform((store) => removePresentation(store, id)),
    rename: (name: string) =>
      update((presentation) => {
        if (!name.trim()) throw new Error('Enter a presentation title.')
        return { ...presentation, name: name.trim() }
      }),
    setThumbnail: (thumbnail: string) => update((presentation) => ({ ...presentation, thumbnail })),
    setBackground: (slideId: string, scope: 'slide' | 'default', background?: Background) =>
      update((presentation) => setBackground(presentation, slideId, scope, background)),
    reorderSlides: (slides: Slide[]) =>
      update((presentation) =>
        reorderSlides(
          presentation,
          slides.map((slide) => slide.id),
        ),
      ),
  }
}
