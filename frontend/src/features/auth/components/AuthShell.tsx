import type { ReactNode } from 'react'
import { BadgeCheck, Lock, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

/** Shared frame for the sign-in / sign-up / recovery pages. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="mx-auto grid w-full max-w-[1100px] gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch lg:px-8 lg:py-12">
      <div className="flex flex-col justify-center">
        <div className="card p-6 sm:p-8">
          <h1 className="text-3xl leading-none sm:text-4xl">{title}</h1>
          {subtitle ? (
            <p className="mt-3 max-w-[48ch] text-sm leading-6 text-muted">{subtitle}</p>
          ) : null}
          <div className="mt-6">{children}</div>
        </div>
        {footer ? (
          <div className="mt-4 text-center text-sm text-muted">{footer}</div>
        ) : null}
      </div>

      <aside className="relative hidden min-h-[560px] overflow-hidden rounded-[28px] bg-ink lg:block">
        <img
          src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80"
          alt="A home-service professional at work"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-ink/45" />
        <div className="relative flex h-full flex-col justify-between p-8 text-white">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-[15px] font-black text-white">
              H
            </span>
            <span className="text-[19px] font-extrabold tracking-[-0.04em]">HireATech</span>
          </Link>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/50">
              Home services, without the runaround
            </p>
            <p className="mt-3 max-w-[24ch] text-3xl font-extrabold leading-[1.08] tracking-[-0.04em]">
              Local help you can actually verify.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-white/75">
              <li className="flex items-center gap-2.5">
                <BadgeCheck size={17} strokeWidth={1.8} className="text-accent" />
                Email-verified accounts
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck size={17} strokeWidth={1.8} className="text-accent" />
                Admin-approved technicians
              </li>
              <li className="flex items-center gap-2.5">
                <Lock size={17} strokeWidth={1.8} className="text-accent" />
                Contact details stay private until accepted
              </li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  )
}
