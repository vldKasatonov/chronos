import './App.css'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import Calendar from './pages/Calendar'
import ProtectedRoute from './routes/ProtectedRoute'
import GuestRoute from './routes/GuestRoute'
import CalendarLinkRedirect from './routes/CalendarLinkRedirect'
import AuthProvider from './context/AuthProvider'
import EventEditor from './pages/EventEditor'
import Notifications from './pages/Notifications'
import NotFound from './pages/NotFound'
import ErrorBoundary from './components/ErrorBoundary'
import { NetworkStatus, ToastViewport } from './components/feedback/GlobalFeedback'

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <NetworkStatus />
          <ToastViewport />
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Calendar />} />
              <Route path="/calendar" element={<CalendarLinkRedirect />} />
              <Route path="/events/new" element={<EventEditor />} />
              <Route path="/events/:id/edit" element={<EventEditor />} />
              <Route path="/invitations" element={<Navigate to="/notifications" replace />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App