# Stability fixes and release checks

This change addresses the bug/reliability tranche (#1–#8 and #24). Creative feature proposals #9–#16 are separate prototypes, not bug fixes; #19 still requires real-device and family observation.

## Storage and session behavior

`storage-writer.js` acquires an exclusive Web Lock for the page lifetime, before reading/migrating storage. Only the owner can write, including explicit import/reset. A second tab can export its snapshot but must close the owner and reload before editing. `pagehide` saves then releases; a restored back-forward-cache page reloads and reacquires. Unsupported lock APIs are read-only. The raw snapshot comparison includes null and catches older clients that do not cooperate with the lock.

A newer/corrupt/unreadable save is never automatically replaced. Invalid active sessions are discarded without changing achievements, world or learning history. Session validation is phase-specific: result requires its corresponding record, active index must address a question, and manipulation data must have the required structure. Calendar corrections update only unanswered questions; already scored work is preserved.

## Public access

The app and embedded assets open directly without a site password, session cookie, or login database. Legacy `/login` and `/logout` routes redirect home and expire the old cookie. The toolbar no longer offers a lock action. Encrypted backups still require their independent `X-Sync-Auth` token; API mutations still require the same origin. Postcards remain limited to validated world data.

Only `migrations/0001_vaults.sql` and the `VUON_DB` binding are required for backup/postcard APIs. The deployment script verifies all three tables. `0002_login_attempts.sql` is historical: leave an existing table in place, but new deployments do not need it. Existing site secrets may remain unused; deployment preserves bindings.

Node tests cover anonymous assets, legacy routes, API authorization and origin checks. Miniflare verifies public access and authenticated vault creation/read with real workerd/D1 and no site secrets. The pinned runtime uses compatibility date 2026-08-06; production retains 2026-11-16.

## Verification

- `npm ci && npm run build && npm test`
- `pip install playwright==1.62.0 && python -m playwright install chromium`
- `python3 scripts/test-browser.py` owns the HTTP server, checks readiness, runs all five suites and always shuts it down. CI installs OS browser dependencies separately.
- Browser logs/screenshots/traces are written to `/tmp/vuon-browser-artifacts`, uploaded by CI even on failure. Timeouts are bounded per suite. DOM tests model one writer; the real-browser storage suite verifies contention.

Before release: export an existing schema-12 save and smoke-test anonymous app access → daily trip → reload → parent report → export/import. Also verify an existing paid workshop run resumes without another debit. No storage migration is needed for public access. A rollback to code without the coordinated writer is not safe to mix with already open new tabs; require users to reload after release/rollback.


Physical Safari/iPad touch, speech, focus, downloads and the five-family pilot remain manual checks. Follow `feedback-validation.md`; Chromium does not substitute for these observations.
