-- Messages sent through the contact form on /contact/.
-- The Worker stores them here; nobody else reads the table.
CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS contact_messages_created_at
  ON contact_messages (created_at DESC);
