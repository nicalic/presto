import { expect, test } from '@playwright/test'
import { openEditor } from './editorFixture'

test.use({ hasTouch: true, viewport: { width: 420, height: 1000 } })

test('Moveable handles touch dragging and discards a cancelled touch gesture', async ({ page }) => {
  const { getStore } = await openEditor(page)
  const text = page.getByRole('group', { name: 'text element' })
  await text.tap()
  const box = await text.boundingBox()
  if (!box) throw new Error('Text element not visible')
  const session = await page.context().newCDPSession(page)
  const from = { x: box.x + 5, y: box.y + 5 }
  const to = { x: from.x + 30, y: from.y + 30 }

  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [to] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => getStore().presentations[0].slides[0].elements[0].x).toBeGreaterThan(10)
  const saved = getStore().presentations[0].slides[0].elements[0]
  const moved = await text.boundingBox()
  const next = { x: moved!.x + 5, y: moved!.y + 5 }

  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [next] })
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: next.x + 20, y: next.y + 20 }],
  })
  await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await expect(page.getByText('All changes saved')).toBeVisible()
  expect(getStore().presentations[0].slides[0].elements[0]).toEqual(saved)
  await page.getByRole('button', { name: 'Undo', exact: true }).tap()
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
})
