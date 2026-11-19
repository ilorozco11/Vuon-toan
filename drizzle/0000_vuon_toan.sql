CREATE TABLE IF NOT EXISTS vaults (
  sync_id TEXT PRIMARY KEY,
  verifier_hash TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  updated_at INTEGER NOT NULL,
  iv TEXT NOT NULL,
  ciphertext TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS vault_history (
  sync_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  iv TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  PRIMARY KEY (sync_id, revision),
  FOREIGN KEY (sync_id) REFERENCES vaults(sync_id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS postcards (
  code TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS postcards_expires_at ON postcards(expires_at);
