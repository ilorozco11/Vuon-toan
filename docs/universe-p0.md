# Universe · P0 / E01 (internal, not a release)

Base: Ga Tàu Gió pilot, `00b8977f3aac5a33751670e7bf67315e96a00c14`.
The island entry point, opt-in `?pilot=ga-gio`, v16 storage and encrypted
backup paths remain unchanged. The new ES modules are embedded by the
Worker but **not loaded at startup**. No v17 writes, new network requests,
independent-credit decisions or live grants. No feature flag turns the
planning rows into a playable world.

## How to extend this slice

- `dist/universe/semester-plan.js` contains **75 authoring briefs** with
  physical actions and mathematical constraints, not 75 playable lessons.
  The 14 boards cover B01–36 and B37–75. Display names and order are not IDs.
  In `registry.js`, 53 planned objectives can be shared across practice and
  review. Sharing an objective must not double-count evidence. Eleven
  places have two-way routes and explicit return anchors. Travel is not
  blocked by lesson prerequisites.
- `npm run build` validates routes, objectives, content and dependency
  edges before packaging. `scripts/check-universe.mjs` additionally pins
  a canonical SHA-256 of v1 identities and the v16 bridge. A change here
  warrants a migration/version review, not an automatic hash rewrite.
  Keep an old rule/content reader while a historical run can refer to it.
- `legacy.js` indexes v16 by **version, source, ID and skill**: 84 lessons,
  12 island missions, 24 exploration missions, 48 harbor missions/templates,
  32 archipelago missions and 72 multi-skill stages. The latter have no
  single skill, so use null and remain legacy-only. Old lesson 37 is
  `pairs10`, not multiplication. Earlier formats use existing migrations.
  A match, even exact, is only a suggestion. Never infer credit or import
  the pilot's isolated journal.
- The only registered runnable contract here is
  `g2.kntt.b19.practice` (47+8, 36+7, 28+4). This version is guided and
  cannot prove independent work. An explicit variant selects the math;
  the uint32 seed varies crate presentation, not the fingerprint.
  New families must register rules, stable data, description, three hints,
  an independent oracle, wrong examples and in-scene interaction tests.
- `mission.js` replays a bounded stream with a run ID and monotonically
  increasing sequence. The caller owns unique run IDs. Undo affects only
  work on objects, not the first valid check or hints. At the 256-event
  limit the engine reserves enough capacity to finish. Do not save pixel
  positions or trust a correctness/award flag from a renderer.

```js
import { cargoDefinition } from './dist/universe/registry.js';
import { createRun, transition, describeRun } from './dist/universe/mission.js';

const run = createRun(cargoDefinition, {
  runId: 'synthetic-1', variantId: 'cargo-47-8', seed: 0,
});
const proposal = transition(run, {
  runId: run.runId, expectedSeq: run.seq, type: 'move', targetId: 'crate-3',
});
// For a test only. In a view, publish the candidate (including hints and
// effects) only after the caller successfully commits the entire snapshot.
if (proposal.ok) console.log(describeRun(proposal.run).position);
```

## Compatibility and QA

`schema.js` checks location, active slot, up to three dockets and one
input owner, plus the shape of an individual observation. Unknown content,
versions, grants and not-yet-supported evidence/blueprint records fail
closed. An observation passing structural validation never means mastery.
`scripts/universe-preview.mjs` is a Node-only read rehearsal: it returns
the exact input, ordinary v16 state and an empty sidecar **separately**.
It enforces both raw-file and compact UTF-8 bounds, distinguishes local
migration from replacement import, and never mutates a source save.

Run with Node 24: `npm ci`, `npm run build`, `npm test`.
For a focused rerun after building: `node --test tests/universe-*.test.js`.
The Ga oracle visits 241,920 + 20,160 + 72 valid loading/regrouping paths.
For historical trees, use the CI-pinned SHAs and checksums in
`tests/prepare-releases.sh` and run `tests/release-equivalence.mjs`.
Keep browser results distinct from logic checks: the existing Ga browser
test exercises the old UI, not a new B19 adapter.

Next: implement E02 behind an opt-in flag on the same canvas; preserve
the old default and wrong-flag paths. Before any v17 writes, independently
test full A/B reader rollback on one origin, quotas, identical save bytes
on failure, off-device export restrictions, and the complete versioned
fixture matrix. Real devices, child observation with consent, pedagogy,
a staging preview and release authorization are separate gates.
