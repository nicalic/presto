import { expect, type Page } from '@playwright/test'
import type { Presentation, PrestoStore } from '../src/presentations/store'
import { newElement } from '../src/presentations/elements/model'

export async function openEditor(page: Page) {
  const deck: Presentation = {
    id: crypto.randomUUID(),
    name: 'Browser editor',
    description: '',
    thumbnail: '',
    slides: [{ id: crypto.randomUUID(), elements: [] }],
  }
  deck.slides[0].elements = [
    {
      ...newElement('text'),
      type: 'text',
      text: 'First',
      fontSize: 1,
      color: '#000000',
      x: 10,
      y: 20,
      width: 20,
      height: 10,
    },
    {
      ...newElement('code'),
      type: 'code',
      code: 'print(1)',
      fontSize: 1,
      x: 60,
      y: 70,
      width: 30,
      height: 20,
    },
  ]
  deck.slides.push({ id: crypto.randomUUID(), elements: [] })
  let store: PrestoStore = { presentations: [deck] }
  let writes = 0
  let failing = false
  await page.context().route('**/store', async (route) => {
    const method = route.request().method()
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'Authorization, Content-Type',
      'access-control-allow-methods': 'GET, PUT, OPTIONS',
    }
    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers })
      return
    }
    if (method === 'PUT') {
      writes++
      if (failing) {
        await route.fulfill({ status: 500, json: { error: 'Save failed' }, headers })
        return
      }
      store = route.request().postDataJSON().store as PrestoStore
    }
    await route.fulfill({ json: method === 'GET' ? { store } : {}, headers })
  })
  await page.addInitScript(() => localStorage.setItem('presto-token', 'browser-token'))
  await page.goto(`/presentations/${deck.id}/slides/1`)
  await expect(page.getByRole('heading', { name: deck.name })).toBeVisible()

  return {
    getStore: () => store,
    getWrites: () => writes,
    failSaves: (value: boolean) => {
      failing = value
    },
    deck,
  }
}

export async function drag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 12 })
  await page.mouse.up()
}

export async function selectAll(page: Page) {
  await page.getByRole('button', { name: 'Marquee selection' }).click()
  const box = await page.getByRole('group', { name: 'Slide 1', exact: true }).boundingBox()
  if (!box) throw new Error('Canvas not visible')
  await drag(
    page,
    { x: box.x + 2, y: box.y + 2 },
    { x: box.x + box.width - 2, y: box.y + box.height - 2 },
  )
  await expect(page.getByText('2 selected')).toBeVisible()
  return box
}
