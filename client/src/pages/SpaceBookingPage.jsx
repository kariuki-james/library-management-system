import { useState } from 'react'
import { getStoredUser } from '../auth.js'

const SPACES = [
  { id: 'quiet-study-room', name: 'Quiet study room' },
  { id: 'group-study-room', name: 'Group study room' },
  { id: 'computer-lab', name: 'Computer lab' },
  { id: 'seminar-room', name: 'Seminar room' },
  { id: 'reading-room', name: 'Reading room' },
]

const BOOKINGS_KEY = 'spaceBookings'

function todayValue() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function readBookings() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(BOOKINGS_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function SpaceBookingPage() {
  const [form, setForm] = useState({
    space: '',
    date: '',
    startTime: '',
    endTime: '',
  })
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (error) setError('')
    if (confirmation) setConfirmation('')
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!form.space || !form.date || !form.startTime || !form.endTime) {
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

    const space = SPACES.find((option) => option.id === form.space)
    const booking = {
      ...form,
      spaceName: space?.name ?? form.space,
      requestedAt: new Date().toISOString(),
      userEmail: getStoredUser()?.email ?? null,
    }

    try {
      window.localStorage.setItem(
        BOOKINGS_KEY,
        JSON.stringify([...readBookings(), booking]),
      )
    } catch {
      setError('This booking could not be saved. Please try again.')
      return
    }

    setError('')
    setConfirmation(
      `${booking.spaceName} is requested for ${booking.date} from ${booking.startTime} to ${booking.endTime}.`,
    )
  }

  return (
    <section className="booking-page">
      <div className="page-intro">
        <p className="eyebrow">Study spaces</p>
        <h1>Book a space</h1>
        <p className="lede">
          Reserve a quiet corner, a group table, or a computer for your next
          study session.
        </p>
      </div>

      <div className="form-panel">
        <form className="booking-form" onSubmit={handleSubmit} noValidate>
          <label className="form-field" htmlFor="booking-space">
            <span>Space</span>
            <select
              id="booking-space"
              name="space"
              value={form.space}
              onChange={handleChange}
              required
            >
              <option value="">Select a space</option>
              {SPACES.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.name}
                </option>
              ))}
            </select>
          </label>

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

          <button className="button" type="submit">
            Request booking
          </button>
        </form>
      </div>
    </section>
  )
}

export default SpaceBookingPage
