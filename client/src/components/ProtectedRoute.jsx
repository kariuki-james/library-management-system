import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getStoredUser } from '../auth.js'

function ProtectedRoute({ children, role }) {
  const location = useLocation()
  const token =
    typeof window !== 'undefined'
      ? window.localStorage.getItem('token') ||
        window.localStorage.getItem('accessToken')
      : null

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (role && getStoredUser()?.role !== role) {
    return <Navigate to="/" replace />
  }

  return children ?? <Outlet />
}

export default ProtectedRoute
