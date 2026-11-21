# State transitions and ownership

The inventory in issue #7 remains the scope map; this document defines the three reliability-critical machines and maps the other groups to owners. No framework rewrite is required.

## Storage/recovery

| State | Event / guard | Next state | Effect |
|---|---|---|---|
| acquiring | exclusive Web Lock granted | owner | inspect disk |
| acquiring | held by another tab / API unavailable | read-only | export/reload UI; no writes |
| owner | corrupt/newer/read failure | recovery | preserve raw, block autosave |
| owner | raw differs from last snapshot (including null) | stale | preserve disk, require reload |
| owner | candidate prepared by `prepareStorageCommit` | committing | one localStorage write |
| committing | write succeeds | owner | publish new revision/state and success feedback |
| committing | quota failure | dirty | preserve previous answer/award; export/retry |
| recovery | explicit valid import/reset + owner | committing | replacement is deliberate |
| owner | pagehide | released | save before release; pageshow reloads |

Pure preparation: `storage-state.js`; lease: `storage-writer.js`; IO/UI: `app.js`. The old raw is the compare token, the Web Lock coordinates writers. An uncooperative older release is detected by raw comparison but cannot be made cooperative retroactively. Release instructions require reloading old clients.

## Session/question

| State | Event | Next | Evidence / reward |
|---|---|---|---|
| awaiting | correct first try | answered | independent evidence + score/pin |
| awaiting | first wrong in practice | retry, assisted | preserve first wrong, no independent credit |
| retry | correct | answered | correction only; no new evidence/pin |
| retry | wrong | explained, repair-ready | no independent credit |
| repair-ready | next | similar question | repair flag excludes independent credit |
| awaiting | hint | assisted | future answer is not independent |
| answered | repeat submit | unchanged | none |
| any pending | reload | validated saved state | none |
| invalid | load | discard session | preserve valid achievements/history/world |
| last answer | next + successful save | result / next lesson phase | reward/record at most once |

Answer transition: `question-state.js`; phase/type invariants: `session-validation.js`; evidence: `curriculum.js` + `learning-history.js`; IO and content hints: `app.js`. Hint/render/DOM manipulation remain effects. Score, mastery, quest completion and island unlock are distinct measures.

## Paid workshop runner

| State | Event / guard | Next | Persistence |
|---|---|---|---|
| draft | start; valid compiled program, unlocked toys, pin>=1 | active cursor0 | pure `startRun` creates snapshot and debits once; commit before UI runs |
| active | advance | active cursor+1 / done | pure `advanceRun`; commit before next effect |
| active | pause/hidden/dispose | active, UI paused | stop timer/audio; no new debit |
| active | reload/world switch | active, UI paused | resume snapshot; never call startRun again |
| active | confirmed end | draft | clear run with commit; no refund |
| done | duplicate advance | rejected | no repeated completed-order reward |
| any | save fail | prior persisted state | stop runner, report failure |

Pure transitions already live in `workshop.js`; scheduling/rendering in `workshop-ui.js`. Existing unit/DOM tests exercise charge, pause, failed commits, deleted toys and order/effect idempotence; browser tests exercise actual playback and reload.

## Remaining inventory and test gaps

| Original inventory groups | Owner | Automated evidence / gap |
|---|---|---|
| 1–2 legacy login/cookie/limiter (removed) | worker/gate.js redirects old routes; app is public | Node + local workerd verify direct access and independent vault authorization |
| 3–6 persistence/recovery/import | storage modules, state.js, app.js | migration/quota/reset/real two-tab tests |
| 7–9 navigation/filter/session replace | app.js | DOM and browser; physical Safari focus remains |
| 10–13 lesson/question/hints/matching | question-state.js, session-validation.js, app.js | answer→reload→correction, invalid state; no formal proof of all sequences |
| 14–18 ten/line/shop/shape/time | activities.js | all 60 templates in browser; calendar oracle covers 2026–28 |
| 19–24 help/break/policy/history/mastery/recommendation | activity-help.js, learning-session.js, curriculum.js | DOM, content and history tests |
| 25–28 achievements/quest/mission/day | state.js, quests.js, island.js | replay/award/unlock tests |
| 29–33 editor/link/undo/gesture/simulation | creative.js, island-builder.js | DOM/browser; real touch hardware remains |
| 34–37 wallet/program/runner/effects | workshop.js, workshop-ui.js | pure transitions and save-failure tests |
| 38–39 resources/timers/rest | app.js, speech.js, workshop-ui.js | lifecycle tests; native speech voice quality remains manual |
| Added: 14-day evidence / 7-day report | learning-history.js, parent-report.js | dedup/retention/threshold/import/encryption tests |
| Added: speech voice loading | speech.js | absent→voiceschanged→play/stop/end/error/dispose |
| Added: tutor/family | bunny-tutor.js, family-coop.js | independent math oracle; adult evidence isolation |
| Added: encrypted sync/postcards | sync.js, Worker D1 handlers | crypto roundtrip/CAS/auth; actual production transport not covered by local stubs |

Run `npm test` and `python3 scripts/test-browser.py`; see stability-release.md for manual release gates. These tables describe enforced behavior and explicit gaps, not a claim of exhaustive formal verification.
