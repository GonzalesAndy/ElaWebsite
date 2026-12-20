-- The answers as ids, e.g. {"guests":"two"}. Not used at present (already applied to the live database).
ALTER TABLE bookings ADD COLUMN choice_ids TEXT;
