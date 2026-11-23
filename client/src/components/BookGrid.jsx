import { useEffect, useMemo, useState } from 'react'
import BookCard from './BookCard.jsx'
import { API_URL, isAbortError } from '../api.js'

const SKELETON_COUNT = 8

function BookGrid({ search, genreId, sortBy, onClearFilters }) {
  const [books, setBooks] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBooks() {
      setStatus('loading')
      setError('')

      try {
        const params = new URLSearchParams()
        const trimmedSearch = search.trim()

        if (genreId) params.set('genreId', genreId)
        if (trimmedSearch) params.set('search', trimmedSearch)
        params.set('limit', '100')

        const response = await fetch(
          `${API_URL}/books?${params.toString()}`,
          { signal: controller.signal },
        )

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`)
        }

        const data = await response.json()
        setBooks(Array.isArray(data.items) ? data.items : [])
        setStatus('success')
      } catch (fetchError) {
        if (isAbortError(fetchError)) return
        setError(fetchError.message || 'Something went wrong.')
        setStatus('error')
      }
    }

    loadBooks()

    return () => controller.abort()
  }, [genreId, search, reloadKey])

  const sortedBooks = useMemo(() => {
    const key = sortBy === 'author' ? 'author' : 'title'

    return [...books].sort((first, second) =>
      String(first[key] ?? '').localeCompare(String(second[key] ?? ''), undefined, {
        sensitivity: 'base',
      }),
    )
  }, [books, sortBy])

  if (status === 'loading') {
    return (
      <div className="book-grid" aria-busy="true" aria-label="Loading books">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <div className="book-card book-card--skeleton" key={index}>
            <div className="skeleton skeleton--cover" />
            <div className="skeleton-card__body">
              <div className="skeleton skeleton--line skeleton--eyebrow" />
              <div className="skeleton skeleton--line skeleton--title" />
              <div className="skeleton skeleton--line" />
              <div className="skeleton skeleton--line skeleton--short" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="state-panel" role="alert">
        <p className="eyebrow">Something went wrong</p>
        <h2>We couldn&apos;t load the catalogue</h2>
        <p>{error}</p>
        <button
          type="button"
          className="button"
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Try again
        </button>
      </div>
    )
  }

  if (sortedBooks.length === 0) {
    const hasFilters = Boolean(search.trim() || genreId)

    return (
      <div className="state-panel">
        <p className="eyebrow">No matches</p>
        <h2>No books found</h2>
        <p>
          {hasFilters
            ? 'Try a different title, author, or genre.'
            : 'The catalogue is empty right now.'}
        </p>
        {hasFilters ? (
          <button type="button" className="button" onClick={onClearFilters}>
            Clear filters
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="book-results">
      <p className="result-count">
        {sortedBooks.length} {sortedBooks.length === 1 ? 'book' : 'books'}
      </p>

      <div className="book-grid">
        {sortedBooks.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </div>
  )
}

export default BookGrid
