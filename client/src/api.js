import { getApiErrorMessage, getToken } from './auth.js'

export const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '')

export function isAbortError(error) {
  return error?.name === 'AbortError'
}

export async function apiRequest(path, options = {}) {
  const { headers: optionHeaders, ...rest } = options
  const headers = new Headers(optionHeaders || {})
  const token = getToken()

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  if (rest.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_URL}${path}`, { ...rest, headers })
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(
      getApiErrorMessage(data, `Request failed with status ${response.status}.`),
    )
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}
