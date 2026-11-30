import { useEffect, useState } from 'react'
import { apiRequest, isAbortError } from '../api.js'
import { formatDateTime, statusLabel } from '../format.js'

const STATUS_OPTIONS = ['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED']

function statusClass(status) {
  return `status-badge status-badge--${String(status).toLowerCase()}`
}

function AdminBookingsPage() {
  const [bookings, setBookings] = useState([])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings() {
      setLoading(true)
      setError('')

      try {
        const data = await apiRequest('/bookings', {
          signal: controller.signal,
        })
        setBookings(Array.isArray(data) ? data : [])
      } catch (loadError) {
        if (isAbortError(loadError)) return
        setError(loadError.message || 'Bookings could not be loaded.')
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadBookings()

    return () => controller.abort()
  }, [reloadKey])

  async function updateStatus(booking, status) {
    setUpdatingId(booking.id)
    setActionError('')

    try {
      const updated = await apiRequest(`/bookings/${booking.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })

      setBookings((current) =>
        current.map((item) => (item.id === booking.id ? updated : item)),
      )
    } catch (updateError) {
      setActionError(
        updateError.message || 'The booking could not be updated.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const visibleBookings =
    statusFilter === 'ALL'
      ? bookings
      : bookings.filter((booking) => booking.status === statusFilter)

  return (
    <section className="admin-page">
      <div className="page-intro">
        <p className="eyebrow">Librarian desk</p>
        <h1>Space bookings</h1>
        <p className="lede">
          View every study-space reservation and cancel bookings when a room
          needs to be freed up.
        </p>
      </div>

      <div className="admin-toolbar">
        <p className="result-count">
          {visibleBookings.length}{' '}
          {visibleBookings.length === 1 ? 'booking' : 'bookings'}
        </p>

        <div className="admin-toolbar__controls">
          <label className="admin-filter" htmlFor="booking-status-filter">
            <span>Status</span>
            <select
              id="booking-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status === 'ALL' ? 'All statuses' : statusLabel(status)}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="button button--secondary button--small"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {actionError ? (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      ) : null}

      {loading ? (
        <div className="admin-loading" aria-busy="true">
          Loading bookings…
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="state-panel">
          <p className="eyebrow">Nothing here</p>
          <h2>No bookings to show</h2>
          <p>Reservations made by patrons will appear here.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Space</th>
                <th scope="col">Patron</th>
                <th scope="col">Starts</th>
                <th scope="col">Ends</th>
                <th scope="col">Status</th>
                <th scope="col">Requested</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleBookings.map((booking) => {
                const isUpdating = updatingId === booking.id

                return (
                  <tr key={booking.id}>
                    <td>
                      <div className="admin-table__primary">
                        {booking.space?.name ?? `Space #${booking.spaceId}`}
                      </div>
                      <div className="admin-table__meta">
                        {booking.space?.location ||
                          (booking.space?.capacity
                            ? `Up to ${booking.space.capacity} people`
                            : `Booking #${booking.id}`)}
                      </div>
                    </td>
                    <td>
                      <div className="admin-table__primary">
                        {booking.user?.name ||
                          booking.user?.email ||
                          'Patron'}
                      </div>
                      <div className="admin-table__meta">
                        {booking.user?.email || `Booking #${booking.id}`}
                      </div>
                    </td>
                    <td>{formatDateTime(booking.startTime)}</td>
                    <td>{formatDateTime(booking.endTime)}</td>
                    <td>
                      <span className={statusClass(booking.status)}>
                        {statusLabel(booking.status)}
                      </span>
                    </td>
                    <td>{formatDateTime(booking.createdAt)}</td>
                    <td>
                      <div className="admin-actions">
                        {booking.status === 'PENDING' ? (
                          <button
                            type="button"
                            className="button button--small"
                            onClick={() => updateStatus(booking, 'CONFIRMED')}
                            disabled={isUpdating}
                          >
                            Confirm
                          </button>
                        ) : null}

                        {booking.status !== 'CANCELLED' ? (
                          <button
                            type="button"
                            className="button button--danger button--small"
                            onClick={() => updateStatus(booking, 'CANCELLED')}
                            disabled={isUpdating}
                          >
                            {isUpdating ? 'Saving…' : 'Cancel'}
                          </button>
                        ) : (
                          <span className="admin-table__meta">No actions</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default AdminBookingsPage
