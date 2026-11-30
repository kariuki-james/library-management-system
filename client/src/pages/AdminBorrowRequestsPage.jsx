import { useEffect, useState } from 'react'
import { apiRequest, isAbortError } from '../api.js'
import { formatDate, formatDateTime, formatMoney, statusLabel } from '../format.js'

const STATUS_OPTIONS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'RETURNED']

function statusClass(status) {
  return `status-badge status-badge--${String(status).toLowerCase()}`
}

function AdminBorrowRequestsPage() {
  const [requests, setRequests] = useState([])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadRequests() {
      setLoading(true)
      setError('')

      try {
        const data = await apiRequest('/borrow-requests', {
          signal: controller.signal,
        })
        setRequests(Array.isArray(data) ? data : [])
      } catch (loadError) {
        if (isAbortError(loadError)) return
        setError(
          loadError.message || 'Borrow requests could not be loaded.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadRequests()

    return () => controller.abort()
  }, [reloadKey])

  async function updateStatus(request, status) {
    setUpdatingId(request.id)
    setActionError('')

    try {
      const updated = await apiRequest(`/borrow-requests/${request.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })

      setRequests((current) =>
        current.map((item) => (item.id === request.id ? updated : item)),
      )
    } catch (updateError) {
      setActionError(
        updateError.message || 'The request could not be updated.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const visibleRequests =
    statusFilter === 'ALL'
      ? requests
      : requests.filter((request) => request.status === statusFilter)

  return (
    <section className="admin-page">
      <div className="page-intro">
        <p className="eyebrow">Librarian desk</p>
        <h1>Borrow requests</h1>
        <p className="lede">
          Review requests from patrons, approve loans, and mark returns. Late
          returns are fined automatically at the configured daily rate.
        </p>
      </div>

      <div className="admin-toolbar">
        <p className="result-count">
          {visibleRequests.length}{' '}
          {visibleRequests.length === 1 ? 'request' : 'requests'}
        </p>

        <div className="admin-toolbar__controls">
          <label className="admin-filter" htmlFor="borrow-status-filter">
            <span>Status</span>
            <select
              id="borrow-status-filter"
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
          Loading borrow requests…
        </div>
      ) : visibleRequests.length === 0 ? (
        <div className="state-panel">
          <p className="eyebrow">Nothing here</p>
          <h2>No borrow requests to show</h2>
          <p>
            New requests from the reading list will appear here for review.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Patron</th>
                <th scope="col">Book</th>
                <th scope="col">Requested</th>
                <th scope="col">Due</th>
                <th scope="col">Returned</th>
                <th scope="col">Status</th>
                <th scope="col">Fine</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleRequests.map((request) => {
                const isUpdating = updatingId === request.id

                return (
                  <tr key={request.id}>
                    <td>
                      <div className="admin-table__primary">
                        {request.user?.name || request.user?.email || 'Patron'}
                      </div>
                      <div className="admin-table__meta">
                        {request.user?.email || `Request #${request.id}`}
                      </div>
                    </td>
                    <td>
                      <div className="admin-table__primary">
                        {request.book?.title ?? 'Unknown book'}
                      </div>
                      <div className="admin-table__meta">
                        {request.book?.author
                          ? `by ${request.book.author}`
                          : `Book #${request.bookId}`}
                      </div>
                    </td>
                    <td>{formatDate(request.requestedAt)}</td>
                    <td>{formatDate(request.dueDate)}</td>
                    <td>{formatDateTime(request.returnedAt)}</td>
                    <td>
                      <span className={statusClass(request.status)}>
                        {statusLabel(request.status)}
                      </span>
                    </td>
                    <td>
                      {Number(request.fineAmount) > 0
                        ? formatMoney(request.fineAmount)
                        : '—'}
                    </td>
                    <td>
                      <div className="admin-actions">
                        {request.status === 'PENDING' ? (
                          <>
                            <button
                              type="button"
                              className="button button--small"
                              onClick={() => updateStatus(request, 'APPROVED')}
                              disabled={isUpdating}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="button button--secondary button--small"
                              onClick={() => updateStatus(request, 'REJECTED')}
                              disabled={isUpdating}
                            >
                              Reject
                            </button>
                          </>
                        ) : null}

                        {request.status === 'APPROVED' ? (
                          <button
                            type="button"
                            className="button button--small"
                            onClick={() => updateStatus(request, 'RETURNED')}
                            disabled={isUpdating}
                          >
                            {isUpdating ? 'Saving…' : 'Mark returned'}
                          </button>
                        ) : null}

                        {request.status === 'REJECTED' ||
                        request.status === 'RETURNED' ? (
                          <span className="admin-table__meta">No actions</span>
                        ) : null}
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

export default AdminBorrowRequestsPage
