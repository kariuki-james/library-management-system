import { useEffect, useState } from 'react'

function SearchBar({ onSearch }) {
  const [value, setValue] = useState('')

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      onSearch(value.trim())
    }, 350)

    return () => clearTimeout(timeoutId)
  }, [value, onSearch])

  return (
    <div className="search-bar">
      <label className="visually-hidden" htmlFor="book-search">
        Search books by title or author
      </label>

      <svg
        className="search-bar__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>

      <input
        id="book-search"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search by title or author…"
        autoComplete="off"
      />

      {value ? (
        <button
          type="button"
          className="search-bar__clear"
          onClick={() => setValue('')}
          aria-label="Clear search"
        >
          ×
        </button>
      ) : null}
    </div>
  )
}

export default SearchBar
