import { useEffect, useState } from 'react'
import { apiRequest, isAbortError } from '../api.js'

function todayValue() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function toIsoDateTime(date, time) {
  const value = new Date(`${date}T${time}:00`)
  return Number.isNaN(value.getTime()) ? null : value.toISOString()
}

function SpaceBookingPage() {
  const [spaces, setSpaces] = useState([])
  const [spacesStatus, setSpacesStatus] = useState('loading')
  const [spacesError, setSpacesError] = useState('')
  const [form, setForm] = useState({
    spaceId: '',
    date: '',
    startTime: '',
    endTime: '',
  })
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadSpaces() {
      setSpacesStatus('loading')
      setSpacesError('')

      try {
        const data = await apiRequest('/bookings/spaces', {
          signal: controller.signal,
        })
        setSpaces(Array.isArray(data) ? data : [])
        setSpacesStatus('success')
      } catch (loadError) {
        if (isAbortError(loadError)) return
        setSpacesError(
          loadError.message || 'The list of spaces could not be loaded.',
        )
        setSpacesStatus('error')
      }
    }

    loadSpaces()

    return () => controller.abort()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (error) setError('')
    if (confirmation) setConfirmation('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!form.spaceId || !form.date || !form.startTime || !form.endTime) {
      setError('Choose a space, date, start time, and end time.')
      return
    }

    if (form.startTime >= form.endTime) {
      setError('End time must be later than start time.')
      return
    }

    if (form.date < todayValue()) {
      setError('Choose today or a future date.')
      return
    }

    const startTime = toIsoDateTime(form.date, form.startTime)
    const endTime = toIsoDateTime(form.date, form.endTime)

    if (!startTime || !endTime) {
      setError('Enter a valid date and time.')
      return
    }

    const space = spaces.find(
      (option) => String(option.id) === String(form.spaceId),
    )

    setSubmitting(true)
    setError('')

    try {
      const booking = await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          spaceId: Number(form.spaceId),
          startTime,
          endTime,
        }),
      })

      setConfirmation(
        `${booking.space?.name ?? space?.name ?? 'Your space'} is booked for ${form.date} from ${form.startTime} to ${form.endTime}.`,
      )
    } catch (submitError) {
      if (submitError.status === 401) {
        setError('Your session has expired. Please sign in again.')
      } else {
        setError(
          submitError.message || 'This booking could not be saved. Try again.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="booking-page">
      <div className="page-intro">
        <p className="eyebrow">Study spaces</p>
        <h1>Book a space</h1>
        <p className="lede">
          Reserve a quiet corner, a group table, or a computer for your next
          study session. Overlapping bookings are rejected automatically.
        </p>
      </div>

      <div className="form-panel">
        <form className="booking-form" onSubmit={handleSubmit} noValidate>
          <label className="form-field" htmlFor="booking-space">
            <span>Space</span>
            <select
              id="booking-space"
              name="spaceId"
              value={form.spaceId}
              onChange={handleChange}
              disabled={spacesStatus === 'loading'}
              required
            >
              <option value="">
                {spacesStatus === 'loading' ? 'Loading spaces…' : 'Select a space'}
              </option>
              {spaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.name}
                  {space.capacity ? ` · up to ${space.capacity} people` : ''}
                </option>
              ))}
            </select>
          </label>

          {spacesError ? (
            <p className="form-error" role="alert">
              {spacesError}
            </p>
          ) : null}

          <label className="form-field" htmlFor="booking-date">
            <span>Date</span>
            <input
              id="booking-date"
              name="date"
              type="date"
              min={todayValue()}
              value={form.date}
              onChange={handleChange}
              required
            />
          </label>

          <div className="form-row">
            <label className="form-field" htmlFor="booking-start-time">
              <span>Start time</span>
              <input
                id="booking-start-time"
                name="startTime"
                type="time"
                value={form.startTime}
                onChange={handleChange}
                required
              />
            </label>

            <label className="form-field" htmlFor="booking-end-time">
              <span>End time</span>
              <input
                id="booking-end-time"
                name="endTime"
                type="time"
                value={form.endTime}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          {confirmation ? (
            <p className="form-success" role="status">
              {confirmation}
            </p>
          ) : null}

          <button
            className="button"
            type="submit"
            disabled={submitting || spacesStatus === 'loading'}
          >
            {submitting ? 'Requesting…' : 'Request booking'}
          </button>
        </form>
      </div>
    </section>
  )
}

export default SpaceBookingPage
