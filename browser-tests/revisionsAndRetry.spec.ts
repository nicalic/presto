import { expect, test } from '@playwright/test'
import { openEditor } from './editorFixture'

test('captures revisions at minute intervals and restores all slides with a fresh undo stack', async ({
  page,
}) => {
  const now = Date.now()
  await page.clock.setFixedTime(new Date(now))
  const { getStore } = await openEditor(page)
  await page.getByRole('button', { name: 'Edit title', exact: true }).click()
  await page.getByRole('textbox', { name: 'Presentation title' }).fill('Changed title')
  await page.getByRole('button', { name: 'Save title' }).click()
  await expect.poll(() => getStore().presentations[0].revisions?.length).toBe(1)
  await page.clock.setFixedTime(new Date(now + 61000))
  await page.getByRole('button', { name: 'New slide', exact: true }).click()
  await expect.poll(() => getStore().presentations[0].revisions?.length).toBe(2)
  await expect(page).toHaveURL(/\/slides\/3$/)
  await page.getByRole('button', { name: 'Add Element' }).click()
  await page.getByRole('menuitem', { name: 'Text', exact: true }).click()
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('Temporary content')
  await page.getByRole('button', { name: 'Add element', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Revision history', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Restore revision' })).toHaveCount(2)
  await page.getByRole('button', { name: 'Restore revision' }).last().click()
  await page.getByRole('button', { name: 'Restore', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Browser editor' })).toBeVisible()
  await expect(page).toHaveURL(/\/slides\/1$/)
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  await expect.poll(() => getStore().presentations[0].slides.length).toBe(2)
  await expect.poll(() => getStore().presentations[0].name).toBe('Browser editor')
  expect(getStore().presentations[0].revisions).toHaveLength(2)
  await page.reload()
  await expect(page.getByRole('group', { name: 'text element' })).toHaveText('First')
})

test('failed autosaves retain visible changes and retry successfully before reload', async ({
  page,
}) => {
  const { getStore, failSaves } = await openEditor(page)
  failSaves(true)
  await page.getByRole('button', { name: 'Edit title', exact: true }).click()
  await page.getByRole('textbox', { name: 'Presentation title' }).fill('Recovered title')
  await page.getByRole('button', { name: 'Save title' }).click()
  await expect(page.getByRole('alert')).toContainText('Save failed')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Recovered title' })).toBeVisible()
  expect(getStore().presentations[0].name).toBe('Browser editor')
  failSaves(false)
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByText('All changes saved')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Recovered title' })).toBeVisible()
})
