import { expect, test } from '@playwright/test'
import { drag, openEditor, selectAll } from './editorFixture'

test('marquee selection and group drag use package boundaries and one undo step', async ({
  page,
}) => {
  const { getStore, deck } = await openEditor(page)
  const box = await selectAll(page)
  const text = page.getByRole('group', { name: 'text element' })
  const code = page.getByRole('group', { name: 'code element' })
  await expect(page.locator('.moveable-control')).toHaveCount(0)
  const position = await code.boundingBox()
  if (!position) throw new Error('Code block not visible')

  await drag(
    page,
    { x: position.x + 15, y: position.y + 15 },
    { x: box.x + box.width + 200, y: box.y + box.height + 200 },
  )
  await expect.poll(() => getStore().presentations[0].slides[0].elements[0].x).toBeCloseTo(20, 1)
  await expect.poll(() => getStore().presentations[0].slides[0].elements[1].x).toBeCloseTo(70, 1)
  const moved = await code.boundingBox()
  expect(moved!.x + moved!.width).toBeLessThanOrEqual(box.x + box.width + 1)
  expect(moved!.y + moved!.height).toBeLessThanOrEqual(box.y + box.height + 1)

  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect
    .poll(() => getStore().presentations[0].slides[0].elements)
    .toEqual(deck.slides[0].elements)
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  await expect(text).toHaveClass(/selected/)
  await expect(code).toHaveClass(/selected/)
})

test('modifier selection and right-click deletion remain independent of layer order', async ({
  page,
}) => {
  const { getStore } = await openEditor(page)
  const text = page.getByRole('group', { name: 'text element' })
  const code = page.getByRole('group', { name: 'code element' })
  await text.click()
  await code.click({ modifiers: ['Shift'] })
  await expect(page.getByText('2 selected')).toBeVisible()
  await text.click({ modifiers: ['ControlOrMeta'] })
  await expect(page.getByText('1 selected')).toBeVisible()
  await expect(text).not.toHaveClass(/selected/)
  await expect(page.locator('.moveable-control.moveable-direction')).toHaveCount(4)
  await code.click({ button: 'right' })
  await expect(code).toHaveCount(0)
  await expect.poll(() => getStore().presentations[0].slides[0].elements.length).toBe(1)
})

test('single dragging and package resize handles preserve aspect ratio, bounds, and minimum size', async ({
  page,
}) => {
  const { getStore } = await openEditor(page)
  const text = page.getByRole('group', { name: 'text element' })
  const box = await page.getByRole('group', { name: 'Slide 1', exact: true }).boundingBox()
  const initial = await text.boundingBox()
  if (!box || !initial) throw new Error('Slide not visible')
  await drag(page, { x: initial.x + 10, y: initial.y + 10 }, { x: box.x - 100, y: box.y - 100 })
  await expect.poll(() => getStore().presentations[0].slides[0].elements[0].x).toBeCloseTo(0, 1)
  await expect.poll(() => getStore().presentations[0].slides[0].elements[0].y).toBeCloseTo(0, 1)

  const handle = page.locator('.moveable-control.moveable-se')
  const corner = await handle.boundingBox()
  if (!corner) throw new Error('Resize corner missing')
  await drag(
    page,
    { x: corner.x + corner.width / 2, y: corner.y + corner.height / 2 },
    { x: box.x + box.width + 100, y: box.y + box.height + 100 },
  )
  await expect
    .poll(() => getStore().presentations[0].slides[0].elements[0].width)
    .toBeGreaterThan(20)
  const large = getStore().presentations[0].slides[0].elements[0]
  expect(large.width / large.height).toBeCloseTo(2, 1)
  expect(large.x + large.width).toBeLessThanOrEqual(100.001)
  expect(large.y + large.height).toBeLessThanOrEqual(100.001)

  const nextCorner = await handle.boundingBox()
  await drag(
    page,
    { x: nextCorner!.x + 2, y: nextCorner!.y + 2 },
    { x: box.x - 100, y: box.y - 100 },
  )
  await expect.poll(() => getStore().presentations[0].slides[0].elements[0].height).toBeLessThan(2)
  const small = getStore().presentations[0].slides[0].elements[0]
  expect(small.width).toBeGreaterThanOrEqual(0.999)
  expect(small.height).toBeGreaterThanOrEqual(0.999)
})
