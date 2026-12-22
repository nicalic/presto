import hljs from 'highlight.js/lib/core'
import c from 'highlight.js/lib/languages/c'
import python from 'highlight.js/lib/languages/python'
import javascript from 'highlight.js/lib/languages/javascript'
import 'highlight.js/styles/github.css'
import type { SlideElement } from './model'

hljs.registerLanguage('c', c)
hljs.registerLanguage('python', python)
hljs.registerLanguage('javascript', javascript)

export function ElementContent({ element }: { element: SlideElement }) {
  switch (element.type) {
    case 'text':
      return (
        <div
          className="element-text"
          style={{ fontSize: `${element.fontSize}em`, color: element.color }}
        >
          {element.text}
        </div>
      )

    case 'image':
      return <img className="element-image" src={element.src} alt={element.alt} draggable={false} />

    case 'video':
      return (
        <iframe
          className="element-video"
          title="YouTube video"
          src={`${element.src}?autoplay=${element.autoplay ? 1 : 0}&mute=${element.autoplay ? 1 : 0}`}
          allow="autoplay; encrypted-media; fullscreen"
          allowFullScreen
        />
      )

    case 'code': {
      const highlighted = hljs.highlightAuto(element.code, ['c', 'python', 'javascript'])
      // Only highlight.js generated, escaped markup is inserted here.
      return (
        <pre className="element-code" style={{ fontSize: `${element.fontSize}em` }}>
          <code
            className="hljs"
            aria-label={`${highlighted.language || 'Plain text'} code`}
            dangerouslySetInnerHTML={{ __html: highlighted.value }}
          />
        </pre>
      )
    }
  }
}
