import {
  AirVent,
  Anvil,
  ArrowRight,
  BadgeCheck,
  Bug,
  CalendarCheck,
  Grid3x3,
  Hammer,
  Lock,
  Paintbrush,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trees,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { ROLE_HOME } from '../types/common'

const categories = [
  { name: 'Plumbing', icon: Wrench, tint: 'bg-sky', search: 'Plumbing' },
  { name: 'Electrical', icon: Zap, tint: 'bg-peach', search: 'Electrical' },
  { name: 'Carpentry', icon: Hammer, tint: 'bg-sage', search: 'Carpentry' },
  { name: 'Cleaning', icon: Sparkles, tint: 'bg-sky', search: 'Cleaning' },
  { name: 'Painting', icon: Paintbrush, tint: 'bg-peach', search: 'Painting' },
  { name: 'Appliance repair', icon: BadgeCheck, tint: 'bg-sage', search: 'Appliance' },
  { name: 'AC & cooling', icon: AirVent, tint: 'bg-sky', search: 'AC & Cooling' },
  { name: 'Pest control', icon: Bug, tint: 'bg-sage', search: 'Pest' },
  { name: 'Tiling & masonry', icon: Grid3x3, tint: 'bg-peach', search: 'Masonry' },
  { name: 'Welding & metal', icon: Anvil, tint: 'bg-sky', search: 'Welding' },
  { name: 'Gardening', icon: Trees, tint: 'bg-sage', search: 'Gardening' },
  { name: 'Moving & shifting', icon: Truck, tint: 'bg-peach', search: 'Moving' },
]

const steps = [
  {
    icon: Search,
    title: 'Search',
    body: 'Find an approved technician by service, area and price — even with a typo.',
  },
  {
    icon: Star,
    title: 'Compare',
    body: 'Check prices, visit charge, weekly availability and real customer ratings.',
  },
  {
    icon: CalendarCheck,
    title: 'Book',
    body: 'Pick a date and time slot. The request stays pending until the technician accepts.',
  },
  {
    icon: ShieldCheck,
    title: 'Rate',
    body: 'After the job is completed, leave a review that helps the next customer.',
  },
]

export function HomePage() {
  const { user } = useAuth()

  return (
    <div>
      <section className="mx-auto w-full max-w-[1200px] px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
        <div className="grid items-stretch gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center py-4 lg:py-10">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Birtamod · Jhapa
            </span>

            <h1 className="mt-5 max-w-[13ch] text-[2.6rem] leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[4.1rem]">
              Trusted local technicians,{' '}
              <span className="text-accent">booked in minutes.</span>
            </h1>

            <p className="mt-5 max-w-[56ch] text-[15px] leading-7 text-muted sm:text-base">
              Plumbers, electricians, carpenters, cleaners, appliance and AC technicians,
              painters, gardeners, movers and more around Birtamod. Compare prices and
              reviews, then book a slot that suits you.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/browse" className="btn-primary">
                Browse technicians
                <ArrowRight size={18} strokeWidth={1.8} />
              </Link>
              <Link to="/services" className="btn-secondary">
                See all services
              </Link>
              {user ? (
                <Link
                  to={ROLE_HOME[user.role]}
                  className="text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 transition hover:decoration-accent"
                >
                  Go to my dashboard
                </Link>
              ) : null}
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-medium text-brand-500">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck size={16} strokeWidth={1.8} className="text-ink" />
                Email-verified accounts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={16} strokeWidth={1.8} className="text-ink" />
                Admin-approved pros
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={16} strokeWidth={1.8} className="text-ink" />
                Private until accepted
              </span>
            </div>
          </div>

          <div className="relative min-h-[360px] overflow-hidden rounded-[28px] bg-brand-100 sm:min-h-[440px] lg:min-h-0">
            <img
              src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1400&q=80"
              alt="A local technician at work"
              className="absolute inset-0 h-full w-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
              <div className="rounded-2xl border border-white/40 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-500">
                  Approved technicians
                </p>
                <p className="mt-0.5 text-sm font-semibold text-ink">
                  Checked by the HireATech admin
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white">
                <Star size={15} fill="#FF5A0A" stroke="#FF5A0A" />
                Real customer reviews
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-brand-100/60">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Popular services</p>
              <h2 className="mt-2 text-3xl sm:text-4xl">What do you need help with?</h2>
            </div>
            <Link
              to="/services"
              className="text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent"
            >
              Browse the full catalog
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((category) => {
              const Icon = category.icon
              return (
                <Link
                  key={category.name}
                  to={`/browse?q=${encodeURIComponent(category.search)}`}
                  className={`card-hover group flex min-h-40 flex-col justify-between rounded-3xl border-0 ${category.tint} p-4`}
                >
                  <Icon size={24} strokeWidth={1.6} className="text-ink" />
                  <div className="flex items-end justify-between gap-2">
                    <span className="text-sm font-bold leading-tight text-ink">
                      {category.name}
                    </span>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/70 text-ink transition group-hover:bg-ink group-hover:text-white">
                      <ArrowRight size={15} strokeWidth={1.8} />
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">How it works</p>
            <h2 className="mt-2 max-w-[20ch] text-3xl sm:text-4xl">
              From search to a finished job.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-muted">
            No phone calls, no price haggling. The request is free and you only pay the
            technician directly after the work is done.
          </p>
        </div>

        <ol className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <li key={step.title} className="card p-5">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-ink">
                    <Icon size={19} strokeWidth={1.7} />
                  </span>
                  <span className="text-sm font-bold text-brand-300">0{index + 1}</span>
                </div>
                <h3 className="mt-6 text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{step.body}</p>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-[1200px] px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
        <div className="grid overflow-hidden rounded-[28px] bg-ink text-white lg:grid-cols-[1.1fr_0.9fr]">
          <div className="p-7 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">
              Built for trust
            </p>
            <h2 className="mt-3 max-w-[18ch] text-3xl text-white sm:text-4xl">
              Only approved technicians make it to search.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/60">
              Every account verifies its email. Technicians then wait for an administrator
              to review and approve them before customers can find them or book their
              services.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/browse" className="btn-primary">
                Find a technician
                <ArrowRight size={18} strokeWidth={1.8} />
              </Link>
              {user ? (
                <Link
                  to={ROLE_HOME[user.role]}
                  className="btn border border-white/20 bg-transparent text-white hover:bg-white/10"
                >
                  My dashboard
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="btn border border-white/20 bg-transparent text-white hover:bg-white/10"
                >
                  Create an account
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-px bg-white/10">
            {[
              { value: '61', label: 'Predefined services' },
              { value: '12', label: 'Service categories' },
              { value: '4', label: 'Time slots per day' },
              { value: '0', label: 'Online payment needed' },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col justify-center bg-ink p-6 sm:p-8">
                <p className="text-4xl font-extrabold tracking-[-0.04em] text-white">
                  {stat.value}
                </p>
                <p className="mt-2 text-xs font-medium uppercase tracking-[0.12em] text-white/40">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
