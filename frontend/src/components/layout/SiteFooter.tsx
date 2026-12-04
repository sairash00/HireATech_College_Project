import { Link } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'
import { ROLE_HOME } from '../../types/common'

export function SiteFooter() {
  const { user, isAuthenticated } = useAuth()

  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-[15px] font-black text-white">
                H
              </span>
              <span className="text-[19px] font-extrabold tracking-[-0.04em]">HireATech</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/60">
              Home services in Birtamod, Jhapa. Search approved technicians, compare prices and
              book a time that works.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">
              Explore
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/browse" className="transition-colors hover:text-white">
                  Find a technician
                </Link>
              </li>
              <li>
                <Link to="/services" className="transition-colors hover:text-white">
                  All services
                </Link>
              </li>
              {isAuthenticated ? null : (
                <li>
                  <Link to="/register" className="transition-colors hover:text-white">
                    Create an account
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">
              Account
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              {isAuthenticated && user ? (
                <>
                  <li>
                    <Link to={ROLE_HOME[user.role]} className="transition-colors hover:text-white">
                      My dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/account" className="transition-colors hover:text-white">
                      Account settings
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="transition-colors hover:text-white">
                      Log in
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="transition-colors hover:text-white">
                      Create an account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">
              Local
            </p>
            <p className="mt-4 text-sm leading-6 text-white/70">
              Birtamod, Jhapa
              <br />
              Province 1, Nepal
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} HireATech. College prototype.</p>
          <p>No online payments — payment is made directly between customer and technician.</p>
        </div>
      </div>
    </footer>
  )
}
