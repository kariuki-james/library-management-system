import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { API_URL, isAbortError } from '../api.js'
import { useReadingList } from '../context/ReadingListContext.jsx'

function formatDate(value) {
  if (!value) return 'Not available'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function BookDetailSkeleton() {
  return (
    <div
      className="book-detail"
      aria-busy="true"
      aria-label="Loading book details"
    >
      <div className="skeleton skeleton--back" />

      <div className="book-detail__layout">
        <div className="skeleton skeleton--detail-cover" />

        <div className="book-detail__content">
          <div className="skeleton skeleton--line skeleton--eyebrow" />
          <div className="skeleton skeleton--line skeleton--heading" />
          <div className="skeleton skeleton--line skeleton--subheading" />
          <div className="skeleton-meta">
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line skeleton--short" />
          </div>
        </div>
      </div>
    </div>
  )
}

function BookDetail() {
  const { id } = useParams()
  const { addBook, removeBook, isInReadingList } = useReadingList()
  const [book, setBook] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBook() {
      setStatus('loading')
      setError('')
      setBook(null)

      try {
        const response = await fetch(
          `${API_URL}/books/${encodeURIComponent(id)}`,
          { signal: controller.signal },
        )

        if (response.status === 404) {
          setStatus('not-found')
          return
        }

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`)
        }

        const data = await response.json()
        setBook(data)
        setStatus('success')
      } catch (fetchError) {
        if (isAbortError(fetchError)) return
        setError(fetchError.message || 'Something went wrong.')
        setStatus('error')
      }
    }

    loadBook()

    return () => controller.abort()
  }, [id, reloadKey])

  if (status === 'loading') {
    return <BookDetailSkeleton />
  }

  if (status === 'not-found') {
    return (
      <div className="state-panel">
        <p className="eyebrow">Not in the catalogue</p>
        <h2>We couldn&apos;t find that book</h2>
        <p>It may have been removed, or the link may be incorrect.</p>
        <Link className="button" to="/">
          Back to the catalogue
        </Link>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="state-panel" role="alert">
        <p className="eyebrow">Something went wrong</p>
        <h2>We couldn&apos;t load this book</h2>
        <p>{error}</p>
        <div className="state-panel__actions">
          <button
            type="button"
            className="button"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>
          <Link className="button button--secondary" to="/">
            Back to the catalogue
          </Link>
        </div>
      </div>
    )
  }

  if (!book) return null

  const genreName = book.genre?.name ?? 'Uncategorised'
  const initial = book.title?.charAt(0)?.toUpperCase() ?? '?'
  const isSaved = isInReadingList(book.id)

  return (
    <article className="book-detail">
      <Link className="back-link" to="/">
        <span aria-hidden="true">←</span> Back to the catalogue
      </Link>

      <div className="book-detail__layout">
        <div className="book-detail__cover" aria-hidden="true">
          <span className="book-cover__letter">{initial}</span>
        </div>

        <div className="book-detail__content">
          <p className="eyebrow">{genreName}</p>
          <h1>{book.title}</h1>
          <p className="book-detail__author">by {book.author}</p>

          <div className="book-detail__actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => {
                if (isSaved) {
                  removeBook(book.id)
                } else {
                  addBook(book)
                }
              }}
              aria-pressed={isSaved}
            >
              {isSaved ? 'Remove from reading list' : 'Add to reading list'}
            </button>
            <Link className="button button--secondary" to="/reading-list">
              View reading list
            </Link>
          </div>

          <dl className="book-meta">
            <div>
              <dt>Genre</dt>
              <dd>{genreName}</dd>
            </div>
            <div>
              <dt>ISBN</dt>
              <dd>{book.isbn || 'Not available'}</dd>
            </div>
            <div>
              <dt>Copies in catalogue</dt>
              <dd>{book.totalCopies ?? 0}</dd>
            </div>
            <div>
              <dt>Published</dt>
              <dd>{formatDate(book.publishedAt)}</dd>
            </div>
            <div>
              <dt>Added to catalogue</dt>
              <dd>{formatDate(book.createdAt)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </article>
  )
}

export default BookDetail
