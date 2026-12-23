import { expect, it } from 'vitest'
import {
  applyPresentationChanges,
  collectPresentationChanges,
  type PresentationChanges,
} from '../presentationChanges'
import { newPresentation } from '../store'
import { newElement } from '../../slides/elements/model'

it('merges edited content while preserving another element and remote metadata', () => {
  const deck = newPresentation('Demo', '', '')
  const element = newElement('text'),
    remoteElement = newElement('image')
  const originalSlide = { ...deck.slides[0], elements: [element] }
  const original = { presentations: [{ ...deck, slides: [originalSlide] }] }
  const local = {
    presentations: [{ ...deck, slides: [{ ...originalSlide, elements: [{ ...element, x: 10 }] }] }],
  }
  const remote = {
    theme: 'violet',
    presentations: [
      {
        ...deck,
        name: 'Remote name',
        slides: [{ ...originalSlide, elements: [element, remoteElement] }],
      },
    ],
  }
  const changes: PresentationChanges = new Map()
  collectPresentationChanges(original, local, changes)
  const merged = applyPresentationChanges(remote, changes)

  expect(merged.theme).toBe('violet')
  expect(merged.presentations[0].name).toBe('Remote name')
  expect(merged.presentations[0].slides[0].elements).toEqual([{ ...element, x: 10 }, remoteElement])
})

it('reports edits to remotely deleted content instead of resurrecting or silently ignoring it', () => {
  const deck = newPresentation('Demo', '', ''),
    element = newElement('text')
  const slide = { ...deck.slides[0], elements: [element] }
  const original = { presentations: [{ ...deck, slides: [slide] }] }
  const local = {
    presentations: [{ ...deck, slides: [{ ...slide, elements: [{ ...element, x: 5 }] }] }],
  }
  const changes: PresentationChanges = new Map()
  collectPresentationChanges(original, local, changes)

  expect(() =>
    applyPresentationChanges(
      { presentations: [{ ...deck, slides: [{ ...slide, elements: [] }] }] },
      changes,
    ),
  ).toThrow('no longer exists')

  expect(() => applyPresentationChanges({ presentations: [] }, changes)).toThrow('no longer exists')
})
