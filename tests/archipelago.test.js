import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, validState, normalizeImport, migrate, localDate } from '../dist/state.js'
import { recordMission } from '../dist/island.js'
import { catalog } from '../dist/archipelago-catalog.js'
import { draft, correct, solvable } from '../dist/archipelago-math.js'
import { begin, confirmRun, task, open } from '../dist/archipelago-state.js'
import { whale } from '../dist/archipelago-scene.js'

const day = localDate()
const all = catalog()
const cargo = {
  bins: [
    [3, 2],
    [1, 0],
  ],
}
const answers = [
  { seq: [3, 0, 1, 2], pick: 2, number: 8 },
  { hour: 8, seen: [6, 7, 8] },
  { seq: [3, 2, 5] },
  {
    bins: [
      [0, 2, 4, 6, 8, 10],
      [1, 3, 5, 7, 9, 11],
    ],
  },
  { pick: 0 },
  { seq: [5, 5, 2] },
  { number: 8 },
  { seq: [1, 2, 1] },
  { seq: [5, 5] },
  {
    bins: [
      [0, 2, 4, 6],
      [1, 3, 5, 7],
    ],
  },
  { pick: 2, seq: [2] },
  { seq: [5, 2, 1, 2] },
  { seq: [2, 2, 2, 2] },
  { seq: [5, 5, 5, 5] },
  {
    bins: [
      [0, 1, 5],
      [2, 3, 4],
    ],
  },
  { answers: [0, 1, 2] },
  { number: 6 },
  { seq: [5, 2, 2, 2, 2, 2, 5], pick: 0 },
  { tiles: [2, 0, 1, 1] },
  cargo,
  { bins: [[0, 1, 2, 3]] },
  { seq: [3, 5, 3, -1, -1] },
  { hour: 8 },
  { ...cargo, pick: 1, color: 2, seq: [5, 3, 3, 3, -2, -2] },
]
function setup() {
  const s = fresh()
  recordMission(s.island, 'm01', 3, s.island.rulesVersion)
  return s
}
function solve(s, id, answer = answers[id]) {
  const a = s.archipelago
  begin(a, id)
  Object.assign(a.active.d, answer)
  assert.ok(confirmRun(s, day), all[id].title)
  assert.ok(validState(s), all[id].title)
}
test('24 independent examples, invalid drafts, secret variants and exact whale layers', () => {
  const s = setup(),
    a = s.archipelago
  assert.equal(open(a, 24), false)
  answers.forEach((answer, i) => {
    assert.equal(correct(all[i], draft(all[i])), false, i + ' blank')
    solve(s, i, answer)
  })
  a.stage = 5
  const scene = whale(a)
  assert.equal(scene.match(/data-fruit/g).length, 20)
  assert.equal(scene.match(/data-light/g).length, 4)
  solve(s, 5, { seq: Array(6).fill(2) })
  solve(s, 17, { seq: Array(10).fill(2), pick: 1 })
  assert.equal(a.secrets.length, 8)
  assert.notEqual(whale(a), scene)
  assert.deepEqual(normalizeImport(s).archipelago, a)
  for (const [id, change] of [
    [18, { tiles: [2, 1, 1, 0] }],
    [18, { tiles: [0, 2, 2, 0] }],
    [
      19,
      {
        bins: [
          [0, 1],
          [0, 1],
        ],
      },
    ],
    [19, { bins: [[0], [2]] }],
    [21, { seq: [-1, 5, 5] }],
    [11, { seq: [5, 5] }],
    [2, { seq: [1, 9] }],
  ]) {
    assert.equal(correct(all[id], { ...draft(all[id]), ...change }), false)
  }
})
test('all 32 seeded variants have independently checked examples and reject near misses', () => {
  for (let k = 0; k < 4; k++) {
    const examples = [
      { hour: 6 + k, pick: k },
      {
        seq: [
          [3, 7],
          [4, 7],
          [5, 7],
          [6, 7],
        ][k],
      },
      { seq: [3 + k, 1, 1, 1, 1, 1] },
      { pick: k, seq: [k + 1] },
      { seq: [5, 5, ...Array(k).fill(2)], row: k },
      { number: 6 + 2 * k },
      {
        seq: [
          [3, 3, 3, -1],
          [5, 2, 2, 2, -2],
          [7, 2, 2, 2, -3],
          [9, 2, 2, 2, -4],
        ][k],
      },
      { ...cargo, fee: [[[4], [4, 0], [4, 2], [4, 2, 0]][k]] },
    ]
    examples.forEach((answer, i) => {
      const t = catalog(k)[24 + i]
      assert.ok(solvable(t))
      assert.ok(correct(t, { ...draft(t), ...answer }), t.title + k)
      assert.equal(correct(t, { ...draft(t), ...answer, seq: [], hour: 12, number: 0, fee: [[]] }), false)
    })
  }
})
test('v14 import, active work, first evidence, correction and replay rotation', () => {
  const old = setup()
  old.version = 14
  delete old.archipelago
  const s = normalizeImport(old),
    a = s.archipelago
  assert.deepEqual(migrate(migrate(old)), migrate(old))
  begin(a, 0)
  assert.deepEqual(normalizeImport(s).archipelago, a)
  assert.equal(confirmRun(s, day), false)
  Object.assign(a.active.d, answers[0])
  assert.ok(confirmRun(s, day))
  assert.equal(s.learning.skills.number.attempts, 1)
  assert.ok(Object.values(s.learningHistory.days[day])[0].corrected)
  for (let i = 1; i < 6; i++) solve(s, i)
  for (let i = 0; i < 4; i++) {
    begin(a, 24)
    const t = task(a.active)
    assert.notEqual(t.tile, a.last[0] % 4)
    Object.assign(a.active.d, { hour: t.tide, pick: t.tile })
    assert.ok(confirmRun(s, day))
  }
  assert.equal(a.pets.length, 3)
  assert.ok(validState(s))
})

test('v14 compatible lesson, ongoing workshop, world, harbor and evidence survive import', async () => {
  const { readFileSync } = await import('node:fs')
  const { harborCandidate } = await import('../dist/harbor-state.js')
  const fixture = (name) =>
    migrate(JSON.parse(readFileSync(new URL('fixtures/' + name + '.json', import.meta.url))))
  const s = setup()
  s.archipelago.recent = true
  begin(s.archipelago, 0)
  s.archipelago.active.helped = true
  solve(s, 0)
  assert.equal(Object.values(s.learningHistory.days[day])[0].independent, false)
  const old = harborCandidate(s, { type: 'start' }, day)
  const built = fixture('v8-island-workshop')
  for (const source of [old, built, fixture('v8-mid-lesson')]) {
    source.version = 14
    delete source.archipelago
    const restored = normalizeImport(source)
    for (const key of ['session', 'learningHistory', 'harbor', 'workshop', 'island'])
      assert.deepEqual(restored[key], source[key], key)
    assert.deepEqual(migrate(restored), restored)
  }
})
