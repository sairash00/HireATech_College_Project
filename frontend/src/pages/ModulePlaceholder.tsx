/**
 * Placeholder used for the modules that are built in the next steps
 * (catalog, customer bookings, technician dashboard, admin dashboard).
 */
export function ModulePlaceholder({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <div className="card p-8 text-center">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-brand-600">{description}</p>
        <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-brand-400">
          Module under construction
        </p>
      </div>
    </div>
  )
}
