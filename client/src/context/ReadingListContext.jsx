/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react'
import { AUTH_CHANGE_EVENT, getStoredUser } from '../auth.js'

export const GUEST_READING_LIST_KEY = 'readingList'
export const USER_READING_LIST_PREFIX = 'readingList:'

export const initialState = []

function normalizeBookId(value) {
  if (value == null) return null

  if (typeof value === 'object') {
    return value.id ?? value.bookId ?? value.book?.id ?? null
  }

  return value
}

function mergeBookLists(...lists) {
  const merged = []
  const seenIds = new Set()

  lists.forEach((list) => {
    list.forEach((book) => {
      const id = normalizeBookId(book)

      if (id != null) {
        const key = String(id)
        if (seenIds.has(key)) return
        seenIds.add(key)
      }

      merged.push(book)
    })
  })

  return merged
}

function readStoredList(key) {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
    if (Array.isArray(parsed?.items)) return parsed.items
    if (Array.isArray(parsed?.books)) return parsed.books

    return []
  } catch {
    return []
  }
}

function writeStoredList(key, books) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(key, JSON.stringify(books))
  } catch {
    // Ignore storage quota and privacy-mode errors.
  }
}

function removeStoredList(key) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignore storage errors.
  }
}

function storageKeyForUser(user) {
  return user?.id != null
    ? `${USER_READING_LIST_PREFIX}${user.id}`
    : GUEST_READING_LIST_KEY
}

export function readingListReducer(state = initialState, action = {}) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload ?? action.book
      if (!book || typeof book !== 'object') return state

      const id = normalizeBookId(book)
      const alreadyAdded =
        id != null &&
        state.some((item) => String(normalizeBookId(item)) === String(id))

      if (alreadyAdded) return state

      return [...state, book]
    }

    case 'REMOVE_BOOK': {
      const id = normalizeBookId(action.payload ?? action.id)
      if (id == null) return state

      return state.filter(
        (book) => String(normalizeBookId(book)) !== String(id),
      )
    }

    case 'CLEAR_LIST':
      return []

    case 'LOAD_LIST':
      return Array.isArray(action.payload) ? action.payload : []

    default:
      return state
  }
}

function noop() {}

const defaultContextValue = {
  books: [],
  items: [],
  readingList: [],
  count: 0,
  user: null,
  addBook: noop,
  removeBook: noop,
  clearList: noop,
  clearReadingList: noop,
  mergeGuestList: noop,
  mergeGuestReadingList: noop,
  isInReadingList: () => false,
}

export const ReadingListContext = createContext(defaultContextValue)

export function ReadingListProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser())
  const [storageKey, setStorageKey] = useState(() =>
    storageKeyForUser(getStoredUser()),
  )
  const [books, dispatch] = useReducer(readingListReducer, undefined, () => {
    const currentUser = getStoredUser()
    const accountBooks = readStoredList(storageKeyForUser(currentUser))

    if (currentUser?.id == null) return accountBooks

    const guestBooks = readStoredList(GUEST_READING_LIST_KEY)
    return guestBooks.length > 0
      ? mergeBookLists(accountBooks, guestBooks)
      : accountBooks
  })

  useEffect(() => {
    writeStoredList(storageKey, books)
  }, [books, storageKey])

  useEffect(() => {
    // A merge performed while initialising state still needs to retire the
    // guest copy; the provider already owns the merged account list.
    if (getStoredUser()?.id != null) {
      removeStoredList(GUEST_READING_LIST_KEY)
    }
  }, [])

  const syncFromStorage = useCallback(() => {
    const nextUser = getStoredUser()
    const nextKey = storageKeyForUser(nextUser)
    let nextBooks = readStoredList(nextKey)

    // If a guest list survived a login in another tab (or a page reload),
    // fold it into the account list before switching scope.
    if (nextUser?.id != null) {
      const guestBooks = readStoredList(GUEST_READING_LIST_KEY)

      if (guestBooks.length > 0) {
        nextBooks = mergeBookLists(nextBooks, guestBooks)
        writeStoredList(nextKey, nextBooks)
        removeStoredList(GUEST_READING_LIST_KEY)
      }
    }

    setUser(nextUser)
    setStorageKey(nextKey)
    dispatch({ type: 'LOAD_LIST', payload: nextBooks })
  }, [])

  useEffect(() => {
    window.addEventListener(AUTH_CHANGE_EVENT, syncFromStorage)
    window.addEventListener('storage', syncFromStorage)

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncFromStorage)
      window.removeEventListener('storage', syncFromStorage)
    }
  }, [syncFromStorage])

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: book })
  }, [])

  const removeBook = useCallback((bookOrId) => {
    dispatch({ type: 'REMOVE_BOOK', payload: bookOrId })
  }, [])

  const clearList = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' })
  }, [])

  const mergeGuestList = useCallback((accountUser) => {
    const nextUser = accountUser ?? getStoredUser()
    if (nextUser?.id == null) return

    const nextKey = storageKeyForUser(nextUser)
    const guestBooks = readStoredList(GUEST_READING_LIST_KEY)
    const accountBooks = readStoredList(nextKey)
    const mergedBooks = mergeBookLists(accountBooks, guestBooks)

    writeStoredList(nextKey, mergedBooks)
    if (guestBooks.length > 0) {
      removeStoredList(GUEST_READING_LIST_KEY)
    }

    setUser(nextUser)
    setStorageKey(nextKey)
    dispatch({ type: 'LOAD_LIST', payload: mergedBooks })
  }, [])

  const isInReadingList = useCallback(
    (bookOrId) => {
      const id = normalizeBookId(bookOrId)
      if (id == null) return false

      return books.some((book) => String(normalizeBookId(book)) === String(id))
    },
    [books],
  )

  const value = useMemo(
    () => ({
      books,
      items: books,
      readingList: books,
      count: books.length,
      user,
      addBook,
      removeBook,
      clearList,
      clearReadingList: clearList,
      mergeGuestList,
      mergeGuestReadingList: mergeGuestList,
      isInReadingList,
    }),
    [
      addBook,
      books,
      clearList,
      isInReadingList,
      mergeGuestList,
      removeBook,
      user,
    ],
  )

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  )
}

export function useReadingList() {
  return useContext(ReadingListContext)
}

export default ReadingListProvider
