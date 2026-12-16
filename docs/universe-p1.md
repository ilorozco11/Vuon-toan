# Universe · P1 / E02: one island, three destinations

Stack: #36 (`feat/universe-p0`, `8e4a2e2`). This is an **opt-in rehearsal**, not a new default
or a claim that the Grade 2 programme is complete. The 75 curriculum rows and 11 places
remain the catalogue. There are **three** playable, guided practice fixtures here.

## Try it locally

Run `npm ci`, `npm run build`, then `npm start`. Open
[the local voyage](http://127.0.0.1:4173/?pilot=vu-tru) in a browser with WebGL.
Use **Sửa cầu** to get started, walk to a pin, or choose **La bàn**. The camera,
world and WebGL canvas are shared. The controls and labels use the same projections
as the objects. Switch places before finishing and come back via the compass.
Use Tab, Shift+Tab, Enter/Space or a tap. Escape closes the compass or returns home.

| Place | Lesson / rule | Try this | Counterexample |
| --- | --- | --- | --- |
| Vịnh Rùa Con | B02 · ray:1 | Put Rùa on the raft at 1, go three intervals to 4, dock. | 3 counts the starting stone. Undo, then count gaps instead. |
| Ga Tàu Gió | B19 · cargo:1 | Start at 47. Move eight distinct crates, bundle ten loose units once and sound the whistle. | An empty dock with 15 loose units is not a completed shipment. |
| Xưởng Cầu Mây | B57 · span:1 | Cover [0,8) with two different physical pieces: 3+5, 5+3 or 4+4. Assemble from either end. | 5 at 0, 3 at 4: length adds to 8, but [4,5) overlaps and [7,8) is empty. |

Each row uses the first authored variant, seed 0, three optional hints, no independent
credit and no rewards. Arrows on the bridge move a proposed starting tick; the plank
tap commits it. The flag, train departure and bridge crossing follow a successful write.
A completed route can be revisited, not reclaimed.

## Runtime and boundaries

- `island-builder.js` lazy-loads `universe/voyage.js` only for `?pilot=vu-tru`.
  The UI owns a foreground layer, not another renderer. One active generation owns
  navigation: a late or failed import cannot overwrite a newer destination. Load,
  prepare and project before writing the new arrival. Retry a failed adapter with
  a bounded cache key. A persistently unavailable module may require a page reload.
- `voyage-store.js` keeps a bounded, local rehearsal journal per slot under
  `vuontoan-pilot:vu-tru:world-1` (likewise 2 and 3). Each entry replays semantic
  events, not pixels, scores or markup. A saved location has a registry arrival
  anchor; a run retains its own versioned return anchor. Writer ownership and
  the last observed bytes are checked before mutation. Invalid or newer data
  stays untouched. If storage is full, leave without moving the saved marker.
  This is **not** a v16/v17 migration, cloud sync, or part of a passport export.
- Keep `/` and `?pilot=ga-gio` available for comparison. They do not import
  the voyage controller or consume this journal. Remove the opt-in query to exit.
  A missing WebGL device uses the existing recovery panel rather than a worksheet.
- Effects and music are separate and off initially. Speech requires a Vietnamese
  voice explicitly reported as local. The existing rest clock opens a native
  dialog above the island. No input is required from a microphone or a remote API.

## Regression gates

- `npm test` covers the bounded action log, the entire 1,024-case ordered bridge
  grid, valid and invalid landings, forged saves, stale tabs and quota errors.
  The prior identity hash is checked on the exact P0 subset, not discarded.
- With the Playwright dependencies from CI, run `python scripts/test-browser.py`
  or `BROWSER_ENGINE=webkit ISLAND_BROWSER_ONLY=1 python scripts/test-browser.py`.
  The island suite includes `tests/universe-browser.py`: one canvas, wrong answer
  → hint → reload → correction, failed write, checkpoint-preserving exit, double
  click, failed module retry, rotation, rest prompt, bridge overlap and 47+8.
- Browser automation uses synthetic profiles. It cannot certify physical iPhone
  safe areas, actual screen-reader pronunciation, frame pacing on low-end hardware,
  child comprehension or independent retention. Keep these release gates open.
