import { act, renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useElementTransform } from '../editor/useElementTransform'
import { newElement } from '../../slides/elements/model'

function setup() {
  const canvas = document.createElement('div')
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    width: 1000,
    height: 500,
    right: 1000,
    bottom: 500,
    toJSON() {},
  })
  const elements = [
    { ...newElement('text'), x: 10, y: 20 },
    { ...newElement('code'), x: 50, y: 60 },
  ]
  const targets = elements.map((element) => {
    const target = document.createElement('div')
    target.dataset.elementId = element.id
    return target
  })
  const onTransform = vi.fn()
  const hook = renderHook(() => useElementTransform(canvas, elements, onTransform))

  return { ...hook, targets, elements, onTransform }
}

it('previews package drag results and commits a group once in percentage coordinates', () => {
  const { result, targets, elements, onTransform } = setup()
  act(() => {
    result.current.begin(targets)
    for (const target of targets)
      result.current.preview({ target, beforeDist: [100, 50], transform: 'translate(100px, 50px)' })
  })

  expect(targets[0].style.transform).toBe('translate(100px, 50px)')
  expect(onTransform).not.toHaveBeenCalled()
  act(() => result.current.finish({ isDrag: true }))

  expect(onTransform).toHaveBeenCalledExactlyOnceWith({
    [elements[0].id]: { x: 20, y: 30, width: 40, height: 30 },
    [elements[1].id]: { x: 60, y: 70, width: 40, height: 30 },
  })
  expect(targets[0].style.transform).toBe('')
  act(() => result.current.finish({ isDrag: true }))
  expect(onTransform).toHaveBeenCalledOnce()
})

it('converts resize output without implementing resize geometry', () => {
  const { result, targets, elements, onTransform } = setup()
  act(() => {
    result.current.begin([targets[0]])
    result.current.preview({
      target: targets[0],
      width: 500,
      height: 200,
      drag: { target: targets[0], beforeDist: [-10, -5], transform: 'translate(-10px, -5px)' },
    })
    result.current.finish({ isDrag: true })
  })

  expect(onTransform).toHaveBeenCalledExactlyOnceWith({
    [elements[0].id]: { x: 9, y: 19, width: 50, height: 40 },
  })
})

it('discards cancelled gestures and no-op clicks', () => {
  const { result, targets, onTransform } = setup()
  act(() => {
    result.current.begin(targets)
    result.current.preview({
      target: targets[0],
      beforeDist: [100, 50],
      transform: 'translate(100px, 50px)',
    })
    result.current.finish({ isDrag: true, inputEvent: new Event('touchcancel') })
    result.current.begin(targets)
    result.current.finish({ isDrag: false })
  })

  expect(onTransform).not.toHaveBeenCalled()
  expect(targets[0].style.transform).toBe('')
})
