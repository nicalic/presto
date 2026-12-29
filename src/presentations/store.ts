import config from '../../backend.config.json'

export type { Slide, Presentation } from './schema'
import type { Presentation } from './schema'
import { storeSchema } from './schema'

export type PrestoStore = { presentations: Presentation[]; [key: string]: unknown }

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
  if (!response.ok) {
    if (response.status === 403 && data.error?.toLowerCase() === 'invalid token')
      window.dispatchEvent(new CustomEvent('presto-invalid-token', { detail: token }))
    throw new Error(data.error || 'Could not save your presentations.')
  }
  return data
}

/**
 * Loads and validates the complete store. Invalid content blocks editing so a later save
 * cannot silently discard it.
 */
export async function getStore(token: string): Promise<PrestoStore> {
  const data = await storeRequest(token, 'GET')
  const result = storeSchema.safeParse(data.store)
  if (!result.success)
    throw new Error(
      'Saved presentation data could not be read. Nothing has been changed. Please retry or recover the stored data.',
    )
  return result.data
}

export async function saveStore(token: string, store: PrestoStore) {
  await storeRequest(token, 'PUT', store)
}

/**
 * Reads the latest server store before applying an edit. A browser lock coordinates writes
 * across tabs when available.
 */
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
