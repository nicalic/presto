import { isSlideElement, type SlideElement } from './elements/model'
import config from '../../backend.config.json'

export type Slide = { id: string; elements: SlideElement[]; background?: unknown }
export type Presentation = {
  id: string
  name: string
  description: string
  thumbnail: string
  slides: Slide[]
}
export type PrestoStore = { presentations: Presentation[]; [key: string]: unknown }

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function parseSlide(value: unknown): Slide | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !Array.isArray(value.elements))
    return null
  return { ...value, id: value.id, elements: value.elements.filter(isSlideElement) }
}

function parsePresentation(value: unknown): Presentation | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !Array.isArray(value.slides)
  )
    return null
  const slides = value.slides.map(parseSlide)
  if (!slides.length || slides.some((slide) => !slide)) return null
  return {
    ...value,
    id: value.id,
    name: value.name,
    description: typeof value.description === 'string' ? value.description : '',
    thumbnail: typeof value.thumbnail === 'string' ? value.thumbnail : '',
    slides: slides as Slide[],
  }
}

const backendUrl =
  import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, '') || `http://localhost:${config.BACKEND_PORT}`

async function storeRequest(token: string, method: 'GET' | 'PUT', store?: PrestoStore) {
  let response: Response
  try {
    response = await fetch(`${backendUrl}/store`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(store ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(store ? { body: JSON.stringify({ store }) } : {}),
    })
  } catch {
    throw new Error('Cannot connect to the server. Please try again later.')
  }
  const data = (await response.json().catch(() => ({}))) as { store?: unknown; error?: string }
  if (!response.ok) throw new Error(data.error || 'Could not save your presentations.')
  return data
}

export async function getStore(token: string): Promise<PrestoStore> {
  const data = await storeRequest(token, 'GET')
  const store = isRecord(data.store) ? data.store : {}
  return {
    ...store,
    presentations: Array.isArray(store.presentations)
      ? store.presentations
          .map(parsePresentation)
          .filter((item): item is Presentation => item !== null)
      : [],
  }
}

export async function saveStore(token: string, store: PrestoStore) {
  await storeRequest(token, 'PUT', store)
}

export async function updateStore(
  token: string,
  change: (_current: PrestoStore) => PrestoStore,
): Promise<PrestoStore> {
  const write = async () => {
    const updated = change(await getStore(token))
    await saveStore(token, updated)
    return updated
  }

  // Keep read/modify/write operations from this origin in order across tabs.
  return navigator.locks ? navigator.locks.request('presto-store', write) : write()
}

export function newPresentation(
  name: string,
  description: string,
  thumbnail: string,
): Presentation {
  return {
    id: crypto.randomUUID(),
    name,
    description,
    thumbnail,
    slides: [{ id: crypto.randomUUID(), elements: [] }],
  }
}
