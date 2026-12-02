import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spinner } from '../../components/ui/Spinner'
import { ROLE_HOME, type UserRole } from '../../types/common'
import { useAuth } from './AuthContext'

function FullPageSpinner() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner label="Checking your session…" />
    </div>
  )
}

/** Only signed-in visitors may see the pages inside. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullPageSpinner />
  if (status === 'anonymous') {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }
  return <Outlet />
}

/** Only the listed roles may see the pages inside. */
export function RequireRole({ roles }: { roles: UserRole[] }) {
  const { user, status } = useAuth()

  if (status === 'loading') return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <Outlet />
}

/** The login / register pages — signed-in visitors are sent to their dashboard. */
export function GuestOnly() {
  const { user, status } = useAuth()

  if (status === 'loading') return <FullPageSpinner />
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <Outlet />
}
