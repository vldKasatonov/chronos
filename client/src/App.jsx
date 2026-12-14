import './App.css'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import ProtectedRoute from './routes/ProtectedRoute'
import GuestRoute from './routes/GuestRoute'
import CalendarLinkRedirect from './routes/CalendarLinkRedirect'
import HomeRoute from './routes/HomeRoute'
import AuthProvider from './context/AuthProvider'
import EventEditor from './pages/EventEditor'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import PublicProfile from './pages/PublicProfile'
import NotFound from './pages/NotFound'
import ErrorBoundary from './components/ErrorBoundary'
import { NetworkStatus, ToastViewport } from './components/feedback/GlobalFeedback'

// Sends a renamed page to its new address, keeping the query, hash and state (e.g. where to go after sign-in).
function RenamedRoute({ to }) {
  const { search, hash, state } = useLocation();
  return <Navigate to={{ pathname: to, search, hash }} state={state} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <NetworkStatus />
          <ToastViewport />
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/sign-in" element={<Login />} />
              <Route path="/sign-up" element={<Register />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              {/* Old addresses, kept for bookmarks and links already sent. */}
              <Route path="/login" element={<RenamedRoute to="/sign-in" />} />
              <Route path="/register" element={<RenamedRoute to="/sign-up" />} />
            </Route>

            {/* The calendar for a signed-in user, the public main page for a guest. */}
            <Route path="/" element={<HomeRoute />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/calendar" element={<CalendarLinkRedirect />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/people/:login" element={<PublicProfile />} />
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