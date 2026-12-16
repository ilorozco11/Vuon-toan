# Universe P3: second semester, workshop and local review

This is an **opt-in pilot** stacked on [P2](universe-p2.md), not a public rollout.
Run `npm ci && npm run build`, then `npm start`. Open
[the island](http://127.0.0.1:4173/?pilot=vu-tru) and choose **La bàn**.
No account, microphone, camera, network write or profile upgrade is required.
The island renderer remains mounted while using the compass and object trays.

## Routes to try

**Khám phá học kỳ II** opens seven boards. Choose a lesson, a mode and an
object. Tap controls or use Tab and Enter. **Lùi** undoes physical work,
not a first submission or hint. **Nghe** uses an offline Vietnamese voice
if available. The visible readout is always available. The large-text
status region can scroll independently on short displays.

| Lessons | Tasks | What to do |
| --- | ---: | --- |
| 37–45 | 18 | Make equal groups, label quantities, share between trays or fill packs. B39/40/43/44 offer **Tập cả bảng** with ten selectable facts each. |
| 46–47 | 2 | Turn and match 3D solids; the silhouette is not the answer. |
| 48–54 | 15 | Trade ten smaller units, read and assemble addresses, sort and compare stock. |
| 55–58 | 8 | Choose units and instruments, measure from non-zero marks, pay exactly with available notes. |
| 59–63 | 9 | Move quantities through place-value columns. A core sum or difference needs at most one regrouping. |
| 64–67 | 5 | Mark specimens, construct and compare picture charts including ties and empty rows, predict from the whole bag before drawing. |
| 68–75 | 52 | Revisit the tools, transfer freight arithmetic to a fence and design a two-bed garden. |

This maps 108 lesson–objective pairs to 109 activities (no-carry loading and
unloading have separate controls). Three modes make 327 routes, not 327
different objectives. The two semesters together have 75 lessons and 14
boards. The 40 fact buttons and three tour-specific stops are additional
routes, not curriculum rows. Old mission IDs are not semester-two IDs.

**Chuyến lớn** references existing checkpoints. In C01, the train requires
the bridge and cargo; lamp strings can be made before either. Try four
strings of five or ten of two. A mixed arrangement totalling twenty is
not enough. In C02, divide cargo between two holds, stamp a date, measure
a route and read a chart. For B75 use four trays of five, in two non-empty
beds: 1+3, 2+2 and 3+1 all work. A calendar and picture chart have their
own checkpoints. Celebration frames advance on demand without minting
credits or duplicating attempts.

**Xưởng sáng tạo** is ungraded. Choose a prop, row and cell. Rotate or
recolour the preview, then confirm. History is limited to 12 reversible
edits. Try a lamp, water jet and spring, reorder up to three commands and
step through them at your own pace. The exhibition is a separate local
snapshot. Placing, undoing and replaying do not spend or earn anything.

## Learning and storage boundaries

- **Việc để nhớ lâu** prioritizes work needing support, due practice and
  unexplored material. The parent's preferred lesson affects suggestions
  only. Once the saved routes for an objective are exhausted, additional
  practice uses a clearly labelled temporary run. It cannot replace earlier
  evidence and is not resumed after reload.
- Only fresh, correct first submissions without mathematical assistance in
  non-guide modes can be independent. Transfer needs two such observations,
  then another on a distinct declared representation, at least 24 elapsed
  hours after the previous one. Another mode, another number or a new
  colour alone does not qualify. The implementation recognizes a limited
  set of changes (fence, strings, ship holds, two beds). Single-representation
  objectives do not get transfer labels. Local dates retain their recorded
  offsets. Clock reversals or future stamps do not promote the affected
  evidence. A subsequent struggle can recommend review without erasing
  the historical transfer.
- **Góc phụ huynh** shows the recent activity, independent work and next
  suggestion. Open a strand for its observations. **Cài đặt cho bé**
  controls motion, larger text, reminders and the preferred lesson.
  **Bản sao trên máy** provides separate optional JSON files for this
  slot's journal and workshop. These are private, unencrypted local files
  and may contain drafts. Restore and reset require explicit confirmation;
  malformed, unknown-version and other-slot payloads are rejected. Keep
  a copy before replacing. Never publish a child's files.
- Existing format-1/2 journey keys and limits are retained, including the
  three unfinished-work limit. New workshop and preference keys are separate
  per island. The pilot checks the writer and the last stored value before
  a write. Browser storage is not an authenticated transcript. No v16
  reward, profile migration, passport change or new server endpoint.
  Earlier pilots do not know these new routes: back up before rolling
  back; do not clear unreadable records to force compatibility.

## Verification and remaining gates

Run `npm test` and `python3 scripts/test-browser.py`. The two new suites
are `tests/universe-hkii-browser.py` and `tests/universe-atelier-browser.py`;
both accept BASE_URL and BROWSER_ENGINE. Test the packaged Worker on the
same origin across reloads. Unit coverage includes a single validated
journal with 664 field routes, correction/retirement, a clock rollback,
the 24-hour boundary, deterministic solving, alternate constructions,
quota failures, local restore, and replay isolation. This is not a claim
that every child has used each route.

Before release: independent curriculum sign-off, real iPhone and iPad
Safari touch/VoiceOver and memory checks, parent-approved play sessions
and the separate sync/rollback rollout gates. A Linux WebKit run is not
physical-device evidence. Completion and time spent are not mastery.
