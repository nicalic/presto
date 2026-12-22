import { Button, Group, Text } from '@mantine/core'

import type { ReactNode } from 'react'

type Props = {
  canvas?: ReactNode
  slideNumber: number
  slideCount: number
  onPrevious: () => void
  onNext: () => void
}

export function SlideCanvas({ slideNumber, slideCount, onPrevious, onNext, canvas }: Props) {
  return (
    <>
      <div className="slide-stage">
        {canvas || (
          <div className="slide-canvas" role="group" aria-label={`Slide ${slideNumber}`}>
            <span className="slide-number">{slideNumber}</span>
          </div>
        )}
      </div>
      {slideCount > 1 && (
        <Group justify="center" mt="lg">
          <Button aria-label="Previous slide" onClick={onPrevious} disabled={slideNumber === 1}>
            ←
          </Button>
          <Text>
            {slideNumber} / {slideCount}
          </Text>
          <Button aria-label="Next slide" onClick={onNext} disabled={slideNumber === slideCount}>
            →
          </Button>
        </Group>
      )}
    </>
  )
}
