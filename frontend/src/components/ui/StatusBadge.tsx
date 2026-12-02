import { titleCase } from '../../lib/format'

const statusStyles: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  accepted: 'bg-brand-50 text-brand-800 ring-1 ring-brand-200',
  in_progress: 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200',
  completed: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  rejected: 'bg-red-50 text-red-800 ring-1 ring-red-200',
  cancelled: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  expired: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
  active: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  suspended: 'bg-red-50 text-red-800 ring-1 ring-red-200',
  deactivated: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
  approved: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${statusStyles[status] ?? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200'}`}>
      {titleCase(status)}
    </span>
  )
}
