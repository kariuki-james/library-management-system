import { Link, useNavigate } from 'react-router-dom'
import { clearSession, useAuthSession } from '../auth.js'
import { useReadingList } from '../context/ReadingListContext.jsx'

function Navbar() {
  const { readingList, count } = useReadingList()
  const { token, user } = useAuthSession()
  const navigate = useNavigate()

  function handleLogout() {
    clearSession()
    navigate('/')
  }

  const itemCount = readingList?.length ?? count ?? 0
  const itemLabel = itemCount === 1 ? 'book' : 'books'

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            L
          </span>
          <span className="brand-copy">
            <span className="brand-name">PLP Library</span>
            <span className="brand-subtitle">Patron catalogue</span>
          </span>
        </Link>

        <nav className="app-nav" aria-label="Main navigation">
          <Link className="header-link" to="/">
            Browse books
          </Link>
          <Link className="header-link" to="/spaces">
            Book a space
          </Link>
          <Link
            className="header-link header-link--reading"
            to="/reading-list"
            aria-label={`Reading list, ${itemCount} ${itemLabel}`}
          >
            <span>Reading list</span>
            <span className="reading-list-count" aria-hidden="true">
              {itemCount}
            </span>
          </Link>

          {user?.role === 'LIBRARIAN' ? (
            <>
              <Link className="header-link" to="/admin/borrow-requests">
                Borrow requests
              </Link>
              <Link className="header-link" to="/admin/bookings">
                Bookings
              </Link>
            </>
          ) : null}

          {token ? (
            <div className="nav-session">
              <span className="nav-user" title={user?.email || 'Signed in'}>
                {user?.name || user?.email || 'Patron'}
              </span>
              <button
                type="button"
                className="header-link header-button"
                onClick={handleLogout}
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="nav-session">
              <Link className="header-link" to="/login">
                Login
              </Link>
              <Link className="header-link header-link--primary" to="/register">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}

export default Navbar
