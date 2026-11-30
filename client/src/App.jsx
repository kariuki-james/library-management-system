import { Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { ReadingListProvider } from './context/ReadingListContext.jsx'
import AdminBookingsPage from './pages/AdminBookingsPage.jsx'
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage.jsx'
import BookDetail from './pages/BookDetail.jsx'
import BorrowRequestPage from './pages/BorrowRequestPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ReadingListPage from './pages/ReadingListPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import SpaceBookingPage from './pages/SpaceBookingPage.jsx'
import './App.css'

function App() {
  return (
    <ReadingListProvider>
      <div className="app">
        <Navbar />

        <main className="app-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<BookDetail />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reading-list" element={<ReadingListPage />} />

            <Route
              path="/borrow"
              element={
                <ProtectedRoute>
                  <BorrowRequestPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/spaces"
              element={
                <ProtectedRoute>
                  <SpaceBookingPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <SpaceBookingPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/borrow-requests"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBorrowRequestsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<HomePage />} />
          </Routes>
        </main>

        <footer className="app-footer">
          <p>PLP Library · Find something worth reading.</p>
        </footer>
      </div>
    </ReadingListProvider>
  )
}

export default App
