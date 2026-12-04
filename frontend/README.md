# HireATech — Frontend

React 19 + TypeScript + Vite + Tailwind CSS 4 web app for the HireATech
home-services marketplace.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`, so the browser
only sees one origin and the `httpOnly` session cookie (`hat_session`) works
without any CORS setup. **The backend must be running** (see
[`../backend/`](../backend/)):

```bash
cd ../backend && npm run dev
```

## Demo accounts

The seed creates one admin, eleven technicians and eleven customers. Every
technician except the two newest has an approved profile, services, a weekly
schedule and real reviews; the two newest sit in the admin approval queue.

| Role | Emails | Password |
|---|---|---|
| Admin | `admin@hireatech.local` | `Admin@123` |
| Technician | `tech@hireatech.local`, `tech1…tech10@hireatech.local` | `Tech@123` |
| Customer | `customer@hireatech.local`, `customer1…customer10@hireatech.local` | `Customer@123` |

The login screen has one-click buttons for the three primary accounts and a
hint listing the numbered ones. `tech9` and `tech10` are pending approval, so
they are ideal for demonstrating the admin approval flow.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | start the dev server on :5173 |
| `npm run build` | type-check (`tsc -b`) and build to `dist/` |
| `npm run typecheck` | type-check only |
| `npm run lint` | run oxlint |
| `npm run preview` | serve the production build locally |

## Folder layout

```
src/
├── main.tsx                 # React root: BrowserRouter + AuthProvider
├── App.tsx                  # all routes
├── index.css                # Tailwind theme + shared component classes
├── lib/
│   ├── api.ts               # axios client, error normalisation, envelope types
│   └── format.ts            # money / date / slot / weekday helpers
├── types/common.ts          # shared types (roles, areas, pagination)
├── hooks/useAreas.ts        # cached area list
├── components/
│   ├── layout/              # header, footer, page shell
│   └── ui/                  # Alert, FormField, Spinner, EmptyState, Pagination, StatusBadge
├── features/                # one folder per backend module
│   └── auth/                # types, api, AuthContext, route guards, pages
└── pages/                   # route-level pages (home, 404)
```

Each feature folder follows the same shape:

```
features/<module>/
├── types.ts     # the exact response shapes the backend returns
├── api.ts       # one function per endpoint
├── AuthContext.tsx (or a similar provider) — shared state for the module
└── pages/       # the screens
```

## Design system

The UI uses one warm, minimal system (Linear / Stripe / Airbnb style) rather
than a component library.

| Token | Value | Use |
|---|---|---|
| page background | `#FCF8F4` | every screen |
| surface | `#FFFFFF` | cards and inputs |
| surface-alt | `#EFE8E3` | quiet sections and chips |
| ink | `#0B0B0B` | headings, primary text, dark panels |
| muted | `#5E5A57` | body and secondary text |
| border | `#E8E1DB` | 1px hairlines |
| accent | `#FF5A0A` | the single CTA / highlighted word per screen |
| pastels | peach `#FBDDBF`, sky `#C9E4EA`, sage `#D5E6CF` | icon chips only |

- **Type:** Inter Tight (700–800, tight tracking) for headings, Inter for body.
- **Shape:** 24–28px rounded cards, pill buttons and inputs, hairline borders,
  no decorative gradients or heavy shadows.
- **Classes:** `.page`, `.page-heading`, `.eyebrow`, `.card`, `.btn-primary`,
  `.btn-secondary`, `.btn-ghost`, `.input`, `.label`, `.badge` in
  `src/index.css`.
- **Components:** `components/ui/StatCard.tsx` is the dashboard metric card;
  the rest of `components/ui/` holds alerts, badges, fields, pagination,
  spinners and empty states.
- Old `brand-*` utilities are remapped to the warm neutral scale, so new
  screens should prefer the semantic names (`text-ink`, `text-muted`,
  `border-line`, `bg-accent`) but either works.

## Modules

| Module | Status |
|---|---|
| Auth — login, register, email verification, password reset, account settings | ✅ done |
| Catalog — browse, fuzzy search, filters, technician profile, services, public reviews | ✅ done |
| Customer — booking, tracking, cancellation, reviews | ✅ done |
| Technician — dashboard, jobs, profile, services, schedule | ✅ done |
| Admin — approvals, users, catalog CRUD, bookings, stats | ✅ done |

### Module 2 — catalog

| Route | Screen |
|---|---|
| `/browse` | Search (`q`) + filters (category, service, area, min/max price), result cards with the fuzzy-match explanation, pagination. Every filter lives in the URL, so a search can be shared or bookmarked. |
| `/technicians/:technicianId` | Public profile: categories, services with prices and the estimate (service + visit charge), weekly availability grid, reviews with pagination. |
| `/services` | The predefined service catalog: categories on the left, the services inside the selected category on the right, with a link into a filtered technician search. |

The public review list lives in `src/features/reviews/` because it is its own
backend module (`GET /api/reviews/technician/:id`).

### Module 3 — customer bookings

| Route | Screen |
|---|---|
| `/book/new` | Booking form: service, date, time slot, note and a live estimate. The available slots come from the technician's weekly schedule, so unavailable day/slot combinations cannot be picked. |
| `/dashboard` | "My bookings" — status filters (in the URL), one card per booking, pagination. |
| `/bookings/:bookingId` | Booking detail: the price snapshot, the status-history timeline, the technician contact (revealed once accepted), cancel, and the review form for completed jobs. |

The book button on a technician profile links straight into the form:
`/book/new?technician_id=2&technician_service_id=1`.

### A note on dates

The platform runs on Birtamod time (`Asia/Kathmandu`). The API returns
`booking_date` as a plain `YYYY-MM-DD` string, and the frontend renders every
timestamp in the platform timezone — so a browser outside Nepal still shows
the correct local day. Calendar maths (`addDays`, `isoWeekdayOfDate`) runs in
UTC on the date strings themselves, so it can never drift.

### Module 4 — technician dashboard

| Route | Screen |
|---|---|
| `/technician` | Dashboard: stats (pending, active, completed, rating), incoming requests and shortcuts. |
| `/technician/jobs` | Every job with a status filter; accept/reject pending requests, start an accepted job, mark it completed, cancel it. |
| `/technician/profile` | Read-only account block, editable bio + visit charge, and the category selector (max 3). |
| `/technician/services` | The offerings: add a service from your categories with a price, edit a price, stop/restart an offering. Inactive offerings are kept for old bookings. |
| `/technician/schedule` | The 7 × 4 weekly grid (days × morning/noon/evening/night), saved as a whole. |

The technician nav links live in `SiteHeader.tsx`; the pages are in
`src/features/technician/`.

A technician whose `approval_status` is not `approved` sees a persistent
notice on every technician screen (`ApprovalNotice`). Email verification via
OTP only proves the address and allows sign-in; an administrator must still
approve the account before it appears in customer search and can accept
bookings.

### Module 5 — admin dashboard

| Route | Screen |
|---|---|
| `/admin` | Platform stats (users by role, technicians by approval, bookings by status, reviews, completed jobs/value), the pending-approval queue and shortcuts. |
| `/admin/users` | Search (`q`) + role/status filters, pagination, and an inline account-status select (active / suspended / deactivated). |
| `/admin/technicians` | Search + approval filter; each card shows area, phone, visit charge, service/completed counts, bio, and Approve / Reject / Suspend. |
| `/admin/categories` | Create a category, rename/edit one inline, deactivate or reactivate it. Deactivation also deactivates its services. |
| `/admin/services` | Create a service in a category, edit name/description/category inline, deactivate or reactivate it. Filter the list by category (in the URL). |
| `/admin/bookings` | Status tabs, technician/customer id and date-range filters, pagination, and an administrative cancel with a required reason. |

The admin endpoints are all under `src/features/admin/` (`types.ts`, `api.ts`,
`pages/`). There is **no area management** in the backend, so the admin module
does not expose one. Categories and services are never hard-deleted — the
delete endpoints are soft deactivations so old bookings keep their references.
`GET /api/admin/stats` returns counts as numbers but `average_rating` and
`completed_value` as strings; the UI formats them accordingly.

## Auth model

The backend uses server-side sessions in an `httpOnly` cookie, so:

- there is **no token in JavaScript** — never try to read `document.cookie`;
- the signed-in user is restored on start-up with `GET /api/auth/me`;
- every request is sent with `credentials: 'include'` (axios is configured with
  `withCredentials: true`);
- `401` means the session is gone → send the visitor to `/login`;
  `403` means the role or the verification state is wrong.
