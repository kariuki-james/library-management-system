import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'

function BookCard({ book }) {
  const { addBook, removeBook, isInReadingList } = useReadingList()
  const genreName = book.genre?.name ?? 'Uncategorised'
  const copies = book.totalCopies ?? 0
  const initial = book.title?.charAt(0)?.toUpperCase() ?? '?'
  const isSaved = isInReadingList(book.id)

  return (
    <article className="book-card">
      <div className="book-cover" aria-hidden="true">
        <span className="book-cover__letter">{initial}</span>
      </div>

      <div className="book-card__body">
        <p className="book-card__genre">{genreName}</p>
        <h2 className="book-card__title">
          <Link to={`/books/${book.id}`}>{book.title}</Link>
        </h2>
        <p className="book-card__author">by {book.author}</p>
        <p className="book-card__meta">
          {copies} {copies === 1 ? 'copy' : 'copies'} in catalogue
        </p>

        <button
          type="button"
          className="button button--secondary book-card__save"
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
      </div>

      <Link
        className="book-card__link"
        to={`/books/${book.id}`}
        aria-label={`View details for ${book.title}`}
      >
        View details <span aria-hidden="true">→</span>
      </Link>
    </article>
  )
}

export default BookCard
