-- Later payments on a booking, e.g. the rest after a deposit (cloudflare/booking.js, balance).
-- One row per Stripe Checkout Session, so a payment Stripe reports twice is still counted once.
CREATE TABLE IF NOT EXISTS payments (
  stripe_session TEXT PRIMARY KEY,
  booking TEXT NOT NULL,         -- bookings.id
  amount REAL NOT NULL,
  kind TEXT NOT NULL,            -- balance
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS payments_booking ON payments (booking);
