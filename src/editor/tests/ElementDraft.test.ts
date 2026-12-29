import { expect, it } from 'vitest'
import { createDraft, elementFromDraft } from '../elements/elementDraft'
import { newElement, type ElementType } from '../../slides/elements/model'
import { addElement, transformElements, updateElement, updateSlideElements } from '../operations'
import { newPresentation } from '../../presentations/store'

it.each(['text', 'image', 'video', 'code'] as ElementType[])(
  'builds a validated %s draft without unsafe type patches',
  (type) => {
    const element = newElement(type)
    const draft = {
      ...createDraft(element),
      text: 'Hello',
      code: 'print("Hello")',
      src:
        type === 'image'
          ? 'https://example.com/image.png'
          : 'https://www.youtube.com/embed/abc123?si=xyz',
      alt: 'Example',
    }
    expect(elementFromDraft(element, draft)).toMatchObject({ type, id: element.id })
    expect(() => elementFromDraft(element, { ...draft, width: '' })).toThrow('numeric')
  },
)

it('rejects invalid colour and numeric drafts before saving', () => {
  const element = newElement('text'),
    draft = createDraft(element)

  expect(() => elementFromDraft(element, { ...draft, color: 'red' })).toThrow('HEX')
  expect(() => elementFromDraft(element, { ...draft, fontSize: '' })).toThrow('positive')
  expect(() => elementFromDraft(element, { ...draft, width: 0 })).toThrow('1%')
})

it('targets stable slide IDs and reports missing slides and elements', () => {
  const presentation = newPresentation('Demo', '', '')
  const slide = presentation.slides[0]
  const store = { presentations: [presentation] },
    element = newElement('text')
  const updated = updateSlideElements(store, presentation.id, slide.id, addElement(element))

  expect(updated.presentations[0].slides[0].elements).toEqual([element])
  expect(slide.elements).toEqual([])
  expect(() => updateSlideElements(store, presentation.id, 'missing', addElement(element))).toThrow(
    'slide no longer exists',
  )

  expect(() =>
    updateSlideElements(store, presentation.id, slide.id, updateElement(element)),
  ).toThrow('element no longer exists')
})

it('constrains transformed bounds before validating the slide', () => {
  const presentation = newPresentation('Demo', '', '')
  const slide = presentation.slides[0]
  const element = newElement('text')
  const store = {
    presentations: [{ ...presentation, slides: [{ ...slide, elements: [element] }] }],
  }
  const updated = updateSlideElements(
    store,
    presentation.id,
    slide.id,
    transformElements({
      [element.id]: { x: -4, y: 99.8, width: 120, height: 0.2 },
    }),
  )

  expect(updated.presentations[0].slides[0].elements[0]).toMatchObject({
    x: 0,
    y: 99,
    width: 100,
    height: 1,
  })
})
