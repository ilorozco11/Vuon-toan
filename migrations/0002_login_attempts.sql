-- One atomic reservation per bounded login attempt, shared by all Worker instances.
-- Only HMAC keys are stored; never store IPs or submitted passwords.
CREATE TABLE IF NOT EXISTS login_attempts (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK (count BETWEEN 1 AND 5),
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_attempts_expiry ON login_attempts(expires_at);
