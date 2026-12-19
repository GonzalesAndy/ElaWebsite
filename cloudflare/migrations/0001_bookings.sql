-- Bookings, applications and waiting-list entries for retreats and workshops (cloudflare/booking.js).
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  event TEXT NOT NULL,           -- slug from src/content/events.json
  type TEXT NOT NULL,            -- book | apply | waitlist
  status TEXT NOT NULL,          -- pending | paid | applied | waiting
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  notes TEXT,
  choices TEXT,                  -- e.g. "Room: Single room (+€240); Walk: Full walk"
  payment TEXT,                  -- deposit | full
  total REAL,
  paid REAL DEFAULT 0,
  locale TEXT,
  stripe_session TEXT,
  customer TEXT                  -- Stripe customer, for charging the balance later
);
CREATE INDEX IF NOT EXISTS bookings_event ON bookings (event, type, status);
CREATE INDEX IF NOT EXISTS bookings_session ON bookings (stripe_session);
