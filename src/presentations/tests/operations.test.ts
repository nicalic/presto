import { expect, it } from 'vitest'
import { newPresentation } from '../store'
import {
  appendSlide,
  removeSlide,
  reorderSlides,
  setBackground,
  updatePresentation,
} from '../operations'

it('updates only the requested presentation and rejects missing targets', () => {
  const first = newPresentation('First', '', ''),
    second = newPresentation('Second', '', '')
  const original = { presentations: [first, second] }
  const result = updatePresentation(original, first.id, (deck) => ({ ...deck, name: 'Changed' }))
  expect(result.presentations[0].name).toBe('Changed')
  expect(result.presentations[1]).toBe(second)
  expect(first.name).toBe('First')
  expect(() => updatePresentation(original, 'missing', (deck) => deck)).toThrow('no longer exists')
})

it('prevents deleting the last slide and preserves inherited backgrounds on new slides', () => {
  const first = newPresentation('Deck', '', '')
  const themed = setBackground(first, first.slides[0].id, 'default', {
    type: 'solid',
    color: '#123456',
  })
  expect(() => removeSlide(themed, first.slides[0].id)).toThrow('only slide')
  const expanded = appendSlide(themed, 'new')
  expect(expanded.slides[1].background).toBeUndefined()
  expect(removeSlide(expanded, 'new')).toEqual(themed)
  expect(() => removeSlide(expanded, 'missing')).toThrow('no longer exists')
})

it('reorders the latest slide objects and keeps slides added after the panel opened', () => {
  const first = newPresentation('Deck', '', '')
  const deck = appendSlide(appendSlide(first, 'second'), 'new')
  const result = reorderSlides(deck, ['second', first.slides[0].id])
  expect(result.slides.map((slide) => slide.id)).toEqual(['second', first.slides[0].id, 'new'])
  expect(result.slides[0]).toBe(deck.slides[1])
  expect(() => reorderSlides(deck, ['second', 'second'])).toThrow('more than once')
  expect(() => reorderSlides(deck, ['missing'])).toThrow('no longer exists')
})
