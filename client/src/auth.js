import { useEffect, useState } from 'react'

export const TOKEN_KEY = 'token'
export const ACCESS_TOKEN_KEY = 'accessToken'
export const USER_KEY = 'libraryUser'
export const LEGACY_USER_KEY = 'user'
export const AUTH_CHANGE_EVENT = 'library:auth-change'

function getStorage() {
  if (typeof window === 'undefined') return null

  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function getToken() {
  const storage = getStorage()
  if (!storage) return null

  try {
    return (
      storage.getItem(TOKEN_KEY) ||
      storage.getItem(ACCESS_TOKEN_KEY) ||
      null
    )
  } catch {
    return null
  }
}

export function getStoredUser() {
  const storage = getStorage()
  if (!storage) return null

  try {
    const raw =
      storage.getItem(USER_KEY) || storage.getItem(LEGACY_USER_KEY) || null
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function getUserFromToken(token) {
  if (!token || typeof token !== 'string') return null

  try {
    const payload = token.split('.')[1]
    if (!payload || typeof atob !== 'function') return null

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const decoded = JSON.parse(atob(padded))

    if (decoded.sub == null) return null

    return {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    }
  } catch {
    return null
  }
}

export function notifyAuthChange() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export function clearSession() {
  const storage = getStorage()

  if (storage) {
    try {
      storage.removeItem(TOKEN_KEY)
      storage.removeItem(ACCESS_TOKEN_KEY)
      storage.removeItem(USER_KEY)
      storage.removeItem(LEGACY_USER_KEY)
    } catch {
      // Storage can be unavailable in private browsing modes.
    }
  }

  notifyAuthChange()
}

export function useAuthSession() {
  const [session, setSession] = useState(() => ({
    token: getToken(),
    user: getStoredUser(),
  }))

  useEffect(() => {
    function syncSession() {
      setSession({ token: getToken(), user: getStoredUser() })
    }

    window.addEventListener(AUTH_CHANGE_EVENT, syncSession)
    window.addEventListener('storage', syncSession)

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncSession)
      window.removeEventListener('storage', syncSession)
    }
  }, [])

  return session
}

export function getApiErrorMessage(payload, fallback = 'Something went wrong.') {
  const message = payload?.message

  if (Array.isArray(message)) {
    return message.join(' ')
  }

  if (typeof message === 'string' && message.trim()) {
    return message
  }

  return fallback
}
