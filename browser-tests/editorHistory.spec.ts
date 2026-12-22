import { expect, test } from '@playwright/test'
import { drag, openEditor, selectAll } from './editorFixture'

test('group deletion and movement undo across slides and redo as two atomic steps', async ({
  page,
}) => {
  const { getStore, deck } = await openEditor(page)
  await selectAll(page)
  const code = await page.getByRole('group', { name: 'code element' }).boundingBox()
  if (!code) throw new Error('Code block not visible')
  await drag(page, { x: code.x + 10, y: code.y + 10 }, { x: code.x + 30, y: code.y + 30 })
  await page.getByRole('button', { name: 'Delete selected' }).click()
  await expect(page.getByRole('group', { name: 'text element' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(page.getByRole('group', { name: 'Slide 2', exact: true })).toBeVisible()

  await page.keyboard.press('ControlOrMeta+z')
  await expect(page).toHaveURL(/\/slides\/1$/)
  await expect(page.getByText('2 selected')).toBeVisible()
  await expect(page.getByRole('group', { name: 'text element' })).toHaveClass(/selected/)
  await expect(page.getByRole('group', { name: 'code element' })).toHaveClass(/selected/)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect
    .poll(() => getStore().presentations[0].slides[0].elements)
    .toEqual(deck.slides[0].elements)
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()

  await page.keyboard.press('ControlOrMeta+Shift+z')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect.poll(() => getStore().presentations[0].slides[0].elements).toEqual([])
  await expect(page.getByRole('button', { name: 'Redo', exact: true })).toBeDisabled()
})

test('double-click editing still works and remains undoable', async ({ page }) => {
  await openEditor(page)
  await page.getByRole('group', { name: 'text element' }).dblclick()
  await expect(page.getByRole('dialog', { name: 'Edit text' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('Revised text')
  await page.getByRole('button', { name: 'Save element' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'text element' })).toHaveText('Revised text')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.getByRole('group', { name: 'text element' })).toHaveText('First')
})

for (const reverse of [false, true]) {
  test(`marquee selects a partial overlap when dragging ${reverse ? 'backwards' : 'forwards'}`, async ({
    page,
  }) => {
    await openEditor(page)
    await page.getByRole('button', { name: 'Marquee selection' }).click()
    const box = await page.getByRole('group', { name: 'Slide 1', exact: true }).boundingBox()
    if (!box) throw new Error('Slide not visible')
    const start = reverse ? { x: 40, y: 40 } : { x: 5, y: 5 }
    await drag(
      page,
      { x: box.x + (box.width * start.x) / 100, y: box.y + (box.height * start.y) / 100 },
      { x: box.x + box.width * 0.2, y: box.y + box.height * 0.25 },
    )
    await expect(page.getByText('1 selected')).toBeVisible()
    await expect(page.getByRole('group', { name: 'text element' })).toHaveClass(/selected/)
    await expect(page.getByRole('group', { name: 'code element' })).not.toHaveClass(/selected/)
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  })
}
