import { expect, it, vi } from 'vitest'
import { getStore } from './presentations'

it('ignores malformed saved presentations while keeping valid ones', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        store: {
          theme: 'violet',
          presentations: [
            { id: 'valid', name: 'Valid', slides: [{ id: 'one', elements: [] }] },
            { id: 'broken', name: 'Broken', slides: null },
          ],
        },
      }),
      { status: 200 },
    ),
  )
  const store = await getStore('test-token')
  expect(store.theme).toBe('violet')
  expect(store.presentations).toEqual([
    {
      id: 'valid',
      name: 'Valid',
      description: '',
      thumbnail: '',
      slides: [{ id: 'one', elements: [] }],
    },
  ])
  vi.restoreAllMocks()
})
