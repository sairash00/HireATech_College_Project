import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'
import { ROLE_HOME, type UserRole } from '../../types/common'

const roleLinks: Record<UserRole, { to: string; label: string; end?: boolean }[]> = {
  customer: [{ to: '/dashboard', label: 'My bookings', end: true }],
  technician: [
    { to: '/technician', label: 'Dashboard', end: true },
    { to: '/technician/jobs', label: 'Jobs' },
    { to: '/technician/services', label: 'My services' },
    { to: '/technician/schedule', label: 'Schedule' },
    { to: '/technician/profile', label: 'Profile' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/technicians', label: 'Technicians' },
    { to: '/admin/categories', label: 'Categories' },
    { to: '/admin/services', label: 'Services' },
    { to: '/admin/bookings', label: 'Bookings' },
  ],
}

const publicLinks = [
  { to: '/browse', label: 'Find a technician' },
  { to: '/services', label: 'Services' },
]

function navLinkClass(isActive: boolean) {
  return `rounded-full px-3 py-2 text-[13px] font-semibold transition-colors duration-150 ${
    isActive ? 'bg-ink text-white' : 'text-muted hover:bg-brand-100 hover:text-ink'
  }`
}

export function SiteHeader() {
  const { user, isAuthenticated, logout } = useAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const links: { to: string; label: string; end?: boolean }[] = [
    { to: '/', label: 'Home', end: true },
    ...(user?.role === 'admin' ? [] : publicLinks),
    ...(user ? roleLinks[user.role] : []),
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-brand-50/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="HireATech home">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[15px] font-black text-white">
            H
          </span>
          <span className="text-[19px] font-extrabold tracking-[-0.04em] text-ink">
            HireATech
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end ?? false}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                to={ROLE_HOME[user.role]}
                className="max-w-44 truncate text-[13px] font-semibold text-muted transition-colors hover:text-ink"
              >
                {user.full_name}
              </Link>
              <Link to="/account" className="btn-secondary min-h-9 px-4 py-1.5 text-[13px]">
                Account
              </Link>
              <button
                type="button"
                className="btn-ghost min-h-9 px-4 py-1.5 text-[13px]"
                onClick={() => void logout()}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost min-h-9 px-4 py-1.5 text-[13px]">
                Log in
              </Link>
              <Link to="/register" className="btn-primary min-h-9 px-4 py-1.5 text-[13px]">
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink lg:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
        </button>
      </div>

      {menuOpen ? (
        <div className="border-t border-line bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav className="grid gap-1" aria-label="Mobile">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end ?? false}
                className={({ isActive }) =>
                  `flex min-h-12 items-center rounded-2xl px-4 text-[15px] font-semibold ${
                    isActive ? 'bg-ink text-white' : 'text-brand-700 hover:bg-brand-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 grid gap-2 border-t border-line pt-4">
            {isAuthenticated && user ? (
              <>
                <Link to="/account" className="btn-secondary">
                  Account settings
                </Link>
                <button type="button" className="btn-ghost" onClick={() => void logout()}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  )
}
