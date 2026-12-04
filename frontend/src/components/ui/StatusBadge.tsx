import { titleCase } from '../../lib/format'

const statusStyles: Record<string, string> = {
  pending: 'bg-accent-soft text-[#a83c00]',
  accepted: 'bg-sky/70 text-[#22505a]',
  in_progress: 'bg-peach text-[#7a4416]',
  completed: 'bg-sage text-[#31552b]',
  rejected: 'bg-red-50 text-red-700',
  cancelled: 'bg-brand-100 text-brand-600',
  expired: 'bg-brand-100 text-brand-500',
  active: 'bg-sage text-[#31552b]',
  suspended: 'bg-red-50 text-red-700',
  deactivated: 'bg-brand-100 text-brand-500',
  approved: 'bg-sage text-[#31552b]',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`badge ${statusStyles[status] ?? 'bg-brand-100 text-brand-700'}`}
    >
      {titleCase(status)}
    </span>
  )
}
