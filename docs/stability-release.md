# Stability fixes and release checks

This change addresses the bug/reliability tranche (#1–#8 and #24). Creative feature proposals #9–#16 are separate prototypes, not bug fixes; #19 still requires real-device and family observation.

## Storage and session behavior

`storage-writer.js` acquires an exclusive Web Lock for the page lifetime, before reading/migrating storage. Only the owner can write, including explicit import/reset. A second tab can export its snapshot but must close the owner and reload before editing. `pagehide` saves then releases; a restored back-forward-cache page reloads and reacquires. Unsupported lock APIs are read-only. The raw snapshot comparison includes null and catches older clients that do not cooperate with the lock.

A newer/corrupt/unreadable save is never automatically replaced. Invalid active sessions are discarded without changing achievements, world or learning history. Session validation is phase-specific: result requires its corresponding record, active index must address a question, and manipulation data must have the required structure. Calendar corrections update only unanswered questions; already scored work is preserved.

## Public access

The app and embedded assets open directly without a site password, session cookie, or login database. Legacy `/login` and `/logout` routes redirect home and expire the old cookie. The toolbar no longer offers a lock action. Encrypted backups still require their independent `X-Sync-Auth` token; API mutations still require the same origin. Postcards remain limited to validated world data.

Apply `migrations/0001_vaults.sql` and `0003_public_api_limits.sql` before deployment with the `VUON_DB` binding. The deployment script verifies the tables, quota row and all nine accounting triggers. `0002_login_attempts.sql` is historical: leave an existing table in place, but new deployments do not need it. Existing site secrets may remain unused; deployment preserves bindings.

Node tests cover anonymous assets, legacy routes, API authorization and origin checks. Miniflare verifies public access and authenticated vault creation/read with real workerd/D1 and no site secrets. The pinned runtime uses compatibility date 2026-08-06; production retains 2026-11-16.

## Public API abuse controls

All backup PUTs and postcard POSTs reserve durable D1 slots before handling their bodies: at most 300 attempts per service-wide hour, then 30 per platform `CF-Connecting-IP` per ten minutes. Windows start on the first attempt and reset only after expiry. Attempts rejected by validation, authentication, the IP budget or storage capacity still consume a global slot; a success never resets a counter. There is no trust in `X-Forwarded-For`, `Origin` or client-selected vault credentials as an abuse identity. A missing platform IP shares one bucket. Only a digest is stored, not the raw IP. Global admission happens before IP admission so rotating addresses cannot create unbounded limiter rows. Cleanup removes at most 100 expired limiter rows per admitted attempt. This is a deliberately conservative shared service budget: one abusive caller can consume it, so it bounds application writes rather than promising DDoS protection or fair availability.

Migration 0003 accounts for existing data and sets a 64 MiB shared payload budget across vaults, retained history and postcards, including a per-row allowance (256 bytes for a vault; 128 for history/card rows). SQLite triggers measure UTF-8 bytes on insert/update/delete inside the same transaction as the data. A quota failure rolls back the entire D1 batch, including history and accounting. Existing data above the limit is preserved; deletion or shrinking remains allowed. Existing backups are not evicted. Up to 20 expired postcards are removed on an admitted write. The budget covers payload and row allowances, not exact SQLite file/index size; DELETE frees reusable database pages rather than necessarily shrinking its file. A backup update can need temporary headroom before history pruning within its batch.

429 includes Retry-After; a full store returns 507; missing admission schema/database returns 503 without writing. App assets and authorized reads remain available. Keep the local copy/export option available on every error. The global limiter still costs D1 queries for rejected requests; network-level volumetric abuse requires Cloudflare's edge protections. Do not load-test production. Runtime tests cover concurrent attempts and capacity contention in real workerd/D1.

First rollout from the unmetered public Worker: upload the guarded Worker via the Cloudflare API, then immediately apply migration 0003. Writes return 503 during this short interval; assets and reads remain available. Do not apply its accounting triggers while the old Worker still checks `meta.changes===1`: trigger changes affect that count. The new Worker uses SQL RETURNING to distinguish successful inserts/updates from conflicts. Subsequent deployments use the normal script with its migration preflight.

Rollback: keep migration 0003 and its accounting triggers; do not redeploy the earlier unmetered public Worker. Monitor quota utilization before adjusting its limit. No login secrets or passwords are introduced.

## Verification

- `npm ci && npm run build && npm test`
- `pip install playwright==1.62.0 && python -m playwright install chromium`
- `python3 scripts/test-browser.py` owns the HTTP server, checks readiness, runs all five suites and always shuts it down. CI installs OS browser dependencies separately.
- Browser logs/screenshots/traces are written to `/tmp/vuon-browser-artifacts`, uploaded by CI even on failure. Timeouts are bounded per suite. DOM tests model one writer; the real-browser storage suite verifies contention.

Before release: export an existing schema-12 save and smoke-test anonymous app access → daily trip → reload → parent report → export/import. Also verify an existing paid workshop run resumes without another debit. No storage migration is needed for public access. A rollback to code without the coordinated writer is not safe to mix with already open new tabs; require users to reload after release/rollback.


Physical Safari/iPad touch, speech, focus, downloads and the five-family pilot remain manual checks. Follow `feedback-validation.md`; Chromium does not substitute for these observations.
