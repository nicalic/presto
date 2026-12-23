import type { Presentation, PrestoStore } from './store'
import type { Background } from '../slides/background'

/** Changes the latest presentation without replacing unrelated presentations in the store. */
export function updatePresentation(
  store: PrestoStore,
  id: string | undefined,
  change: (_presentation: Presentation) => Presentation,
): PrestoStore {
  const presentation = store.presentations.find((item) => item.id === id)
  if (!presentation) throw new Error('This presentation no longer exists.')
  const updated = change(presentation)
  return {
    ...store,
    presentations: store.presentations.map((item) => (item.id === id ? updated : item)),
  }
}

export function removePresentation(store: PrestoStore, id: string | undefined): PrestoStore {
  if (!store.presentations.some((item) => item.id === id))
    throw new Error('This presentation no longer exists.')
  return { ...store, presentations: store.presentations.filter((item) => item.id !== id) }
}

export function appendSlide(presentation: Presentation, slideId: string): Presentation {
  return { ...presentation, slides: [...presentation.slides, { id: slideId, elements: [] }] }
}

export function removeSlide(presentation: Presentation, slideId: string): Presentation {
  if (!presentation.slides.some((slide) => slide.id === slideId))
    throw new Error('This slide no longer exists.')
  if (presentation.slides.length === 1)
    throw new Error('This is the only slide. Delete the presentation instead.')
  return { ...presentation, slides: presentation.slides.filter((slide) => slide.id !== slideId) }
}

export function setBackground(
  presentation: Presentation,
  slideId: string,
  scope: 'slide' | 'default',
  background?: Background,
): Presentation {
  if (scope === 'default') return { ...presentation, defaultBackground: background }
  if (!presentation.slides.some((slide) => slide.id === slideId))
    throw new Error('This slide no longer exists.')
  return {
    ...presentation,
    slides: presentation.slides.map((slide) =>
      slide.id === slideId ? { ...slide, background } : slide,
    ),
  }
}

/** Changes order by ID, keeping current slide content and any slides added since the panel opened. */
export function reorderSlides(presentation: Presentation, ids: string[]): Presentation {
  const slides = new Map(presentation.slides.map((slide) => [slide.id, slide]))
  if (new Set(ids).size !== ids.length) throw new Error('A slide cannot appear more than once.')
  if (ids.some((id) => !slides.has(id))) throw new Error('A slide no longer exists.')
  return {
    ...presentation,
    slides: [
      ...ids.map((id) => slides.get(id)!),
      ...presentation.slides.filter((slide) => !ids.includes(slide.id)),
    ],
  }
}
