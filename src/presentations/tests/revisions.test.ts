import { expect, it } from 'vitest'
import { newPresentation } from '../store'
import {
  captureRevisions,
  createRevision,
  restoreRevisionContent,
  REVISION_INTERVAL,
} from '../revisions/revisions'

it('captures an initial baseline and spaces later snapshots at least one minute apart', () => {
  const deck = newPresentation('Original', '', '')
  const before = { presentations: [deck] }
  const first = captureRevisions(before, { presentations: [{ ...deck, name: 'Changed' }] }, 1000)
  expect(first.presentations[0].revisions?.[0].content.name).toBe('Original')

  const quick = captureRevisions(
    first,
    { presentations: [{ ...first.presentations[0], name: 'Again' }] },
    2000,
  )
  expect(quick.presentations[0].revisions).toHaveLength(1)

  const later = captureRevisions(
    quick,
    { presentations: [{ ...quick.presentations[0], name: 'Later' }] },
    1000 + REVISION_INTERVAL,
  )
  expect(later.presentations[0].revisions).toHaveLength(2)
  expect(later.presentations[0].revisions?.[1].content.name).toBe('Later')
  expect(captureRevisions(later, later, 200000).presentations[0].revisions).toHaveLength(2)
})

it('snapshots slide overrides and defaults without embedding earlier revisions', () => {
  const deck = newPresentation('Theme', '', '')
  deck.defaultBackground = { type: 'solid', color: '#123456' }
  deck.slides[0].background = { type: 'image', src: 'https://example.com/background.png' }
  const revision = createRevision(deck, 1000)
  deck.slides[0].elements.push({
    id: 'new',
    type: 'code',
    x: 0,
    y: 0,
    width: 20,
    height: 20,
    code: 'x',
    fontSize: 1,
  })

  expect(revision.content.slides[0].elements).toEqual([])
  expect(revision.content.defaultBackground).toEqual({ type: 'solid', color: '#123456' })
  expect(revision.content).not.toHaveProperty('revisions')
})

it('restores copied content and keeps revision history without changing the saved snapshot', () => {
  const deck = newPresentation('Original', '', '')
  const revision = createRevision(deck, 1000)
  // Saved JSON omits optional fields whose value is undefined.
  delete revision.content.defaultBackground
  const edited = {
    ...deck,
    name: 'Edited',
    defaultBackground: { type: 'solid' as const, color: '#123456' },
    slides: [{ id: 'new', elements: [] }],
    revisions: [revision],
  }
  const result = restoreRevisionContent({ presentations: [edited] }, deck.id, revision.id)
    .presentations[0]
  expect(result.name).toBe('Original')
  expect(result.defaultBackground).toBeUndefined()
  expect(result.slides).toEqual(deck.slides)
  expect(result.slides).not.toBe(revision.content.slides)
  expect(result.revisions).toEqual([revision])
  expect(() => restoreRevisionContent({ presentations: [] }, deck.id, revision.id)).toThrow(
    'presentation no longer exists',
  )
  expect(() => restoreRevisionContent({ presentations: [edited] }, deck.id, 'missing')).toThrow(
    'revision no longer exists',
  )
})
