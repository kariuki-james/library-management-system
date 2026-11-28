import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'

function coverLetter(book) {
  return book.title?.charAt(0)?.toUpperCase() ?? '?'
}

function ReadingListPage() {
  const { books, count, removeBook, clearList } = useReadingList()

  return (
    <section className="reading-list-page">
      <div className="page-intro">
        <p className="eyebrow">Your shelves</p>
        <h1>Reading list</h1>
        <p className="lede">
          Keep track of the books you want to borrow, then send the whole list
          to the library desk.
        </p>
      </div>

      {count === 0 ? (
        <div className="state-panel">
          <p className="eyebrow">Nothing saved yet</p>
          <h2>Your reading list is empty</h2>
          <p>Add books from the catalogue and they will appear here.</p>
          <Link className="button" to="/">
            Browse the catalogue
          </Link>
        </div>
      ) : (
        <>
          <div className="reading-list-toolbar">
            <p className="result-count">
              {count} {count === 1 ? 'book' : 'books'} saved
            </p>
            <button
              type="button"
              className="button button--secondary reading-list-clear"
              onClick={clearList}
            >
              Clear list
            </button>
          </div>

          <div className="reading-list">
            {books.map((book, index) => (
              <article
                className="reading-list-item"
                key={book.id ?? `${book.title ?? 'book'}-${index}`}
              >
                <div className="reading-list-item__cover" aria-hidden="true">
                  {coverLetter(book)}
                </div>

                <div className="reading-list-item__body">
                  <p className="reading-list-item__genre">
                    {book.genre?.name ?? 'Uncategorised'}
                  </p>
                  <h2>{book.title ?? 'Untitled book'}</h2>
                  <p className="reading-list-item__author">
                    by {book.author ?? 'Unknown author'}
                  </p>
                  {book.totalCopies != null ? (
                    <p className="reading-list-item__meta">
                      {book.totalCopies}{' '}
                      {book.totalCopies === 1 ? 'copy' : 'copies'} in catalogue
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="button button--secondary reading-list-item__remove"
                  onClick={() => removeBook(book.id ?? book)}
                  aria-label={`Remove ${book.title ?? 'book'} from reading list`}
                >
                  Remove
                </button>
              </article>
            ))}
          </div>

          <div className="reading-list-actions">
            <Link className="button" to="/borrow">
              Request to borrow
            </Link>
          </div>
        </>
      )}
    </section>
  )
}

export default ReadingListPage
