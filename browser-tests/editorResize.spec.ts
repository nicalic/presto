import { expect, test } from '@playwright/test'
import { drag, openEditor } from './editorFixture'

for (const corner of ['nw', 'ne', 'sw', 'se']) {
  test(`resizes from ${corner} with Moveable and restores the original bounds with one undo`, async ({
    page,
  }) => {
    const { getStore, deck } = await openEditor(page)
    await page.getByRole('group', { name: 'text element' }).click()
    const handle = await page.locator(`.moveable-control.moveable-${corner}`).boundingBox()
    if (!handle) throw new Error('Resize handle not visible')
    const from = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }
    await drag(page, from, {
      x: from.x + (corner.endsWith('w') ? -30 : 30),
      y: from.y + (corner.startsWith('n') ? -20 : 20),
    })
    await expect
      .poll(() => getStore().presentations[0].slides[0].elements[0].width)
      .toBeGreaterThan(20)
    const resized = getStore().presentations[0].slides[0].elements[0]
    expect(resized.width / resized.height).toBeCloseTo(2, 1)
    expect(resized.x).toBeGreaterThanOrEqual(0)
    expect(resized.y).toBeGreaterThanOrEqual(0)

    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect
      .poll(() => getStore().presentations[0].slides[0].elements)
      .toEqual(deck.slides[0].elements)
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  })
}
