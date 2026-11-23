import { Link, Route, Routes } from 'react-router-dom'
import BookDetail from './pages/BookDetail.jsx'
import HomePage from './pages/HomePage.jsx'
import './App.css'

function App() {
  return (
    <div className="app">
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

          <nav aria-label="Main navigation">
            <Link className="header-link" to="/">
              Browse books
            </Link>
          </nav>
        </div>
      </header>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <p>PLP Library · Find something worth reading.</p>
      </footer>
    </div>
  )
}

export default App
