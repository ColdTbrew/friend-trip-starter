-- Ticket photos live in their own table so the 20s section sync stays light.
-- Stored as base64 text so D1 reads are consistent across local and production.
CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  schedule_id TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  mime TEXT NOT NULL,
  image_b64 TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tickets_schedule ON tickets (schedule_id);
