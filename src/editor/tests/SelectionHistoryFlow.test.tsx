import '@testing-library/jest-dom/vitest'
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { newPresentation } from '../../presentations/store'
import { newElement } from '../../slides/elements/model'
import { renderEditor } from './helpers/renderEditor'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('keeps right-click deletion atomic and clears redo after adding new content', async () => {
  const deck = newPresentation('Branching demo', '', '')
  deck.slides[0].elements = [
    { ...newElement('text'), type: 'text', text: 'Keep me', fontSize: 1, color: '#000000' },
  ]
  await renderEditor(deck)

  fireEvent.contextMenu(screen.getByRole('group', { name: 'text element' }))
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(screen.getByText('Keep me')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Redo' })).toBeEnabled()

  fireEvent.click(screen.getByRole('button', { name: 'Add Element' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Code' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Code' }), {
    target: { value: 'print(2)' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Add element' }))
  await screen.findByRole('group', { name: 'code element' })

  expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(screen.queryByRole('group', { name: 'code element' })).not.toBeInTheDocument()
  expect(screen.getByText('Keep me')).toBeInTheDocument()
  await screen.findByText('All changes saved')
})
