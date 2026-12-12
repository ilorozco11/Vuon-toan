import { catalog, group } from './archipelago-catalog.js'
import { solvable, correct, validDraft, draft, list, unique, between } from './archipelago-math.js'
import { recordLearning, skillStatus } from './curriculum.js'
import { validDay, recordCorrection, questionFingerprint, shiftDay } from './learning-history.js'

const story = catalog()
export const emptyArchipelago = () => ({
  recent: false,
  active: null,
  solutions: [],
  favorites: [0, 0, 0, 0],
  pets: [],
  pet: null,
  secrets: [],
  tripSeed: 0,
  last: Array(8).fill(0),
  stage: 0,
  name: [],
})
export const task = (r) => catalog(r.seed)[r.id]
export const open = (a, id) =>
  between(id, 31) && (id < 24 ? id <= a.solutions.length : a.solutions.length >= 6 * (group(id) + 1))
export function validArchipelago(a, unlocked) {
  if (
    !a ||
    !list(a.solutions, 24, Array.isArray) ||
    typeof a.recent !== 'boolean' ||
    (!unlocked && (a.active || a.solutions.length || a.recent || a.pets?.length || a.tripSeed))
  )
    return false
  const n = a.solutions.length,
    r = a.active
  const set = (v, size) => list(v, size, (i) => between(i, size - 1)) && unique(v)
  return (
    a.solutions.every((xs, i) => xs.length && list(xs, 12, (d) => correct(story[i], d))) &&
    list(a.favorites, 4, (v) => between(v, 11)) &&
    a.favorites.length === 4 &&
    a.favorites.every((v, i) => v < (a.solutions[i * 6 + 5]?.length || 1)) &&
    set(a.pets, 3) &&
    (n < 18
      ? a.pet === null
      : between(a.pet, 2) &&
        a.pets.includes(a.pet) &&
        a.solutions[17].every((d) => a.pets.includes(d.pick))) &&
    set(a.secrets, 8) &&
    a.secrets.every((i) => n >= 6 * (1 + Math.floor(i / 2))) &&
    between(a.stage, n === 24 ? 5 : 0) &&
    list(a.name, a.stage === 5 ? 3 : 0, (i) => between(i, 5)) &&
    between(a.tripSeed, Number.MAX_SAFE_INTEGER) &&
    list(a.last, 8, (x) => between(x, a.tripSeed)) &&
    a.last.length === 8 &&
    a.last.every((x, i) => !x || open(a, 24 + i)) &&
    (r === null ||
      (open(a, r.id) &&
        r.seed === (r.id < 24 ? 0 : a.tripSeed) &&
        (r.id < 24 || (r.seed > a.last[r.id - 24] && r.seed % 4 !== a.last[r.id - 24] % 4)) &&
        typeof r.helped === 'boolean' &&
        (r.wrong === null || validDay(r.wrong)) &&
        validDraft(task(r), r.d)))
  )
}
export function suggested(a, learning, day) {
  function rank(t) {
    const level = skillStatus(learning, t.skill)
    return level === 'learning'
      ? 0
      : level === 'new'
        ? 2
        : learning.skills[t.skill].samples.at(-1).day <= shiftDay(day, -3)
          ? 1
          : 3
  }
  return story
    .slice(24)
    .filter((t) => open(a, t.id))
    .sort((x, y) => rank(x) - rank(y) || a.last[x.id - 24] - a.last[y.id - 24])[0]
}
export function begin(a, id) {
  if (!open(a, id) || a.active) return
  let seed = 0
  if (id >= 24) {
    seed = a.tripSeed + 1
    if (seed % 4 === a.last[id - 24] % 4) seed++
    if (!solvable(catalog(seed)[id])) throw Error('Chuyến đi chưa có lời giải')
    a.tripSeed = seed
  }
  a.active = { id, seed, helped: false, wrong: null, d: draft(story[id]) }
}
function add(xs, x) {
  if (!xs.includes(x)) xs.push(x)
}
export function confirmRun(state, day) {
  const a = state.archipelago,
    r = a.active,
    t = task(r),
    { d, id } = r
  const ok = correct(t, d)
  const q = { type: 'archipelago', skill: t.skill, prompt: t.prompt, answer: 'complete', data: t }
  if (!r.wrong)
    recordLearning(
      state.learning,
      { engine: 2, phase: 'practice', usedHint: r.helped },
      q,
      ok,
      day,
      state.learningHistory,
    )
  else
    recordCorrection(
      state.learningHistory,
      { wrong: true, learningDay: r.wrong, learningKey: questionFingerprint(q) },
      q,
      ok,
    )
  if (!ok) {
    r.wrong ??= day
    return false
  }
  a.active = null
  if (id >= 24) {
    a.last[id - 24] = r.seed
    const pet = [0, 1, 2].find((i) => !a.pets.includes(i))
    if (pet !== undefined) add(a.pets, pet)
    return true
  }
  const xs = (a.solutions[id] ??= [])
  let index = xs.findIndex((x) => JSON.stringify(x) === JSON.stringify(d))
  if (index < 0) {
    if (xs.length === 12)
      xs.splice(
        xs.findIndex((_, j) => j !== a.favorites[group(id)]),
        1,
      )
    index = xs.push(d) - 1
  }
  if (id % 6 === 5) {
    const g = group(id)
    a.favorites[g] = index
    if (id === 17) {
      add(a.pets, d.pick)
      a.pet = d.pick
    }
    const [first, second] = [
      [d.seq.every((v) => v === 2), d.seq[0] === 5],
      [d.seq[0] === 5, new Set(d.seq).size === 3],
      [d.seq[0] === 5, d.seq.length === 10],
      [d.pick === 1 && d.color === 2, d.seq.includes(-2)],
    ][g]
    if (first) add(a.secrets, 2 * g)
    if (second) add(a.secrets, 2 * g + 1)
  }
  return true
}
