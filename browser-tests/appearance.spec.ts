import { expect, test } from '@playwright/test'
import { openEditor } from './editorFixture'

test('text fonts persist independently of code fonts', async ({ page }) => {
  const { getStore } = await openEditor(page)
  await page.getByRole('group', { name: 'text element' }).dblclick()
  await page.getByRole('combobox', { name: 'Font family' }).click()
  await page.getByRole('option', { name: 'Lora', exact: true }).click()
  await page.getByRole('button', { name: 'Save element' }).click()
  await expect
    .poll(() => getStore().presentations[0].slides[0].elements[0])
    .toMatchObject({ fontFamily: 'Lora' })
  await page.reload()
  await expect(page.locator('.element-text')).toHaveCSS('font-family', /Lora/)
  await expect(page.locator('.element-code')).toHaveCSS('font-family', 'monospace')
})

test('defaults affect inherited and future slides while overrides can be reset', async ({
  page,
}) => {
  const { getStore } = await openEditor(page)
  await page.getByRole('button', { name: 'Theme and background' }).click()
  await page.getByRole('combobox', { name: 'Apply to' }).click()
  await page.getByRole('option', { name: 'Presentation default' }).click()
  await page.getByRole('textbox', { name: 'Background colour' }).fill('#123456')
  await page.getByRole('heading', { name: 'Theme and background', exact: true }).click()
  await page.getByRole('button', { name: 'Apply background' }).click()
  await expect(page.getByRole('group', { name: 'Slide 1', exact: true })).toHaveCSS(
    'background-color',
    'rgb(18, 52, 86)',
  )

  await page.getByRole('button', { name: 'Theme and background' }).click()
  await page.getByRole('combobox', { name: 'Background style' }).click()
  await page.getByRole('option', { name: 'Gradient', exact: true }).click()
  await page.getByRole('button', { name: 'Apply background' }).click()
  await expect(page.getByRole('group', { name: 'Slide 1', exact: true })).toHaveCSS(
    'background-image',
    /linear-gradient/,
  )
  await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(page.getByRole('group', { name: 'Slide 2', exact: true })).toHaveCSS(
    'background-color',
    'rgb(18, 52, 86)',
  )
  await page.getByRole('button', { name: 'New slide', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Slide 3', exact: true })).toHaveCSS(
    'background-color',
    'rgb(18, 52, 86)',
  )
  await page.getByRole('button', { name: 'Previous slide' }).click()
  await page.getByRole('button', { name: 'Previous slide' }).click()
  await page.getByRole('button', { name: 'Theme and background' }).click()
  await page.getByRole('button', { name: 'Use presentation default' }).click()
  await expect(page.getByRole('group', { name: 'Slide 1', exact: true })).toHaveCSS(
    'background-color',
    'rgb(18, 52, 86)',
  )
  await expect.poll(() => getStore().presentations[0].slides.length).toBe(3)
  expect(getStore().presentations[0].defaultBackground).toEqual({
    type: 'solid',
    color: '#123456',
  })
  expect(getStore().presentations[0].slides[0].background).toBeUndefined()
  await page.reload()
  await expect(page.getByRole('group', { name: 'Slide 1', exact: true })).toHaveCSS(
    'background-color',
    'rgb(18, 52, 86)',
  )
})

test('background uploads are saved and rendered as cover images', async ({ page }) => {
  const { getStore } = await openEditor(page)
  await page.getByRole('button', { name: 'Theme and background' }).click()
  await page.getByRole('combobox', { name: 'Background style' }).click()
  await page.getByRole('option', { name: 'Image', exact: true }).click()
  await page.locator('input[type=file]').setInputFiles('browser-tests/fixtures/background.svg')
  await page.getByRole('button', { name: 'Apply background' }).click()
  await expect
    .poll(() => getStore().presentations[0].slides[0].background)
    .toMatchObject({ type: 'image', src: expect.stringContaining('data:image/svg+xml;base64,') })
  await expect(page.getByRole('group', { name: 'Slide 1', exact: true })).toHaveCSS(
    'background-size',
    'cover',
  )
})
