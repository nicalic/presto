import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { SlideRenderer } from '../components/SlideRenderer'
import { newElement } from '../elements/model'

it('uses defaults, then slide overrides, without editor handles or borders', () => {
  const slide = {
    id: 'slide',
    elements: [
      {
        ...newElement('text'),
        type: 'text' as const,
        text: 'Rendered text',
        fontSize: 1,
        color: '#000000',
        fontFamily: 'Lora' as const,
      },
    ],
  }
  const { rerender } = render(
    <SlideRenderer
      slide={slide}
      defaultBackground={{ type: 'solid', color: '#123456' }}
      slideNumber={2}
    />,
  )
  expect(screen.getByRole('group', { name: 'Slide 2' })).toHaveStyle({ background: '#123456' })
  expect(screen.getByText('Rendered text')).toHaveStyle({
    fontFamily: '"Lora Variable", sans-serif',
  })
  expect(document.querySelector('.slide-element, .moveable-control')).toBeNull()

  rerender(
    <SlideRenderer
      slide={{ ...slide, background: { type: 'solid', color: '#abcdef' } }}
      defaultBackground={{ type: 'solid', color: '#123456' }}
      slideNumber={2}
    />,
  )
  expect(screen.getByRole('group', { name: 'Slide 2' })).toHaveStyle({ background: '#abcdef' })
})

it('renders thumbnail content without creating embedded video players', () => {
  render(
    <SlideRenderer
      slide={{
        id: 'slide',
        elements: [
          {
            ...newElement('video'),
            type: 'video',
            src: 'https://www.youtube.com/embed/example',
            autoplay: true,
          },
        ],
      }}
      slideNumber={1}
      thumbnail
    />,
  )
  expect(screen.getByText('Video')).toBeInTheDocument()
  expect(document.querySelector('iframe')).toBeNull()
})
