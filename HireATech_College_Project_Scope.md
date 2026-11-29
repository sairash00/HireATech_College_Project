# HireATech — College Project Scope (Prototype)

## Project purpose
HireATech is a small-scale prototype of a startup marketplace that connects customers in Birtamod, Jhapa with local home-service technicians (plumbers, electricians, handymen, etc.). The college version demonstrates the core marketplace workflow and DBMS concepts. It is not the full startup product.

## College prototype stack
- Frontend: React
- Backend: Node.js + Express
- Database: MySQL (or MariaDB), using plain SQL
- Database access: SQL queries written directly; no ORM
- Authentication: password hashing + session/JWT approach (choose and document one before implementation)

The startup may use any tools, framework, database, or architecture later. This stack is for the college prototype only.

## Roles
1. Customer: browse services/technicians, book, track/cancel eligible bookings, review completed work.
2. Technician: register, await admin approval, manage profile/services/prices/schedule, respond to bookings, update job status.
3. Admin: approve/reject technicians; manage users, categories, services, bookings, and basic platform data.

## Features to implement (college scope)

### 1. Authentication and authorization
- Customer and technician signup/login/logout
- Admin login (admin account seeded/created privately; no public admin signup)
- Passwords stored as hashes, never plaintext
- Role-protected routes and backend endpoints
- Users edit their allowed account/profile fields

### 2. Technician onboarding and approval
- Technician submits profile and registration
- New technician status starts Pending
- Admin can approve or reject
- Only approved technicians appear in customer search/browse
- Admin can suspend an approved technician (optional if time allows)

### 3. Categories and predefined services
- Admin CRUD for categories
- Admin CRUD for predefined services within categories
- Technicians choose up to 3 categories and select services offered from the predefined catalog
- Technician cannot create arbitrary service names
- Service price is set per technician-service offering

### 4. Technician profile and offering
- Public profile: name, short bio, area, categories, services, prices, visit charge, average rating, schedule
- Technician can edit permitted profile details
- Technician can update price for each offered service and visit charge
- Technician sets weekly working days and time slots

### 5. Customer discovery
- Search services/keywords (basic keyword search is required)
- Browse categories and services
- View matching approved technicians
- Basic filters: category/service, area, price (optional based on time)
- Show service price, visit charge, and rating

### 6. Booking workflow
- Customer chooses technician, service, date, and time slot
- Display estimate = service price + visit charge
- Create booking as Pending
- Technician can Accept or Reject
- Booking progresses: Pending -> Accepted -> In Progress -> Completed
- Other terminal/alternative statuses: Rejected, Cancelled, Expired
- Customer can cancel only under defined rules
- Prevent double-booking for a technician/date/slot using database-safe logic (transaction and suitable uniqueness/locking strategy)
- Technician response timeout: 2 minutes per current requirement; expiration should release the slot. Make timeout implementation a configurable setting and decide how it is processed (scheduled worker or checked on access).
- Payment is directly between customer and technician; no online payment or platform commission.

### 7. Reviews and ratings
- Customer can review only a completed booking they own
- One review per booking
- Rating is 1–5 and comment is optional
- Reviews are immutable in prototype (no edit feature)
- Average technician rating is calculated from reviews

### 8. Dashboards
Customer dashboard:
- List own bookings
- View booking details/status
- Cancel eligible booking
- Review completed bookings
- Edit own account

Technician dashboard:
- View pending requests and respond
- View upcoming and active bookings
- Update allowed booking status
- View completed-job count and average rating
- Manage profile, services, prices, schedule

Admin dashboard:
- Counts of customers, technicians, bookings
- Booking counts by status
- Approve/reject/suspend technicians
- Manage users, categories, predefined services
- View/cancel bookings (admin cancellation should be logged or have a reason if implemented)

### 9. Areas / locality
- Use a fixed list of Birtamod-area localities for signup/profile/search (list to be finalized)
- No GPS/maps/location tracking in the college prototype

## Backend modules / API functionality

### Auth
- Register customer
- Register technician
- Login
- Logout
- Get current user
- Update account/profile

### Admin
- List users and technicians
- Approve/reject/suspend technician
- Create/update/delete category
- Create/update/delete predefined service
- List/manage bookings
- Basic statistics

### Catalog
- List categories
- List services by category
- Search service/technician
- View technician profile and offered services

### Technician
- Update profile
- Select categories/services
- Set service prices and visit charge
- Set weekly schedule
- List booking requests
- Accept/reject request
- Update job status

### Customer
- Browse/search
- Create booking
- List own bookings and booking detail
- Cancel booking if allowed
- Create review after completed booking

## Proposed database schema (initial plan; finalize ERD before SQL)

1. `users`
   - `user_id` PK
   - `full_name`
   - `email` UNIQUE
   - `phone` UNIQUE (if required)
   - `password_hash`
   - `role` (customer/technician/admin)
   - `area_id` FK
   - `account_status`
   - `created_at`

2. `areas`
   - `area_id` PK
   - `area_name` UNIQUE
   - `is_active`

3. `technician_profiles`
   - `technician_id` PK/FK -> users.user_id
   - `bio`
   - `visit_charge`
   - `approval_status` (pending/approved/rejected/suspended)
   - `approved_by` FK -> users.user_id (nullable)
   - `approved_at` (nullable)

4. `categories`
   - `category_id` PK
   - `category_name` UNIQUE
   - `description`
   - `is_active`

5. `services`
   - `service_id` PK
   - `category_id` FK -> categories.category_id
   - `service_name`
   - `description`
   - `is_active`
   - UNIQUE(category_id, service_name)

6. `technician_categories` (junction table)
   - `technician_id` FK -> technician_profiles.technician_id
   - `category_id` FK -> categories.category_id
   - composite PK (technician_id, category_id)
   - Enforce maximum 3 selected categories in backend logic (and/or trigger if required)

7. `technician_services`
   - `technician_service_id` PK
   - `technician_id` FK -> technician_profiles.technician_id
   - `service_id` FK -> services.service_id
   - `price`
   - `is_active`
   - UNIQUE(technician_id, service_id)

8. `technician_schedules`
   - `schedule_id` PK
   - `technician_id` FK -> technician_profiles.technician_id
   - `day_of_week`
   - `slot` (morning/noon/evening/night)
   - `is_available`
   - UNIQUE(technician_id, day_of_week, slot)

9. `bookings`
   - `booking_id` PK
   - `customer_id` FK -> users.user_id
   - `technician_id` FK -> technician_profiles.technician_id
   - `technician_service_id` FK -> technician_services.technician_service_id
   - `booking_date`
   - `slot`
   - `service_price_snapshot`
   - `visit_charge_snapshot`
   - `estimated_total`
   - `status` (pending/accepted/in_progress/completed/rejected/cancelled/expired)
   - `customer_note` (nullable)
   - `created_at`
   - `responded_at` (nullable)
   - `completed_at` (nullable)
   - Add safe double-booking protection for technician/date/slot. Confirm policy for whether rejected/cancelled/expired bookings free the slot; implement a database-safe strategy.

10. `reviews`
   - `review_id` PK
   - `booking_id` FK -> bookings.booking_id UNIQUE (one review per booking)
   - `customer_id` FK -> users.user_id
   - `technician_id` FK -> technician_profiles.technician_id
   - `rating` CHECK 1 through 5
   - `comment` (nullable)
   - `created_at`

11. `platform_settings` (optional but recommended)
   - `setting_key` PK
   - `setting_value`
   - Example: technician booking-response timeout in seconds

12. `booking_status_history` (recommended for auditability)
   - `history_id` PK
   - `booking_id` FK
   - `changed_by` FK -> users.user_id
   - `old_status`
   - `new_status`
   - `changed_at`
   - `reason` (nullable)

Schema notes:
- This is a proposed table list, not finalized SQL.
- Confirm whether customer and technician account/profile fields should be split into additional tables.
- Normalize the schema and review relationship cardinalities before writing CREATE TABLE statements.
- Preserve service and visit-charge snapshots on bookings so historical booking totals do not change when a technician updates prices.
- For double booking, do not rely only on a frontend availability check; use a database-safe transaction/constraint strategy.
- Direct SQL must be parameterized in the backend; never concatenate user input into SQL strings.

## DBMS concepts to demonstrate
- Primary keys and foreign keys
- UNIQUE, NOT NULL, CHECK and other constraints
- One-to-many and many-to-many relationships
- Junction tables
- Normalization
- JOIN queries
- GROUP BY and aggregate functions (counts, averages)
- Transactions
- Indexes
- CRUD
- Views (optional)
- Triggers or stored procedures (only if useful and understood; not required just for decoration)

## Out of scope for college prototype
- Online payment gateway
- Platform commission
- In-app chat
- GPS, maps, or live tracking
- Multi-city expansion
- Job bidding
- Native mobile app
- Advanced phonetic/typo-tolerant search (basic search first)
- Automated marketing/customer acquisition
- Full startup-grade monitoring, scaling and deployment

## Startup version — later, not part of college implementation
Potential later enhancements:
- Real technician verification and trust/safety workflows
- Customer notifications (email/SMS/push/WhatsApp, based on feasibility and consent)
- Stronger cancellation/refund/payment policies if payments are introduced
- Better search and ranking
- Availability/booking concurrency hardening
- Analytics and operational tools
- Support/dispute handling
- Privacy/security review and production infrastructure
- Expand to more areas after validating demand

## Implementation roadmap
1. Requirements and feature freeze: clarify cancellations, notification decision, timeout behavior, areas, categories/services.
2. Learn database basics using HireATech examples: entities, attributes, keys, relationships.
3. ER diagram.
4. Relational schema and normalization.
5. Write SQL DDL to create tables, keys, constraints, indexes.
6. Seed categories, services, areas and demo users.
7. Test SQL queries: search, joins, dashboards, reports.
8. Backend setup and SQL connection.
9. Authentication and role authorization.
10. Technician onboarding, approval and profile/service/schedule management.
11. Customer search and browsing.
12. Booking transaction and status workflow, including concurrency/double-booking tests.
13. Reviews and ratings.
14. Dashboards and admin management.
15. Frontend pages and API integration (may be developed alongside backend once API contracts are stable).
16. Testing, bug fixing, demo data, report, ERD/schema documentation, screenshots and viva preparation.

## Open decisions to settle before schema freeze
- Customer notifications: current specification excludes them, but prior discussion mentioned customer notification. Decide whether prototype has in-app status updates only or notifications.
- Cancellation permissions and timing for each status.
- Final categories and 10 services per category (if that remains the requirement).
- Final Birtamod locality list.
- Two-minute technician response timeout: confirm; choose reliable expiration mechanism.
- Whether admin can suspend users and what actions are allowed on suspended accounts.
- Final booking slot definitions and timezone handling.
- Whether a technician can have only one booking per slot and how cancelled/rejected/expired bookings release slots.

## Definition of done for college
- All core role flows work from UI to backend to SQL database.
- Database has documented ERD and relational schema.
- SQL is written directly and parameterized safely.
- Customer can find an approved technician and create a booking.
- Technician can respond and progress the job.
- Double booking is prevented.
- Customer can review only a completed booking.
- Admin can approve technicians and manage catalog/users/bookings.
- Tests and demo accounts/data exist.
- Team can explain the schema, constraints, joins, transactions and core backend decisions.
