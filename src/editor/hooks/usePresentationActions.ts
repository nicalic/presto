import { usePresentations } from '../../presentations/context-value'
import type { Background } from '../../slides/background'
import type { Presentation, Slide } from '../../presentations/store'

export function usePresentationActions(
  id: string | undefined,
  onError: (_message: string) => void,
) {
  const { mutate } = usePresentations()

  /**
   * Changes the latest local presentation and reports whether the change was accepted for
   * autosave.
   */
  function update(change: (_presentation: Presentation) => Presentation): boolean {
    try {
      const accepted = mutate((store) => {
        const presentation = store.presentations.find((item) => item.id === id)
        if (!presentation) throw new Error('This presentation no longer exists.')
        return {
          ...store,
          presentations: store.presentations.map((item) => (item.id === id ? change(item) : item)),
        }
      })
      void accepted.catch((error) =>
        onError(error instanceof Error ? error.message : 'Could not update presentation.'),
      )
      return true
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update presentation.')
      return false
    }
  }

  return {
    setBackground: (slideId: string, scope: 'slide' | 'default', background?: Background) =>
      update((presentation) => {
        if (scope === 'default') return { ...presentation, defaultBackground: background }
        if (!presentation.slides.some((slide) => slide.id === slideId))
          throw new Error('This slide no longer exists.')
        return {
          ...presentation,
          slides: presentation.slides.map((slide) =>
            slide.id === slideId ? { ...slide, background } : slide,
          ),
        }
      }),
    reorderSlides: (slides: Slide[]) =>
      update((presentation) => {
        const ids = slides.map((slide) => slide.id)
        if (ids.some((slideId) => !presentation.slides.some((slide) => slide.id === slideId)))
          throw new Error('A slide no longer exists.')
        return {
          ...presentation,
          slides: [
            ...ids.map((slideId) => presentation.slides.find((slide) => slide.id === slideId)!),
            ...presentation.slides.filter((slide) => !ids.includes(slide.id)),
          ],
        }
      }),
  }
}
