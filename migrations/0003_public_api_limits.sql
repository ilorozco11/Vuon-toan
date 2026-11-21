-- Durable write admission and a 64 MiB payload budget, including retained history.
-- A per-row allowance also bounds tiny-record growth. Existing data is preserved.

-- Quota initialization is last: guarded writes fail closed until all triggers exist.
-- statement
CREATE TABLE IF NOT EXISTS api_write_limits (
 bucket TEXT PRIMARY KEY,
 count INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);

-- statement
CREATE INDEX IF NOT EXISTS api_write_limits_expiry ON api_write_limits(expires_at);

-- statement
CREATE TABLE IF NOT EXISTS api_storage_quota (
 id INTEGER PRIMARY KEY CHECK(id=1),
 used_bytes INTEGER NOT NULL CHECK(used_bytes>=0),
 limit_bytes INTEGER NOT NULL CHECK(limit_bytes>=0)
);

-- statement
CREATE TRIGGER IF NOT EXISTS quota_vaults_insert
AFTER INSERT ON vaults
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR ((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+256)>0 AND (SELECT used_bytes+(length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+256)>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+(length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+256) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_vaults_update
AFTER UPDATE ON vaults
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR (((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+256)-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+256))>0 AND (SELECT used_bytes+((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+256)-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+256))>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+256)-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+256)) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_vaults_delete
AFTER DELETE ON vaults
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR ((-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+256))>0 AND (SELECT used_bytes+(-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+256))>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+(-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+256)) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_vault_history_insert
AFTER INSERT ON vault_history
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR ((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+128)>0 AND (SELECT used_bytes+(length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+128)>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+(length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+128) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_vault_history_update
AFTER UPDATE ON vault_history
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR (((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+128)-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+128))>0 AND (SELECT used_bytes+((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+128)-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+128))>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+((length(CAST(NEW.iv AS BLOB))+length(CAST(NEW.ciphertext AS BLOB))+128)-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+128)) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_vault_history_delete
AFTER DELETE ON vault_history
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR ((-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+128))>0 AND (SELECT used_bytes+(-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+128))>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+(-(length(CAST(OLD.iv AS BLOB))+length(CAST(OLD.ciphertext AS BLOB))+128)) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_postcards_insert
AFTER INSERT ON postcards
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR ((length(CAST(NEW.payload AS BLOB))+128)>0 AND (SELECT used_bytes+(length(CAST(NEW.payload AS BLOB))+128)>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+(length(CAST(NEW.payload AS BLOB))+128) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_postcards_update
AFTER UPDATE ON postcards
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR (((length(CAST(NEW.payload AS BLOB))+128)-(length(CAST(OLD.payload AS BLOB))+128))>0 AND (SELECT used_bytes+((length(CAST(NEW.payload AS BLOB))+128)-(length(CAST(OLD.payload AS BLOB))+128))>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+((length(CAST(NEW.payload AS BLOB))+128)-(length(CAST(OLD.payload AS BLOB))+128)) WHERE id=1;
END;

-- statement
CREATE TRIGGER IF NOT EXISTS quota_postcards_delete
AFTER DELETE ON postcards
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM api_storage_quota WHERE id=1)
   OR ((-(length(CAST(OLD.payload AS BLOB))+128))>0 AND (SELECT used_bytes+(-(length(CAST(OLD.payload AS BLOB))+128))>limit_bytes FROM api_storage_quota WHERE id=1))
   THEN RAISE(ABORT, 'storage_quota_exceeded') END;
 UPDATE api_storage_quota SET used_bytes=used_bytes+(-(length(CAST(OLD.payload AS BLOB))+128)) WHERE id=1;
END;
-- statement
INSERT INTO api_storage_quota(id,used_bytes,limit_bytes) VALUES (1,(SELECT COALESCE(SUM(length(CAST(vaults.iv AS BLOB))+length(CAST(vaults.ciphertext AS BLOB))+256),0) FROM vaults)+(SELECT COALESCE(SUM(length(CAST(vault_history.iv AS BLOB))+length(CAST(vault_history.ciphertext AS BLOB))+128),0) FROM vault_history)+(SELECT COALESCE(SUM(length(CAST(postcards.payload AS BLOB))+128),0) FROM postcards),67108864) ON CONFLICT(id) DO NOTHING;

