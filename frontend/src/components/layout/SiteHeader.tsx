import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'
import { ROLE_HOME, type UserRole } from '../../types/common'

const roleLinks: Record<UserRole, { to: string; label: string }[]> = {
  customer: [{ to: '/dashboard', label: 'My bookings' }],
  technician: [
    { to: '/technician', label: 'Dashboard' },
    { to: '/technician/jobs', label: 'Jobs' },
    { to: '/technician/services', label: 'Services' },
    { to: '/technician/schedule', label: 'Schedule' },
    { to: '/technician/profile', label: 'Profile' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/technicians', label: 'Technicians' },
    { to: '/admin/categories', label: 'Categories' },
    { to: '/admin/services', label: 'Services' },
    { to: '/admin/bookings', label: 'Bookings' },
  ],
}

export function SiteHeader() {
  const { user, isAuthenticated, logout } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-sm font-black text-white">
            H
          </span>
          <span className="text-lg font-extrabold tracking-tight text-brand-900">HireATech</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium ${
                isActive ? 'bg-brand-50 text-brand-800' : 'text-brand-700 hover:bg-brand-50'
              }`
            }
          >
            Home
          </NavLink>
          {user?.role !== 'admin' ? (
            <>
              <NavLink
                to="/browse"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-800' : 'text-brand-700 hover:bg-brand-50'
                  }`
                }
              >
                Find a technician
              </NavLink>
              <NavLink
                to="/services"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-800' : 'text-brand-700 hover:bg-brand-50'
                  }`
                }
              >
                Services
              </NavLink>
            </>
          ) : null}
          {user
            ? roleLinks[user.role].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-brand-50 text-brand-800' : 'text-brand-700 hover:bg-brand-50'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))
            : null}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated && user ? (
            <>
              <Link
                to={ROLE_HOME[user.role]}
                className="hidden text-sm font-medium text-brand-700 hover:underline sm:inline"
              >
                {user.full_name}
              </Link>
              <Link to="/account" className="btn-secondary px-3 py-1.5">
                Account
              </Link>
              <button type="button" className="btn-ghost px-3 py-1.5" onClick={() => void logout()}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost px-3 py-1.5">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary px-3 py-1.5">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
