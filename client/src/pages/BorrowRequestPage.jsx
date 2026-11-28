import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getStoredUser } from '../auth.js'
import { useReadingList } from '../context/ReadingListContext.jsx'

function BorrowRequestPage() {
  const { books, count, clearList } = useReadingList()
  const [submitted, setSubmitted] = useState(null)
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()

    if (count === 0) {
      setError('Your reading list is empty.')
      return
    }

    const user = getStoredUser()
    const storageKey = `borrowRequests:${user?.id ?? 'account'}`
    const request = {
      books: books.map((book) => ({
        id: book.id,
        title: book.title,
        author: book.author,
      })),
      requestedAt: new Date().toISOString(),
      userEmail: user?.email ?? null,
    }

    try {
      const existing = JSON.parse(
        window.localStorage.getItem(storageKey) || '[]',
      )
      const requests = Array.isArray(existing) ? existing : []
      window.localStorage.setItem(
        storageKey,
        JSON.stringify([...requests, request]),
      )
    } catch {
      setError('This request could not be saved. Please try again.')
      return
    }

    setError('')
    setSubmitted(request)
    clearList()
  }

  if (submitted) {
    return (
      <section className="borrow-page">
        <div className="state-panel state-panel--success">
          <p className="eyebrow">Request submitted</p>
          <h2>Your books are on their way</h2>
          <p>
            We received a request for {submitted.books.length}{' '}
            {submitted.books.length === 1 ? 'book' : 'books'}. A librarian will
            prepare them for collection.
          </p>
          <div className="state-panel__actions">
            <Link className="button" to="/">
              Browse more books
            </Link>
            <Link className="button button--secondary" to="/spaces">
              Book a study space
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="borrow-page">
      <div className="page-intro">
        <p className="eyebrow">Borrowing</p>
        <h1>Request to borrow</h1>
        <p className="lede">
          Send your reading list to the library desk. You can keep browsing
          while your request is reviewed.
        </p>
      </div>

      {count === 0 ? (
        <div className="state-panel">
          <p className="eyebrow">Empty list</p>
          <h2>There is nothing to request yet</h2>
          <p>Add one or more books from the catalogue first.</p>
          <Link className="button" to="/">
            Browse the catalogue
          </Link>
        </div>
      ) : (
        <div className="form-panel">
          <ul className="borrow-summary">
            {books.map((book) => (
              <li key={book.id ?? book.title}>
                <span>{book.title ?? 'Untitled book'}</span>
                <span>{book.author ?? 'Unknown author'}</span>
              </li>
            ))}
          </ul>

          <form onSubmit={handleSubmit}>
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <button className="button" type="submit">
              Submit borrow request
            </button>
          </form>
        </div>
      )}
    </section>
  )
}

export default BorrowRequestPage
