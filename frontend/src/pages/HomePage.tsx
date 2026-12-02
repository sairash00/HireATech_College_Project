import { Link } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { ROLE_HOME } from '../types/common'

export function HomePage() {
  const { user } = useAuth()

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <section className="grid gap-8 lg:grid-cols-2 lg:items-center">
        <div>
          <span className="badge bg-amber-100 text-amber-900">Birtamod · Jhapa</span>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight text-brand-950 sm:text-5xl">
            Trusted local technicians,
            <span className="text-brand-600"> booked in minutes.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-brand-700">
            HireATech connects you with plumbers, electricians, carpenters, cleaners,
            appliance repair experts and painters around Birtamod. Search, compare prices
            and reviews, then book a slot that suits you.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/browse" className="btn-primary">
              Browse technicians
            </Link>
            <Link to="/services" className="btn-secondary">
              See all services
            </Link>
            {user ? (
              <Link to={ROLE_HOME[user.role]} className="btn-secondary">
                Go to my dashboard
              </Link>
            ) : (
              <Link to="/register" className="btn-secondary">
                Create an account
              </Link>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-bold">How it works</h2>
          <ol className="mt-4 space-y-4">
            {[
              {
                title: 'Search',
                body: 'Find an approved technician by service, category, area and price — even with a typo.',
              },
              {
                title: 'Compare',
                body: 'Check the visit charge, service prices, weekly availability and average rating.',
              },
              {
                title: 'Book',
                body: 'Pick a date and a time slot. The request stays pending until the technician accepts.',
              },
              {
                title: 'Rate',
                body: 'Once the job is completed, leave a review that is visible on the technician profile.',
              },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {index + 1}
                </span>
                <div>
                  <p className="font-semibold text-brand-900">{step.title}</p>
                  <p className="text-sm text-brand-600">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        {[
          { title: 'Verified accounts', body: 'Every account confirms its email address before it can sign in.' },
          { title: 'Approved technicians', body: 'Only technicians approved by the admin appear in search results.' },
          { title: 'Private by default', body: 'Phone numbers and landmarks are shared only after a booking is accepted.' },
        ].map((item) => (
          <div key={item.title} className="card p-5">
            <h3 className="font-bold text-brand-900">{item.title}</h3>
            <p className="mt-1 text-sm text-brand-600">{item.body}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
