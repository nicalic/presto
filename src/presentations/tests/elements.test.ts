import { describe, expect, it } from 'vitest'
import { isSlideElement, newElement, youtubeUrl } from '../elements/model'

describe('element data', () => {
  it('starts new elements at the top left with unique identities', () => {
    const element = newElement('text')
    expect(element).toMatchObject({ x: 0, y: 0, type: 'text' })
    expect(element.id).not.toBe(newElement('text').id)
    expect(isSlideElement(element)).toBe(true)
  })

  it('rejects invalid persisted geometry and content', () => {
    const element = newElement('text')
    for (const patch of [
      { x: -1 },
      { width: 0 },
      { y: NaN },
      { width: 101 },
      { color: 'red' },
      { fontSize: Infinity },
    ]) {
      expect(isSlideElement({ ...element, ...patch })).toBe(false)
    }
  })

  it('accepts YouTube embeds and rejects unrelated URLs', () => {
    expect(youtubeUrl('https://www.youtube.com/embed/abc123?si=xyz')).toBe(
      'https://www.youtube.com/embed/abc123',
    )
    expect(youtubeUrl('https://evil.test/embed/abc123')).toBeNull()
    expect(youtubeUrl('javascript:alert(1)')).toBeNull()
  })
})
