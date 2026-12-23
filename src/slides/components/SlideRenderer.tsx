import type { Presentation, Slide } from '../../presentations/store'
import { backgroundStyle } from '../background'
import { ElementContent } from '../elements/ElementContent'
import './SlideRenderer.css'

type Props = {
  slide: Slide
  defaultBackground?: Presentation['defaultBackground']
  slideNumber: number
  thumbnail?: boolean
}

/**
 * Renders content for previews and thumbnails, using the presentation background when the
 * slide has no override.
 */
export function SlideRenderer({ slide, defaultBackground, slideNumber, thumbnail = false }: Props) {
  return (
    <div
      className={`slide-renderer${thumbnail ? ' slide-thumbnail' : ''}`}
      role="group"
      aria-label={`Slide ${slideNumber}`}
      style={backgroundStyle(slide.background || defaultBackground)}
    >
      {slide.elements.map((element) => (
        <div
          key={element.id}
          className="rendered-element"
          style={{
            left: `${element.x}%`,
            top: `${element.y}%`,
            width: `${element.width}%`,
            height: `${element.height}%`,
          }}
        >
          <ElementContent element={element} thumbnail={thumbnail} />
        </div>
      ))}
      <span className="slide-number">{slideNumber}</span>
    </div>
  )
}
