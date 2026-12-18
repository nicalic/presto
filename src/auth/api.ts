import config from '../../backend.config.json'

const backendUrl =
  import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, '') || `http://localhost:${config.BACKEND_PORT}`
const baseUrl = `${backendUrl}/admin/auth`

async function request(path: string, body?: object, token?: string): Promise<{ token: string }> {
  let response: Response
  try {
    response = await fetch(`${baseUrl}/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error('Cannot connect to the server. Please try again later.')
  }
  const data = (await response.json().catch(() => ({}))) as { token?: string; error?: string }
  if (!response.ok) throw new Error(data.error || 'The request failed. Please try again.')
  if (path !== 'logout' && !data.token) throw new Error('The server did not return a login token.')
  return { token: data.token || '' }
}

export const login = (email: string, password: string) => request('login', { email, password })
export const register = (email: string, password: string, name: string) =>
  request('register', { email, password, name })
export const logout = (token: string) => request('logout', undefined, token)
