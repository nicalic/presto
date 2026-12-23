import '@testing-library/jest-dom/vitest'
import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { EditorToolbar } from '../components/EditorToolbar'

it('shows selection and availability and dispatches enabled toolbar actions', () => {
  const onAddElement = vi.fn()
  const actions = { onToggleMarquee: vi.fn(), onDelete: vi.fn(), onUndo: vi.fn(), onRedo: vi.fn() }
  const { rerender } = render(
    <MantineProvider env="test">
      <EditorToolbar
        {...actions}
        onAddElement={onAddElement}
        selectedCount={0}
        marqueeActive={false}
        canUndo={false}
        canRedo={false}
      />
    </MantineProvider>,
  )

  expect(screen.getByRole('toolbar', { name: 'Slide editing tools' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Delete selected' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Delete selected' }))
  expect(actions.onDelete).not.toHaveBeenCalled()

  rerender(
    <MantineProvider env="test">
      <EditorToolbar
        {...actions}
        onAddElement={onAddElement}
        selectedCount={2}
        marqueeActive
        canUndo
        canRedo
      />
    </MantineProvider>,
  )

  expect(screen.getByText('2 selected')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Marquee selection' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Marquee selection' }))
  fireEvent.click(screen.getByRole('button', { name: 'Delete selected' }))
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  fireEvent.click(screen.getByRole('button', { name: 'Redo' }))

  for (const action of Object.values(actions)) expect(action).toHaveBeenCalledOnce()
})
