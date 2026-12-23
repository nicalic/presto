import { expect, it } from 'vitest'
import { newElement } from '../../slides/elements/model'
import {
  availableHistory,
  EMPTY_HISTORY,
  HISTORY_LIMIT,
  recordElementChange,
  stepHistory,
} from '../history/elementHistory'

it('records an atomic group operation and restores its original order and content', () => {
  const first = newElement('text'),
    second = newElement('image')
  const history = recordElementChange(EMPTY_HISTORY, 'slide-one', [first, second], [])
  const undo = stepHistory(history, 'undo')!

  expect(history.past).toHaveLength(1)
  expect(undo.elements).toEqual([first, second])
  expect(undo.entry).toMatchObject({ slideId: 'slide-one', elementIds: [first.id, second.id] })
  expect(stepHistory(undo.history, 'redo')!.elements).toEqual([])
})

it('keeps at least 20 actions, removes the oldest at its limit, and handles empty stacks', () => {
  let history = EMPTY_HISTORY
  const element = newElement('text')

  for (let index = 0; index < HISTORY_LIMIT + 5; index++) {
    history = recordElementChange(
      history,
      'slide',
      [{ ...element, x: index }],
      [{ ...element, x: index + 1 }],
    )
  }

  expect(HISTORY_LIMIT).toBeGreaterThanOrEqual(20)
  expect(history.past).toHaveLength(HISTORY_LIMIT)
  expect(history.past[0].before[0].x).toBe(5)
  expect(stepHistory(EMPTY_HISTORY, 'undo')).toBeNull()
  expect(stepHistory(EMPTY_HISTORY, 'redo')).toBeNull()
})

it('preserves redo on a no-op and clears redo after a new content change', () => {
  const element = newElement('text')
  const history = stepHistory(
    recordElementChange(EMPTY_HISTORY, 'slide', [], [element]),
    'undo',
  )!.history

  expect(recordElementChange(history, 'slide', [], [])).toBe(history)
  expect(recordElementChange(history, 'slide', [], [newElement('code')]).future).toEqual([])
})

it('omits entries for deleted slides while retaining valid slide IDs for later reordering', () => {
  const element = newElement('text')
  const first = recordElementChange(EMPTY_HISTORY, 'one', [], [element])
  const second = recordElementChange(first, 'two', [], [newElement('code')])

  expect(availableHistory(second, ['one']).past).toEqual(first.past)
})
