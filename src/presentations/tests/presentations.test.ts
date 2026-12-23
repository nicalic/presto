import { afterEach, expect, it, vi } from 'vitest'
import { getStore, updateStore } from '../store'
import { newElement } from '../../slides/elements/model'

afterEach(() => vi.restoreAllMocks())

function respond(store: unknown) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify({ store }), { status: 200 }))
}

it('loads older presentations with missing optional fields and preserves unrelated data', async () => {
  respond({
    theme: 'violet',
    presentations: [{ id: 'valid', name: 'Valid', slides: [{ id: 'one', elements: [] }] }],
  })
  expect(await getStore('test-token')).toEqual({
    theme: 'violet',
    presentations: [
      {
        id: 'valid',
        name: 'Valid',
        description: '',
        thumbnail: '',
        slides: [{ id: 'one', elements: [] }],
      },
    ],
  })
})

it('accepts an empty initial store', async () => {
  respond({})
  expect(await getStore('test-token')).toEqual({ presentations: [] })
})

it.each([
  { presentations: [{ id: 'broken', name: 'Broken', slides: null }] },
  {
    presentations: [
      {
        id: 'deck',
        name: 'Demo',
        slides: [{ id: 'slide', elements: [{ ...newElement('text'), width: -1 }] }],
      },
    ],
  },
  {
    presentations: [
      {
        id: 'deck',
        name: 'Demo',
        slides: [{ id: 'slide', elements: [] }],
        defaultBackground: { type: 'solid', color: 'invalid' },
      },
    ],
  },
  {
    presentations: [
      {
        id: 'deck',
        name: 'Demo',
        slides: [{ id: 'slide', elements: [] }],
        revisions: [{ id: 'broken' }],
      },
    ],
  },
])('blocks saving when stored content is invalid: %j', async (store) => {
  const fetch = respond(store)
  const change = vi.fn((current) => current)
  await expect(updateStore('test-token', change)).rejects.toThrow(
    'Saved presentation data could not be read',
  )
  expect(change).not.toHaveBeenCalled()
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'GET' })
})
