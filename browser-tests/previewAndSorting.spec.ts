import { expect, test } from '@playwright/test'
import { drag, openEditor } from './editorFixture'

test('preview flushes pending content and preserves its slide URL across reloads', async ({
  page,
}) => {
  await openEditor(page)
  await page.getByRole('group', { name: 'text element' }).dblclick()
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('Preview content')
  await page.getByRole('button', { name: 'Save element' }).click()
  const opened = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  const preview = await opened
  await expect(preview).toHaveURL(/\/preview\/.*\/slides\/1$/)
  await expect(preview.locator('.site-header')).toHaveCount(0)
  await expect(preview.locator('.element-text')).toHaveText('Preview content')
  await expect(preview.locator('.slide-element, .moveable-control')).toHaveCount(0)
  const viewport = preview.viewportSize()!
  const canvas = await preview.locator('.slide-renderer').boundingBox()
  expect(canvas!.width).toBe(viewport.width)
  expect(canvas!.height).toBe(viewport.height)
  await preview.mouse.move(0, 0)
  await expect(preview.locator('.preview-controls')).toHaveCSS('opacity', '0')
  await preview.locator('.preview-controls-area').hover()
  await expect(preview.locator('.preview-controls')).toHaveCSS('opacity', '1')
  await preview.getByRole('button', { name: 'Next slide' }).click()
  await expect(preview).toHaveURL(/\/slides\/2$/)
  await preview.reload()
  await expect(preview.getByRole('group', { name: 'Slide 2', exact: true })).toBeVisible()
  await preview.keyboard.press('ArrowLeft')
  await expect(preview.locator('.element-text')).toHaveText('Preview content')
  await preview.keyboard.press('Escape')
  await expect(preview).toHaveURL(/\/presentations\/.*\/slides\/1$/)
  await preview.close()
})

test('preview opens in the current tab when a popup cannot open', async ({ page }) => {
  await page.addInitScript(() => {
    window.open = () => null
  })
  await openEditor(page)
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page).toHaveURL(/\/preview\/.*\/slides\/1$/)
  await expect(page.getByRole('group', { name: 'Slide 1', exact: true })).toBeVisible()
})

test('slide thumbnails navigate and can be reordered without changing the active slide identity', async ({
  page,
}) => {
  const { getStore, deck } = await openEditor(page)
  const originalId = deck.slides[0].id
  await page.getByRole('button', { name: 'Slides', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Go to slide 1' }).locator('.element-text'),
  ).toHaveText('First')
  const from = await page.getByRole('button', { name: 'Reorder slide 1' }).boundingBox()
  const to = await page.getByRole('button', { name: 'Go to slide 2' }).boundingBox()
  if (!from || !to) throw new Error('Slide thumbnails not visible')
  await drag(
    page,
    { x: from.x + from.width / 2, y: from.y + from.height / 2 },
    { x: to.x + to.width / 2, y: to.y + to.height / 2 },
  )
  await expect.poll(() => getStore().presentations[0].slides[1].id).toBe(originalId)
  await expect(page).toHaveURL(/\/slides\/2$/)
  await page.getByRole('button', { name: 'Go to slide 1' }).click()
  await expect(page).toHaveURL(/\/slides\/1$/)
  await page.reload()
  await expect(page.getByRole('group', { name: 'text element' })).toHaveCount(0)
})
