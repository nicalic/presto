import { useEffect } from 'react'
import { Button, Container, Group, Paper, Text, Transition } from '@mantine/core'
import { useDisclosure, useHotkeys, useReducedMotion } from '@mantine/hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { usePresentations } from '../presentations/context-value'
import { SlideRenderer } from '../slides/components/SlideRenderer'
import type { Presentation, Slide } from '../presentations/store'
import './PreviewPage.css'

/**
 * Fades in each newly selected slide, disabling the animation when reduced motion is
 * requested.
 */
function PreviewFrame({
  slide,
  presentation,
  number,
}: {
  slide: Slide
  presentation: Presentation
  number: number
}) {
  const [visible, { open }] = useDisclosure(false)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const frame = requestAnimationFrame(open)
    return () => cancelAnimationFrame(frame)
  }, [open])

  return (
    <Transition mounted={visible} transition="fade" duration={reducedMotion ? 0 : 180}>
      {(styles) => (
        <div className="preview-frame" style={styles}>
          <SlideRenderer
            slide={slide}
            defaultBackground={presentation.defaultBackground}
            slideNumber={number}
          />
        </div>
      )}
    </Transition>
  )
}

export function PreviewPage() {
  const { id, slideNumber } = useParams()
  const navigate = useNavigate()
  const { store, loadError, retryLoad } = usePresentations()
  const presentation = store?.presentations.find((item) => item.id === id)
  const index = Number(slideNumber) - 1
  const slide = presentation?.slides[index]

  function go(next: number) {
    if (presentation && next >= 0 && next < presentation.slides.length)
      navigate(`/preview/${id}/slides/${next + 1}`)
  }

  useHotkeys([
    ['ArrowLeft', () => go(index - 1)],
    ['ArrowRight', () => go(index + 1)],
    ['Escape', () => {
      if (slide) navigate(`/presentations/${id}/slides/${index + 1}`)
    }],
  ])

  if (!store)
    return (
      <Container>
        {loadError ? (
          <>
            <Text>Could not load presentation.</Text>
            <Button onClick={retryLoad}>Retry</Button>
          </>
        ) : (
          <Text role="status">Loading preview…</Text>
        )}
      </Container>
    )
  if (!presentation || !slide)
    return (
      <Container>
        <Text>Preview not found.</Text>
        <Button component={Link} to="/dashboard">
          Back to dashboard
        </Button>
      </Container>
    )

  return (
    <div className="preview-stage" aria-label={`${presentation.name} preview`}>
      <PreviewFrame key={slide.id} slide={slide} presentation={presentation} number={index + 1} />
      <div className="preview-controls-area">
        <Paper className="preview-controls" p="xs" withBorder>
          <Group gap="xs">
            <Button aria-label="Previous slide" disabled={index === 0} onClick={() => go(index - 1)}>
              ←
            </Button>
            <Text>
              {index + 1} / {presentation.slides.length}
            </Text>
            <Button
              aria-label="Next slide"
              disabled={index === presentation.slides.length - 1}
              onClick={() => go(index + 1)}
            >
              →
            </Button>
          </Group>
        </Paper>
      </div>
    </div>
  )
}
