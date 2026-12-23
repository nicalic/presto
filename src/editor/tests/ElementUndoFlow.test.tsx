import '@testing-library/jest-dom/vitest'
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { newPresentation } from '../../presentations/store'
import type { ElementType } from '../../slides/elements/model'
import { renderEditor } from './helpers/renderEditor'

const cases: Record<ElementType, { label: string; before: string; after: string }> = {
  text: { label: 'Text', before: 'Before', after: 'After' },
  image: { label: 'Image description', before: 'Example image', after: 'Revised image' },
  video: {
    label: 'YouTube embed URL',
    before: 'https://www.youtube.com/embed/one',
    after: 'https://www.youtube.com/embed/two',
  },
  code: { label: 'Code', before: 'print(1)', after: 'print(2)' },
}

afterEach(() => vi.restoreAllMocks())

it.each(['text', 'image', 'video', 'code'] as ElementType[])(
  'undoes and redoes adding and editing a %s element',
  async (type) => {
    const deck = newPresentation(`${type} history`, '', '')
    const { getStore } = await renderEditor(deck)
    const values = cases[type]

    fireEvent.click(screen.getByRole('button', { name: 'Add Element' }))
    fireEvent.click(
      await screen.findByRole('menuitem', { name: type[0].toUpperCase() + type.slice(1) }),
    )
    fireEvent.change(await screen.findByRole('textbox', { name: values.label }), {
      target: { value: values.before },
    })
    if (type === 'image')
      fireEvent.change(screen.getByRole('textbox', { name: 'Image URL' }), {
        target: { value: 'https://example.com/image.png' },
      })
    fireEvent.click(screen.getByRole('button', { name: 'Add element' }))
    await screen.findByRole('group', { name: `${type} element` })
    await screen.findByText('All changes saved')
    const added = getStore().presentations[0].slides[0].elements[0]

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.queryByRole('group', { name: `${type} element` })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect(screen.getByRole('group', { name: `${type} element` })).toHaveClass('selected')
    fireEvent.keyDown(screen.getByRole('group', { name: `${type} element` }), { key: 'Enter' })
    fireEvent.change(await screen.findByRole('textbox', { name: values.label }), {
      target: { value: values.after },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save element' }))
    await screen.findByText('All changes saved')
    const edited = getStore().presentations[0].slides[0].elements[0]
    expect(edited).not.toEqual(added)

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await screen.findByText('All changes saved')
    expect(getStore().presentations[0].slides[0].elements).toEqual([added])
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await screen.findByText('All changes saved')
    expect(getStore().presentations[0].slides[0].elements).toEqual([edited])
  },
)
