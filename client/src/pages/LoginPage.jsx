import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { API_URL } from '../api.js'
import {
  getApiErrorMessage,
  getUserFromToken,
  notifyAuthChange,
} from '../auth.js'
import { useReadingList } from '../context/ReadingListContext.jsx'

function getRedirectTarget(location) {
  const from = location.state?.from
  if (!from?.pathname) return '/'

  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
}

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { mergeGuestList } = useReadingList()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (error) setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const email = form.email.trim()
    if (!email || !form.password) {
      setError('Enter your email and password.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: form.password }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            data,
            'Login failed. Check your email and password.',
          ),
        )
      }

      const accessToken = data?.accessToken ?? data?.token
      if (!accessToken) {
        throw new Error('The server did not return an access token.')
      }

      const accountUser =
        data?.user ?? getUserFromToken(accessToken) ?? { id: email, email }

      localStorage.setItem('token', accessToken)
      if (accountUser) {
        localStorage.setItem('libraryUser', JSON.stringify(accountUser))
      }

      // Fold the guest's localStorage reading list into the account list.
      mergeGuestList(accountUser)
      notifyAuthChange()

      navigate(getRedirectTarget(location), { replace: true })
    } catch (submitError) {
      setError(submitError.message || 'Login failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Patron login</p>
        <h1>Welcome back</h1>
        <p className="auth-lede">
          Sign in to request books, book a study space, and keep your reading
          list across visits.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label className="form-field" htmlFor="login-email">
            <span>Email</span>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>

          <label className="form-field" htmlFor="login-password">
            <span>Password</span>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </label>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button className="button auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          New to the library?{' '}
          <Link to="/register" state={location.state}>
            Create an account
          </Link>
        </p>
      </div>
    </section>
  )
}

export default LoginPage
