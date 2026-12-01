-- =============================================================================
-- HireATech — PostgreSQL schema (college prototype)
-- Run with: psql -U postgres -d hireatech -f database/schema.sql
-- Safe to re-run: drops all app tables first (development only).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- Extensions used by the search engine (context/TECHNICAL.md section 8):
--   pg_trgm       -> trigram similarity() / word_similarity() + GIN indexes
--   fuzzystrmatch -> soundex() / dmetaphone() phonetic matching
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;

DROP TABLE IF EXISTS otp_codes CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS booking_status_history CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS technician_schedules CASCADE;
DROP TABLE IF EXISTS technician_services CASCADE;
DROP TABLE IF EXISTS technician_categories CASCADE;
DROP TABLE IF EXISTS service_aliases CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS technician_profiles CASCADE;
DROP TABLE IF EXISTS platform_settings CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS areas CASCADE;

DROP VIEW IF EXISTS v_technician_ratings;

-- -----------------------------------------------------------------------------
-- Shared trigger: keep updated_at accurate without app code doing it everywhere
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 1. areas — fixed Birtamod locality list
-- -----------------------------------------------------------------------------
CREATE TABLE areas (
  area_id    SERIAL PRIMARY KEY,
  area_name  VARCHAR(100) NOT NULL UNIQUE,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE
);

-- -----------------------------------------------------------------------------
-- 2. users — customers, technicians and admins share one identity table
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  user_id        SERIAL PRIMARY KEY,
  full_name      VARCHAR(120) NOT NULL,
  email          VARCHAR(160) NOT NULL UNIQUE,
  phone          VARCHAR(20) UNIQUE,
  -- Free-text address hint ("near the durbar, blue house"). Revealed to the
  -- other party only once a booking is accepted (context/TECHNICAL.md §6).
  landmark       VARCHAR(200),
  password_hash  TEXT NOT NULL,
  role           VARCHAR(20) NOT NULL
                 CHECK (role IN ('customer', 'technician', 'admin')),
  area_id        INTEGER REFERENCES areas(area_id) ON DELETE SET NULL,
  account_status VARCHAR(20) NOT NULL DEFAULT 'active'
                 CHECK (account_status IN ('active', 'suspended', 'deactivated')),
  -- NULL until the user proves ownership of the email with a one-time code
  -- (context/TECHNICAL.md sections 4 and 5). Seeded demo accounts are verified.
  email_verified_at TIMESTAMPTZ,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0
                 CHECK (failed_login_attempts >= 0),
  locked_until   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_role ON users (role);
CREATE INDEX idx_users_area ON users (area_id);

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. technician_profiles — 1:1 extension of a technician user
-- -----------------------------------------------------------------------------
CREATE TABLE technician_profiles (
  technician_id   INTEGER PRIMARY KEY
                  REFERENCES users(user_id) ON DELETE CASCADE,
  bio             TEXT,
  visit_charge    NUMERIC(10, 2) NOT NULL DEFAULT 0
                  CHECK (visit_charge >= 0),
  approval_status VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (approval_status IN ('pending', 'approved', 'rejected', 'suspended')),
  approved_by     INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  approved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_technician_profiles_status ON technician_profiles (approval_status);

CREATE TRIGGER trg_technician_profiles_updated_at
BEFORE UPDATE ON technician_profiles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. categories — admin-managed service catalog
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
  category_id   SERIAL PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE,
  description   TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_categories_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. services — predefined services inside a category
--    Technicians cannot invent arbitrary service names.
-- -----------------------------------------------------------------------------
CREATE TABLE services (
  service_id   SERIAL PRIMARY KEY,
  category_id  INTEGER NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
  service_name VARCHAR(120) NOT NULL,
  description  TEXT,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (category_id, service_name)
);

CREATE INDEX idx_services_category ON services (category_id);

CREATE TRIGGER trg_services_updated_at
BEFORE UPDATE ON services
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. service_aliases — alternative names customers type instead of the
--    official service name ("faucet fitting" -> "Bathroom Fitting Installation").
--    Searched with the same keyword / trigram / phonetic rules as service names.
-- -----------------------------------------------------------------------------
CREATE TABLE service_aliases (
  alias_id   SERIAL PRIMARY KEY,
  service_id INTEGER NOT NULL REFERENCES services(service_id) ON DELETE CASCADE,
  alias      VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (service_id, alias)
);

CREATE INDEX idx_service_aliases_service ON service_aliases (service_id);

-- Trigram indexes back the typo-tolerant search (similarity / ILIKE %term%).
CREATE INDEX idx_services_name_trgm
  ON services USING GIN (service_name gin_trgm_ops);

CREATE INDEX idx_service_aliases_alias_trgm
  ON service_aliases USING GIN (alias gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- 7. technician_categories — M:N junction, max 3 enforced in backend logic
-- -----------------------------------------------------------------------------
CREATE TABLE technician_categories (
  technician_id INTEGER NOT NULL
                REFERENCES technician_profiles(technician_id) ON DELETE CASCADE,
  category_id   INTEGER NOT NULL
                REFERENCES categories(category_id) ON DELETE CASCADE,
  PRIMARY KEY (technician_id, category_id)
);

CREATE INDEX idx_technician_categories_category ON technician_categories (category_id);

-- -----------------------------------------------------------------------------
-- 8. technician_services — M:N junction with per-technician price
-- -----------------------------------------------------------------------------
CREATE TABLE technician_services (
  technician_service_id SERIAL PRIMARY KEY,
  technician_id         INTEGER NOT NULL
                        REFERENCES technician_profiles(technician_id) ON DELETE CASCADE,
  service_id            INTEGER NOT NULL
                        REFERENCES services(service_id) ON DELETE RESTRICT,
  price                 NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  is_active             BOOLEAN NOT NULL DEFAULT TRUE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (technician_id, service_id)
);

CREATE INDEX idx_technician_services_service ON technician_services (service_id);
CREATE INDEX idx_technician_services_technician ON technician_services (technician_id);

CREATE TRIGGER trg_technician_services_updated_at
BEFORE UPDATE ON technician_services
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. technician_schedules — weekly availability grid
--    day_of_week: 1 = Monday ... 7 = Sunday (ISO)
-- -----------------------------------------------------------------------------
CREATE TABLE technician_schedules (
  schedule_id  SERIAL PRIMARY KEY,
  technician_id INTEGER NOT NULL
               REFERENCES technician_profiles(technician_id) ON DELETE CASCADE,
  day_of_week  SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  slot         VARCHAR(10) NOT NULL
               CHECK (slot IN ('morning', 'noon', 'evening', 'night')),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (technician_id, day_of_week, slot)
);

-- -----------------------------------------------------------------------------
-- 10. bookings — transactional core with price snapshots
-- -----------------------------------------------------------------------------
CREATE TABLE bookings (
  booking_id              SERIAL PRIMARY KEY,
  customer_id             INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  technician_id           INTEGER NOT NULL
                          REFERENCES technician_profiles(technician_id) ON DELETE RESTRICT,
  technician_service_id   INTEGER NOT NULL
                          REFERENCES technician_services(technician_service_id) ON DELETE RESTRICT,
  booking_date            DATE NOT NULL,
  slot                    VARCHAR(10) NOT NULL
                          CHECK (slot IN ('morning', 'noon', 'evening', 'night')),
  service_price_snapshot  NUMERIC(10, 2) NOT NULL CHECK (service_price_snapshot >= 0),
  visit_charge_snapshot   NUMERIC(10, 2) NOT NULL CHECK (visit_charge_snapshot >= 0),
  estimated_total         NUMERIC(10, 2) NOT NULL CHECK (estimated_total >= 0),
  status                  VARCHAR(20) NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending', 'accepted', 'in_progress',
                                            'completed', 'rejected', 'cancelled', 'expired')),
  customer_note           TEXT,
  expires_at              TIMESTAMPTZ NOT NULL
                          DEFAULT (now() + INTERVAL '120 minutes'),
  responded_at            TIMESTAMPTZ,
  started_at              TIMESTAMPTZ,
  completed_at            TIMESTAMPTZ,
  cancelled_at            TIMESTAMPTZ,
  cancellation_reason     TEXT,
  -- Who closed the booking (context/TECHNICAL.md section 6):
  -- customer / technician / admin / system (timeout or automatic cancellation).
  cancelled_by            VARCHAR(20)
                          CHECK (cancelled_by IN ('customer', 'technician', 'admin', 'system')),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- A closed booking must always say who closed it; a live one must not.
  CONSTRAINT bookings_cancelled_by_matches_status
    CHECK (
      (status IN ('cancelled', 'expired')
        AND cancelled_by IS NOT NULL
        AND cancelled_at IS NOT NULL)
      OR
      (status NOT IN ('cancelled', 'expired')
        AND cancelled_by IS NULL
        AND cancelled_at IS NULL)
    )
);

-- Double-booking protection:
-- only ONE booking may occupy a technician/date/slot while it is still live.
-- Rejected / cancelled / expired / completed rows fall outside the index,
-- so they automatically release the slot.
CREATE UNIQUE INDEX uq_bookings_active_slot
  ON bookings (technician_id, booking_date, slot)
  WHERE status IN ('pending', 'accepted', 'in_progress');

CREATE INDEX idx_bookings_customer ON bookings (customer_id);
CREATE INDEX idx_bookings_technician ON bookings (technician_id);
CREATE INDEX idx_bookings_status ON bookings (status);
CREATE INDEX idx_bookings_pending_expiry
  ON bookings (expires_at)
  WHERE status = 'pending';

CREATE TRIGGER trg_bookings_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 11. reviews — exactly one per completed booking, immutable
-- -----------------------------------------------------------------------------
CREATE TABLE reviews (
  review_id     SERIAL PRIMARY KEY,
  booking_id    INTEGER NOT NULL UNIQUE REFERENCES bookings(booking_id) ON DELETE CASCADE,
  customer_id   INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  technician_id INTEGER NOT NULL
                REFERENCES technician_profiles(technician_id) ON DELETE CASCADE,
  rating        SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reviews_technician ON reviews (technician_id);

-- -----------------------------------------------------------------------------
-- 12. platform_settings — runtime configuration (e.g. response timeout)
-- -----------------------------------------------------------------------------
CREATE TABLE platform_settings (
  setting_key   VARCHAR(80) PRIMARY KEY,
  setting_value TEXT NOT NULL,
  description   TEXT,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_platform_settings_updated_at
BEFORE UPDATE ON platform_settings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 13. booking_status_history — audit trail
-- -----------------------------------------------------------------------------
CREATE TABLE booking_status_history (
  history_id SERIAL PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE,
  changed_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  old_status VARCHAR(20),
  new_status VARCHAR(20) NOT NULL,
  reason     TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_booking_history_booking ON booking_status_history (booking_id);

-- -----------------------------------------------------------------------------
-- 14. sessions — server-side login sessions (cookie holds the raw token,
--     the database stores only its SHA-256 hash)
-- -----------------------------------------------------------------------------
CREATE TABLE sessions (
  session_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token_hash   CHAR(64) NOT NULL UNIQUE,
  user_agent   TEXT,
  ip_address   VARCHAR(45),
  expires_at   TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user ON sessions (user_id);
CREATE INDEX idx_sessions_expires ON sessions (expires_at);

-- -----------------------------------------------------------------------------
-- 15. otp_codes — one-time email codes (context/TECHNICAL.md section 5)
--
-- The public `challenge_id` is returned to the client; only its SHA-256 hash is
-- stored. The 6-digit code itself is stored as a bcrypt hash. One row serves
-- email verification now and login / password reset later.
-- -----------------------------------------------------------------------------
CREATE TABLE otp_codes (
  otp_id         SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  purpose        VARCHAR(30) NOT NULL
                 CHECK (purpose IN ('email_verification', 'login', 'password_reset')),
  challenge_hash CHAR(64) NOT NULL UNIQUE,
  code_hash      TEXT NOT NULL,
  expires_at     TIMESTAMPTZ NOT NULL,
  attempts       SMALLINT NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts   SMALLINT NOT NULL DEFAULT 5 CHECK (max_attempts > 0),
  used_at        TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_otp_codes_user ON otp_codes (user_id, purpose, created_at DESC);
CREATE INDEX idx_otp_codes_expiry ON otp_codes (expires_at) WHERE used_at IS NULL;

-- -----------------------------------------------------------------------------
-- Reporting view: technician rating summary
-- -----------------------------------------------------------------------------
CREATE VIEW v_technician_ratings AS
SELECT tp.technician_id,
       u.full_name,
       COUNT(r.review_id)                            AS review_count,
       COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0) AS average_rating
  FROM technician_profiles tp
  JOIN users u ON u.user_id = tp.technician_id
  LEFT JOIN reviews r ON r.technician_id = tp.technician_id
 GROUP BY tp.technician_id, u.full_name;

COMMIT;
