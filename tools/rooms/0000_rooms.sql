CREATE TABLE rooms (
  id TEXT PRIMARY KEY NOT NULL,
  host TEXT NOT NULL,
  guest TEXT,
  invitation TEXT,
  valid_until INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  host_seq INTEGER NOT NULL DEFAULT 0,
  guest_seq INTEGER NOT NULL DEFAULT 0,
  scene TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX rooms_expiry ON rooms(expires);
