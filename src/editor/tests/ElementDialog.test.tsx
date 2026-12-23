import '@testing-library/jest-dom/vitest'
import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ElementDialog } from '../elements/ElementDialog'
import { newElement, type ElementType } from '../../slides/elements/model'

it.each(['image', 'video', 'code'] as ElementType[])(
  'submits %s content from its labelled form fields',
  async (type) => {
    const onSave = vi.fn().mockResolvedValue(true),
      onClose = vi.fn()
    render(
      <MantineProvider>
        <ElementDialog
          initial={newElement(type)}
          editing={false}
          onClose={onClose}
          onSave={onSave}
          onError={vi.fn()}
        />
      </MantineProvider>,
    )
    if (type === 'image') {
      fireEvent.change(screen.getByRole('textbox', { name: 'Image URL' }), {
        target: { value: 'https://example.com/demo.png' },
      })
      fireEvent.change(screen.getByRole('textbox', { name: 'Image description' }), {
        target: { value: 'Example image' },
      })
    } else if (type === 'video') {
      fireEvent.change(screen.getByRole('textbox', { name: 'YouTube embed URL' }), {
        target: { value: 'https://www.youtube.com/embed/abc123' },
      })
      fireEvent.click(screen.getByRole('checkbox', { name: 'Auto-play video (muted)' }))
    } else {
      fireEvent.change(screen.getByRole('textbox', { name: 'Code' }), {
        target: { value: 'print("hello")' },
      })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Add element' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    const saved = onSave.mock.calls[0][0]
    if (type === 'image')
      expect(saved).toMatchObject({
        type,
        src: 'https://example.com/demo.png',
        alt: 'Example image',
      })
    if (type === 'video')
      expect(saved).toMatchObject({
        type,
        autoplay: true,
        src: 'https://www.youtube.com/embed/abc123',
      })
    if (type === 'code') expect(saved).toMatchObject({ type, code: 'print("hello")' })
    expect(onClose).toHaveBeenCalledOnce()
  },
)

it('reports invalid media without closing or saving', async () => {
  const onSave = vi.fn(),
    onClose = vi.fn(),
    onError = vi.fn()

  render(
    <MantineProvider>
      <ElementDialog
        initial={newElement('video')}
        editing={false}
        onClose={onClose}
        onSave={onSave}
        onError={onError}
      />
    </MantineProvider>,
  )

  fireEvent.change(screen.getByRole('textbox', { name: 'YouTube embed URL' }), {
    target: { value: 'https://example.com/not-youtube' },
  })

  fireEvent.click(screen.getByRole('button', { name: 'Add element' }))

  await waitFor(() =>
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('YouTube embed')),
  )

  expect(onSave).not.toHaveBeenCalled()
  expect(onClose).not.toHaveBeenCalled()
})
