import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="page flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Page not found</h1>
      <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <Link to="/" className="btn-primary mt-6">
        Back to home
      </Link>
    </div>
  )
}
