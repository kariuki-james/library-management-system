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

function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { mergeGuestList } = useReadingList()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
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
    const name = form.name.trim()

    if (!email || !form.password) {
      setError('Enter your email and password.')
      return
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password: form.password,
          ...(name ? { name } : {}),
        }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            data,
            'Registration failed. Check your details and try again.',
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
      setError(submitError.message || 'Registration failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">New patron</p>
        <h1>Create your account</h1>
        <p className="auth-lede">
          Borrow books, reserve study spaces, and keep your reading list in one
          place.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label className="form-field" htmlFor="register-name">
            <span>Name</span>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
            />
          </label>

          <label className="form-field" htmlFor="register-email">
            <span>Email</span>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>

          <label className="form-field" htmlFor="register-password">
            <span>Password</span>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              minLength={6}
              required
            />
            <small>At least 6 characters.</small>
          </label>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button className="button auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login" state={location.state}>
            Sign in
          </Link>
        </p>
      </div>
    </section>
  )
}

export default RegisterPage
