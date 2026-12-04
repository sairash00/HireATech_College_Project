import type { ReactNode } from 'react'

type AlertTone = 'error' | 'success' | 'info' | 'warning'

const toneClasses: Record<AlertTone, string> = {
  error: 'bg-red-50 text-red-800 border-red-200',
  success: 'bg-sage/70 text-[#31552b] border-[#c3d9bd]',
  info: 'bg-accent-soft text-ink border-[#f6d4c2]',
  warning: 'bg-peach text-[#6b3a10] border-[#efcba7]',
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
    <div
      className={`rounded-2xl border px-4 py-3 text-sm leading-6 ${toneClasses[tone]}`}
      role="alert"
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={title ? 'mt-1' : undefined}>{children}</div> : null}
    </div>
  )
}
