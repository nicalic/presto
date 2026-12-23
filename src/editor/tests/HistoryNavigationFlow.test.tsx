import '@testing-library/jest-dom/vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { newPresentation } from '../../presentations/store'
import { newElement } from '../../slides/elements/model'
import { renderEditor } from './helpers/renderEditor'

afterEach(() => vi.restoreAllMocks())

it('keeps histories isolated when visiting another presentation and returning through the dashboard', async () => {
  const first = newPresentation('First deck', '', '')
  const second = newPresentation('Second deck', '', '')
  first.slides[0].elements = [
    { ...newElement('code'), type: 'code', code: 'print(1)', fontSize: 1 },
  ]
  await renderEditor(first, [second])

  fireEvent.contextMenu(screen.getByRole('group', { name: 'code element' }))
  await screen.findByText('All changes saved')
  fireEvent.click(screen.getByRole('link', { name: 'Back' }))
  fireEvent.click(await screen.findByRole('link', { name: /Second deck.*1 slide/ }))

  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
  expect(screen.queryByRole('group', { name: 'code element' })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Back' }))
  fireEvent.click(await screen.findByRole('link', { name: /First deck.*1 slide/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

  expect(screen.getByRole('group', { name: 'code element' })).toHaveClass('selected')
  await screen.findByText('All changes saved')
})

it('leaves text editing shortcuts to the form and restores content across slide navigation', async () => {
  const deck = newPresentation('Keyboard demo', '', '')
  deck.slides[0].elements = [
    { ...newElement('text'), type: 'text', text: 'Before', fontSize: 1, color: '#000000' },
  ]
  deck.slides.push({ id: crypto.randomUUID(), elements: [] })
  await renderEditor(deck)

  fireEvent.click(screen.getByRole('button', { name: 'Add Element' }))
  const menuItem = await screen.findByRole('menuitem', { name: 'Text' })
  fireEvent.keyDown(menuItem, { key: 'ArrowRight' })
  expect(screen.getByRole('group', { name: 'Slide 1' })).toBeInTheDocument()
  fireEvent.keyDown(menuItem, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())

  fireEvent.keyDown(screen.getByRole('group', { name: 'text element' }), { key: 'Enter' })
  fireEvent.change(await screen.findByRole('textbox', { name: 'Text' }), {
    target: { value: 'After' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save element' }))
  await screen.findByText('All changes saved')

  fireEvent.keyDown(screen.getByRole('group', { name: 'text element' }), { key: 'Enter' })
  const input = await screen.findByRole('textbox', { name: 'Text' })
  fireEvent.keyDown(input, { key: 'z', ctrlKey: true })

  expect(input).toHaveValue('After')
  expect(screen.getByRole('group', { name: 'text element' })).toHaveTextContent('After')
  fireEvent.keyDown(input, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
  fireEvent.keyDown(window, { key: 'z', metaKey: true })

  expect(screen.getByRole('group', { name: 'Slide 1' })).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'text element' })).toHaveTextContent('Before')
  expect(screen.getByRole('group', { name: 'text element' })).toHaveClass('selected')
  fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true })

  expect(screen.getByRole('group', { name: 'text element' })).toHaveTextContent('After')
  await screen.findByText('All changes saved')
})
