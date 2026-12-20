-- Money given back in Stripe (cloudflare/booking.js, recordRefund). One row per payment, with everything refunded on
-- it so far, so a refund Stripe reports twice counts once. A booking with all its money back becomes 'cancelled'.
CREATE TABLE IF NOT EXISTS refunds (
  payment_intent TEXT PRIMARY KEY,
  booking TEXT NOT NULL,         -- bookings.id
  amount REAL NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS refunds_booking ON refunds (booking);
ALTER TABLE bookings ADD COLUMN refunded REAL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN cancelled_at TEXT;
