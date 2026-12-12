export const sum = (a) => a.reduce((n, v) => n + v, 0)
export const between = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max
export const list = (xs, max, test) => Array.isArray(xs) && xs.length <= max && xs.every(test)
export const unique = (xs) => new Set(xs).size === xs.length
export function draft(t) {
  return {
    seq: [],
    bins:
      t.id === 3
        ? [
            [0, 1, 2, 3, 4, 5, 6],
            [7, 8, 9, 10, 11],
          ]
        : t.labels?.map(() => []) || [],
    fee: [[]],
    hour: 6,
    minute: 0,
    seen: [6],
    pick: -1,
    color: -1,
    row: -1,
    number: -1,
    answers: [-1, -1, -1],
    tiles: [0, 0, 0, 0],
  }
}
function inventory(spec, bins) {
  return (
    Array.isArray(bins) &&
    bins.length === (spec?.labels?.length || 0) &&
    bins.every((b) => list(b, spec.values.length, (v) => between(v, spec.values.length - 1))) &&
    unique(bins.flat())
  )
}
export function validDraft(t, d) {
  return (
    !!d &&
    inventory(t, d.bins) &&
    inventory(t.fee || { labels: [''], values: [] }, d.fee) &&
    list(d.seq, 32, (v) => t.options?.includes(v) || (t.kind === 'feet' && between(v, 3))) &&
    between(d.hour, 12) &&
    d.hour > 0 &&
    between(d.minute, 59) &&
    d.minute % 5 === 0 &&
    list(d.seen, 12, (n) => between(n, 12)) &&
    unique(d.seen) &&
    [d.pick, d.color, d.row, d.number].every((n) => Number.isInteger(n) && n >= -1 && n <= 30) &&
    list(d.answers, 3, (n) => between(n + 1, 3)) &&
    d.answers.length === 3 &&
    list(d.tiles, 4, (n) => between(n, 2)) &&
    d.tiles.length === 4
  )
}
export const totals = (spec, bins) => bins.map((b) => sum(b.map((i) => spec.values[i])))
export function rhythm(t, d) {
  if (t.kind === 'repair') return t.notes.map((n, i) => (i === d.pick && d.seq.length ? d.seq[0] : n))
  if (t.id === 9) return d.bins.map((b) => b.length).filter(Boolean)
  return [...(t.base || t.notes || []), ...d.seq]
}
export function positions(seq) {
  const points = [0]
  for (const v of seq) points.push(points.at(-1) + v)
  return points
}
export function coverage(tiles) {
  const cells = [0, 0, 0, 0]
  for (const [i, w] of tiles.entries()) {
    if ((i % 2) + w > 2) return null
    for (let j = 0; j < w; j++) cells[i + j]++
  }
  return cells
}
export function correct(t, d) {
  if (!validDraft(t, d)) return false
  if (t.values) {
    const [a, b] = totals(t, d.bins)
    if (t.price) return a === t.price
    if (a !== b || d.bins.flat().length !== t.values.length) return false
    if (t.fee && totals(t.fee, d.fee)[0] !== t.fee.price) return false
  }
  switch (t.kind) {
    case 'feet':
      return unique(d.seq) && d.seq.length === 4 && d.pick === 2 && d.number === 8
    case 'clock':
      return (
        d.hour === (t.tide || 8) &&
        !d.minute &&
        (t.id !== 1 || [6, 7, 8].every((n) => d.seen.includes(n))) &&
        (t.id !== 24 || d.pick === t.tile)
      )
    case 'door':
      return d.pick === 0
    case 'path':
      return (
        positions(d.seq).every((n) => n >= 0) &&
        sum(d.seq) === t.goal &&
        (![21, 30].includes(t.id) || d.seq.some((v) => v < 0)) &&
        (t.id !== 23 || (between(d.pick, 1) && between(d.color, 2)))
      )
    case 'echo':
      return d.number === sum(t.notes)
    case 'repair':
      return d.seq.length === 1 && rhythm(t, d).every((n) => n === t.goal / t.notes.length)
    case 'beats':
      return sum(rhythm(t, d)) === t.goal && (t.id !== 11 || new Set(d.seq).size >= 2)
    case 'tree':
      return (
        sum(d.seq) === t.goal &&
        (t.row === undefined || d.row === t.row) &&
        (t.id !== 17 || between(d.pick, 2))
      )
    case 'chance':
      return d.answers.join() === '0,1,2'
    case 'party':
      return d.number === sum(t.counts)
    case 'tiles':
      return !!coverage(d.tiles)?.every((n) => n === 1)
    case 'bins':
      return true
    default:
      return false
  }
}

// Construct a witness before offering a generated trip. Search only distinct
// positions (including whether a return wind was used), never all permutations.
export function solvable(t) {
  const d = draft(t)
  switch (t.id) {
    case 24:
      d.hour = t.tide
      d.pick = t.tile
      break
    case 25:
    case 26:
    case 28:
    case 30: {
      if (t.row !== undefined) d.row = t.row
      const queue = [[]],
        visited = new Set()
      for (const seq of queue) {
        const n = sum(seq),
          key = n + ':' + seq.some((v) => v < 0)
        if (n < 0 || n > t.goal + Math.max(...t.options) || visited.has(key) || seq.length > 32) continue
        visited.add(key)
        if (n === t.goal && correct(t, { ...d, seq })) return true
        for (const step of t.options) queue.push([...seq, step])
      }
      return false
    }
    case 27:
      d.pick = t.notes.findIndex((n) => n !== t.goal / 5)
      d.seq = [t.goal / 5]
      break
    case 29:
      d.number = sum(t.counts)
      break
    case 31: {
      d.bins = [
        [0, 1],
        [2, 3],
      ]
      for (let mask = 0; mask < 2 ** t.fee.values.length; mask++) {
        d.fee = [t.fee.values.map((_, i) => i).filter((i) => mask & (1 << i))]
        if (correct(t, d)) return true
      }
      return false
    }
    default:
      return false
  }
  return correct(t, d)
}
