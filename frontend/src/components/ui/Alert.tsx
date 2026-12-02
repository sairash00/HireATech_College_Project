import type { ReactNode } from 'react'

type AlertTone = 'error' | 'success' | 'info' | 'warning'

const toneClasses: Record<AlertTone, string> = {
  error: 'bg-red-50 text-red-800 border-red-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  info: 'bg-brand-50 text-brand-800 border-brand-200',
  warning: 'bg-amber-50 text-amber-900 border-amber-200',
}

export function Alert({
  tone = 'info',
  title,
  children,
}: {
  tone?: AlertTone
  title?: string
  children?: ReactNode
}) {
  return (
    <div className={`rounded-lg border px-4 py-3 text-sm ${toneClasses[tone]}`} role="alert">
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={title ? 'mt-1' : undefined}>{children}</div> : null}
    </div>
  )
}
