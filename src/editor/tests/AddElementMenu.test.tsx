import '@testing-library/jest-dom/vitest'
import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AddElementMenu } from '../components/AddElementMenu'

it.each(['click', 'hover'])(
  'opens the element dropdown on %s and selects an element',
  async (trigger) => {
    const onAdd = vi.fn()
    render(
      <MantineProvider env="test">
        <AddElementMenu onAdd={onAdd} />
      </MantineProvider>,
    )
    const button = screen.getByRole('button', { name: 'Add Element' })

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()
    if (trigger === 'click') fireEvent.click(button)
    else fireEvent.mouseEnter(button)

    for (const name of ['Text', 'Image', 'Video', 'Code']) {
      expect(await screen.findByRole('menuitem', { name })).toBeInTheDocument()
    }

    fireEvent.click(screen.getByRole('menuitem', { name: 'Image' }))

    expect(onAdd).toHaveBeenCalledExactlyOnceWith('image')
    await waitFor(() =>
      expect(screen.queryByRole('menuitem', { name: 'Image' })).not.toBeInTheDocument(),
    )
  },
)
