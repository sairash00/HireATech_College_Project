import type { ReactNode } from 'react'

/**
 * Compact metric card used by the customer, technician and admin dashboards.
 * `tint` is one of the pastel theme colours and colours only the icon chip.
 */
export function StatCard({
  label,
  value,
  hint,
  icon,
  tint = 'bg-brand-100',
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  tint?: string
}) {
  return (
    <div className="card flex flex-col justify-between gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-500">
          {label}
        </p>
        {icon ? (
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${tint} text-ink`}>
            {icon}
          </span>
        ) : null}
      </div>
      <div>
        <p className="text-[1.75rem] font-extrabold leading-none tracking-[-0.04em] text-ink">
          {value}
        </p>
        {hint ? <div className="mt-2 text-xs text-brand-500">{hint}</div> : null}
      </div>
    </div>
  )
}
