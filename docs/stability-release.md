# Stability fixes and release checks

This change addresses the bug/reliability tranche (#1–#8 and #24). Creative feature proposals #9–#16 are separate prototypes, not bug fixes; #19 still requires real-device and family observation.

## Storage and session behavior

`storage-writer.js` acquires an exclusive Web Lock for the page lifetime, before reading/migrating storage. Only the owner can write, including explicit import/reset. A second tab can export its snapshot but must close the owner and reload before editing. `pagehide` saves then releases; a restored back-forward-cache page reloads and reacquires. Unsupported lock APIs are read-only. The raw snapshot comparison includes null and catches older clients that do not cooperate with the lock.

A newer/corrupt/unreadable save is never automatically replaced. Invalid active sessions are discarded without changing achievements, world or learning history. Session validation is phase-specific: result requires its corresponding record, active index must address a question, and manipulation data must have the required structure. Calendar corrections update only unanswered questions; already scored work is preserved.

## Login policy and migration

Apply `migrations/0002_login_attempts.sql` to the existing `VUON_DB` **before deploying**. It is additive and idempotent. The deployment script checks that the table exists and refuses to upload otherwise. No new Cloudflare binding is required.

Each bounded same-origin login attempt reserves one of five slots in a fixed ten-minute window using one D1 upsert with `RETURNING`. Attempts include correct passwords; successful login does not reset the window. This prevents a success reset from racing concurrent failures. Existing authenticated sessions do not consume login slots. A missing platform IP shares an `unknown` bucket rather than bypassing the limit. Buckets are keyed by HMAC; no passwords or raw IPs are stored. Each attempt cleans up at most 100 expired records. Missing database/table or database errors return 503, never fail open. Keep the limiter database primary binding (do not replace it with a read-replica-only connection).

The Node test uses two independent Worker module instances sharing SQLite; the Miniflare test exercises actual workerd/D1 bindings with a 20-request burst. The pinned local workerd supports compatibility through 2026-08-06; that test uses this date. Deployment retains 2026-11-16, so release verification in Cloudflare remains necessary.

## Verification

- `npm ci && npm run build && npm test`
- `pip install playwright==1.62.0 && python -m playwright install chromium`
- `python3 scripts/test-browser.py` owns the HTTP server, checks readiness, runs all five suites and always shuts it down. CI installs OS browser dependencies separately.
- Browser logs/screenshots/traces are written to `/tmp/vuon-browser-artifacts`, uploaded by CI even on failure. Timeouts are bounded per suite. DOM tests model one writer; the real-browser storage suite verifies contention.

Before release: export an existing schema-12 save, apply the migration to a staging D1, deploy a staging Worker, verify exact 5/10-minute policy there, and smoke-test login → daily trip → reload → parent report → export/import. Also verify an existing paid workshop run resumes without another debit. Do not send test bursts to production. No schema rollback is needed for the additive table; leave it in place if reverting Worker code. A rollback to code without the coordinated writer is not safe to mix with already open new tabs; require users to reload after release/rollback.

Physical Safari/iPad touch, speech, focus, downloads and the five-family pilot remain manual checks. Follow `feedback-validation.md`; Chromium does not substitute for these observations.
