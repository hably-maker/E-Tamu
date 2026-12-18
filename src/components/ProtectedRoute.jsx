import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { session, profile, loading, mustChangePassword } = useAuth()
  const location = useLocation()

  if (loading || (session && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface-variant">
        Memuat...
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (mustChangePassword && !location.pathname.startsWith('/admin/profile')) {
    return <Navigate to="/admin/profile?force=1" replace />
  }

  if (requireAdmin && profile?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return children
}
