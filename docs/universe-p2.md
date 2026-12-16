# Universe · P2 / E03: first-semester fieldwork

This draft stacks on [P1](universe-p1.md). It is opt-in. The default app and
the Ga Tàu Gió rehearsal use neither these screens nor this journal.

## Walkthrough

Run `npm ci`, `npm run build`, then `npm start`. Open
[the local island](http://127.0.0.1:4173/?pilot=vu-tru). Choose **La bàn →
Khám phá học kỳ I → bến → bài → việc**. Select **Thử có mẫu**, **Tự làm**
or **Vận dụng** before choosing a task. Try the second hint to see an example.
The screen reader group describes the current scene; the **Nghe** action
uses a local Vietnamese voice when available. Tab and Shift+Tab move between
actions. Enter, Space or a tap operates the focused tool. Escape returns to
the previous scene. Switch tasks before finishing, then resume from the
compass. Refresh in the middle of a move sequence to check persistence.

Each action changes the in-memory model, validates the replay and commits a
local journal entry before the WebGL close-up, audio and controls update.
There is one island renderer. This is not a new worksheet route, a new
renderer per subject, or a geography overhaul. Board destinations are
selected from the compass; the current world stays behind the close-up.
No new network API or package is required.

## Scope and entry points

The registry names 36 first-semester lessons and **92 lesson/objective
pairs**. The catalogue splits addition vs subtraction vocabulary and
loading vs unloading for no-carry operations. That yields **98 field tasks**
using 25 kinds of manipulation, each with three selectable modes. The
294 routes are not 294 separate curriculum objectives. A seed changes
the fixture, not the lesson identity.

| Board | Lessons | Tasks | What changes in the world |
| --- | --- | ---: | --- |
| Bến Những Con Số | B01–06 | 12 | Load tens and units, place signs, order wagons, move along a rail, label the roles of equal or distinct numbers and balance stock. |
| Vườn Qua Mười | B07–14 | 12 | Transfer seeds, group and ungroup a ten, change the amount in a second bed, explain a direction. |
| Chợ Cân Đong | B15–18 | 6 | Select an instrument, balance a load in kg, fill a container in litres and label its unit. |
| Ga Tàu Gió & Cầu Đổi Chục | B19–24 | 10 | Transfer from one or two depots, bundle at any legal point, unpack for a delivery, correct a dispatch sign. |
| Xưởng Chòm Sao | B25–28 | 10 | Draw, mark segments, trace a four-sided boundary, measure broken lines and fit folded pieces. |
| Đài Giờ Sao | B29–32 | 6 | Adjust hands and period against a 24-hour display, flip and stamp real civil dates, identify the wrong field on a ticket. |
| Hội Trăng Ôn HKI | B33–36 | 42 | Mix earlier tools. B36 separates Bến tàu, Cổng sao, Chợ đêm and Đài giờ, with checkpoints per task. |

Try these counterexamples:

* **B01**: load 7 tens and 4 units and put up 47. Check, then replace
  the sign with 74. Only the second submission finishes. The first error
  survives undo and reload.
* **B19**: move three of eight units into a wagon holding 47. Bundle now or
  after loading more units. An empty depot with 15 loose units is not a
  compact load. In solo mode, identify the resulting number too.
* **B26**: a shortcut AD does not traverse A → B → C → D. The total of
  3 cm, 4 cm and 5 cm is 12 cm. An edge must not count twice.
* **B29**: for 08:15 the long hand points to 3 and the short hand is
  one quarter of the way from 8 to 9. 20:15 has the same dial but the
  wrong period. Calendar calculations do not depend on system DST.

## Journal and evidence contract

* `term1/catalog.js` connects registry IDs to fieldwork; `rules.js` dispatches
  by tool family. `train.js`, `harvest.js`, `geometry.js` and `time.js` each
  produce a deterministic fixture, action set, explanatory feedback and
  projection. Action IDs are checked against the current position. No raw
  coordinates, scores, HTML or answer payloads are replayed.
* P1-only journals stay format 1 until a field visit or an explicit retirement.
  Format 2 stays local under `vuontoan-pilot:vu-tru:world-{1,2,3}`. There is
  no migration of the regular profile, sync or passport. Older code rejects
  format 2 instead of silently replacing it; test rollback with another
  synthetic slot. Invalid records, a lost writer lease, a changed value in
  another tab, and quota failures do not replace the last good state.
* At most three tasks may be unfinished across the voyage. A fourth offers
  resume or explicit replacement, never silent eviction. From event 190,
  **Đổi đề** is available to restart a long attempt before the 256-event cap.
  The previous hint maximum and first unsuccessful submission are retained.
  Format 2 caps serialized input at 1,500,000 characters. A completed route
  is read-only. No wallet, pin, reward, or mastery is written.
* `observations(state)` derives a local candidate for a first submission.
  Completion, correction and independent evidence are separate. Guide,
  hints, failed first checks and repeated fingerprints are not independent.
  A bounded retirement record cannot demonstrate future freshness, so a
  retirement excludes **later** evidence on that objective without revoking
  independent work already finished. No retention or 24–72 hour claim is made.
  Day labels use the device offset at the original submission.

## Verification and release boundaries

`npm run build && npm test` exercises the Worker, legacy suites, per-family
oracles, all 98 tasks × 3 modes × 3 seeds through actual transitions, and
a continuous 294-route journal reloaded after each board. The renderer checks
finite geometry, target size and separation, including 320×568 and 568×320.
Run `python3 scripts/test-browser.py` with Playwright/Chromium, or
`ISLAND_BROWSER_ONLY=1 BROWSER_ENGINE=webkit python3 scripts/test-browser.py`
with WebKit. The new browser suite visits all seven boards, with keyboard,
touch, rotation, save failure, undo, reload and replacement on synthetic slots.

These are engineering checks, not evidence of curriculum mastery or child
engagement. Teacher review of the objective mapping, child observation with
family consent, real Safari/Android, offline speech and touch hardware checks
are still release gates. Teacher-facing evidence, delayed recall, permanent
world rewards and profile reintegration are outside this phase.
