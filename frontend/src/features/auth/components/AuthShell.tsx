import type { ReactNode } from 'react'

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
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-brand-950">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-brand-600">{subtitle}</p> : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <div className="mt-4 text-center text-sm text-brand-600">{footer}</div> : null}
    </div>
  )
}
