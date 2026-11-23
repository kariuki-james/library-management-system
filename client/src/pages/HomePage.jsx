import { useCallback, useEffect, useState } from 'react'
import BookGrid from '../components/BookGrid.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { API_URL, isAbortError } from '../api.js'

function HomePage() {
  const [search, setSearch] = useState('')
  const [searchResetKey, setSearchResetKey] = useState(0)
  const [genreId, setGenreId] = useState('')
  const [sortBy, setSortBy] = useState('title')
  const [genres, setGenres] = useState([])
  const [genresError, setGenresError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadGenres() {
      try {
        const response = await fetch(`${API_URL}/genres`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`)
        }

        const data = await response.json()
        setGenres(Array.isArray(data) ? data : [])
        setGenresError('')
      } catch (error) {
        if (isAbortError(error)) return
        setGenresError('Genres could not be loaded.')
      }
    }

    loadGenres()

    return () => controller.abort()
  }, [])

  const handleSearch = useCallback((value) => {
    setSearch(value)
  }, [])

  const clearFilters = useCallback(() => {
    setSearch('')
    setGenreId('')
    setSearchResetKey((key) => key + 1)
  }, [])

  return (
    <section className="catalog">
      <div className="catalog-intro">
        <p className="eyebrow">Patron catalogue</p>
        <h1>Find your next read</h1>
        <p className="lede">
          Browse the shelves, search by title or author, and find the story
          you have been looking for.
        </p>
      </div>

      <div className="catalog-toolbar">
        <SearchBar key={searchResetKey} onSearch={handleSearch} />

        <div className="toolbar-filters">
          <label className="field" htmlFor="genre-filter">
            <span>Genre</span>
            <select
              id="genre-filter"
              value={genreId}
              onChange={(event) => setGenreId(event.target.value)}
            >
              <option value="">All genres</option>
              {genres.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field" htmlFor="sort-by">
            <span>Sort by</span>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="title">Title (A–Z)</option>
              <option value="author">Author (A–Z)</option>
            </select>
          </label>
        </div>
      </div>

      {genresError ? (
        <p className="inline-warning" role="status">
          {genresError} You can still browse all books.
        </p>
      ) : null}

      <BookGrid
        search={search}
        genreId={genreId}
        sortBy={sortBy}
        onClearFilters={clearFilters}
      />
    </section>
  )
}

export default HomePage
