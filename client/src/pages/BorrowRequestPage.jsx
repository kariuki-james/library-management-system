import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../api.js'
import { useReadingList } from '../context/ReadingListContext.jsx'

function BorrowRequestPage() {
  const { books, count, clearList } = useReadingList()
  const [submitted, setSubmitted] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    if (count === 0) {
      setError('Your reading list is empty.')
      return
    }

    const bookIds = books
      .map((book) => Number(book.id))
      .filter((id) => Number.isInteger(id) && id > 0)

    if (bookIds.length !== books.length || bookIds.length === 0) {
      setError(
        'One or more books in your reading list are no longer available. Refresh the catalogue and try again.',
      )
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const result = await apiRequest('/borrow-requests', {
        method: 'POST',
        body: JSON.stringify({ bookIds }),
      })
      const requests = Array.isArray(result) ? result : [result]

      setSubmitted(requests)
      clearList()
    } catch (submitError) {
      if (submitError.status === 401) {
        setError('Your session has expired. Please sign in again.')
      } else {
        setError(
          submitError.message || 'This request could not be submitted.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <section className="borrow-page">
        <div className="state-panel state-panel--success">
          <p className="eyebrow">Request submitted</p>
          <h2>Your books are on their way</h2>
          <p>
            We received a request for {submitted.length}{' '}
            {submitted.length === 1 ? 'book' : 'books'}. A librarian will review
            it and prepare the books for collection.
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
          Send your reading list to the library desk. A librarian will review the
          request and set a due date when it is approved.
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

            <button className="button" type="submit" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit borrow request'}
            </button>
          </form>
        </div>
      )}
    </section>
  )
}

export default BorrowRequestPage
