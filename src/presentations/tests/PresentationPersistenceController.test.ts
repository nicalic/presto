import { expect, it, vi } from 'vitest'
import { createPresentationPersistence } from '../persistence/PresentationPersistence'
import { applyPresentationChanges } from '../presentationChanges'
import { newPresentation } from '../store'

const initial = () => ({ presentations: [newPresentation('Initial', '', '')] })
const rename = (name: string) => (store: ReturnType<typeof initial>) => ({
  ...store,
  presentations: store.presentations.map((deck) => ({ ...deck, name })),
})

it('separates the last saved snapshot from visible unsaved edits and retains failures for retry', async () => {
  const original = initial()
  let fail = true
  const save = vi.fn(async (changes) => {
    if (fail) throw new Error('Offline')
    return applyPresentationChanges(original, changes)
  })
  const controller = createPresentationPersistence(original, save)
  const changed = controller.applyChange(rename('Edited'))
  expect(controller.getSnapshot()).toMatchObject({
    savedStore: original,
    store: changed,
    saveStatus: 'saving',
  })
  await expect(controller.flush()).rejects.toThrow('Offline')
  expect(controller.getSnapshot()).toMatchObject({
    savedStore: original,
    store: changed,
    saveStatus: 'error',
    saveError: 'Offline',
  })
  fail = false
  await controller.flush()
  expect(controller.getSnapshot().savedStore!.presentations[0].name).toBe('Edited')
  expect(controller.getSnapshot().saveStatus).toBe('saved')
})

it('flushes edits made during an active request without losing the newer draft', async () => {
  let remote = initial()
  let complete!: () => void
  const save = vi.fn(async (changes) => {
    if (save.mock.calls.length === 1)
      await new Promise<void>((resolve) => {
        complete = resolve
      })
    remote = applyPresentationChanges(remote, changes)
    return remote
  })
  const controller = createPresentationPersistence(remote, save)
  controller.applyChange(rename('First'))
  const first = controller.savePending()
  controller.applyChange(rename('Second'))
  const all = controller.flush()
  complete()
  await first
  expect(controller.getSnapshot().store!.presentations[0].name).toBe('Second')
  await all
  expect(remote.presentations[0].name).toBe('Second')
  expect(save).toHaveBeenCalledTimes(2)
  expect(controller.getSnapshot().saveStatus).toBe('saved')
})

it('does not replace an edited draft when the initial query is delivered again', () => {
  const controller = createPresentationPersistence(null, vi.fn())
  expect(() => controller.applyChange(rename('Too early'))).toThrow('not loaded')
  const original = initial()
  controller.initialize(original)
  controller.applyChange(rename('Edited'))
  controller.initialize(original)
  expect(controller.getSnapshot().store!.presentations[0].name).toBe('Edited')
})

it('includes edits made during the first request when explicitly flushing all changes', async () => {
  let remote = initial()
  let complete!: () => void
  const save = vi.fn(async (changes) => {
    if (save.mock.calls.length === 1)
      await new Promise<void>((resolve) => {
        complete = resolve
      })
    remote = applyPresentationChanges(remote, changes)
    return remote
  })
  const controller = createPresentationPersistence(remote, save)
  controller.applyChange(rename('First'))
  const flushed = controller.flush()
  controller.applyChange(rename('Latest'))
  complete()
  await flushed
  expect(remote.presentations[0].name).toBe('Latest')
  expect(save).toHaveBeenCalledTimes(2)
  expect(controller.getSnapshot().saveStatus).toBe('saved')
})
