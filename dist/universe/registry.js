import { boardRows, lessonRows } from './semester-plan.js';
import { freeze, fields, token, bounded } from './contracts.js';

// Neither presentation order nor an array index is a save key.
export const archipelagoPlaces = freeze({
  0: 'tide-isle', 1: 'light-song-cave', 2: 'curious-grove', 3: 'wind-kingdom',
});
const regions = {
  home: 'Đảo Hạt Mầm', 'turtle-bay': 'Vịnh Rùa Con', 'firefly-forest': 'Rừng Đom Đóm',
  'floating-market': 'Chợ Nổi Cáo Nâu', 'cloud-bridge': 'Xưởng Cầu Mây',
  'wind-station': 'Ga Tàu Gió', 'star-observatory': 'Đài Sao', 'tide-isle': 'Đảo Thủy Triều',
  'light-song-cave': 'Hang Nhạc Ánh Sáng', 'curious-grove': 'Rừng Cây Kỳ Lạ',
  'wind-kingdom': 'Vương Quốc Gió',
};
const trails = [
  ['home', 'turtle-bay', 'wind-station', 'cloud-bridge', 'home'],
  ['home', 'floating-market', 'tide-isle', 'curious-grove', 'home'],
  ['home', 'firefly-forest', 'light-song-cave', 'star-observatory', 'wind-kingdom', 'home'],
];
const landing = id => 'u2:' + id + ':arrival';
const places = Object.entries(regions).map(([placeId, name]) => ({
  placeId, name, version: 1, anchorId: landing(placeId), exits: [],
}));
for (const trail of trails) {
  for (let i = 1; i < trail.length; i++) {
    const connect = (from, to) => places.find(p => p.placeId === from).exits.push({
      placeId: to, anchorId: landing(to), returnAnchor: landing(from),
    });
    connect(trail[i - 1], trail[i]);
    connect(trail[i], trail[i - 1]);
  }
}

// Narrower objectives share a skill, not a proof. Reviews reference originals.
const skills = {
  number: 'number', compare100: 'number', line: 'line', terms: 'terms', difference: 'difference',
  nocarry: 'nocarry', add20: 'add20', story20: 'story20', sub20: 'sub20', moreless: 'moreless',
  kg: 'kg', litre: 'litre', add1: 'add1', add2: 'add2', sub1: 'sub1', sub2: 'sub2',
  lines: 'lines', shapes: 'shapes', flatshapes: 'flatshapes', draw: 'draw', assembly: 'draw',
  clock: 'clock', calendar: 'calendar', multmeaning: 'multmeaning', multterms: 'multterms',
  mult2: 'mult2', mult5: 'mult5', share: 'divmeaning', pack: 'divmeaning', divterms: 'divterms',
  div2: 'div2', div5: 'div5', storymult: 'storymult', storydiv: 'storydiv', solids: 'solids',
  exchange1000: 'place1000', round1000: 'round1000', compare1000: 'compare1000',
  order1000: 'order1000', read1000: 'read1000', place1000: 'place1000', lengthunits: 'lengthunits',
  measurechoice: 'measurechoice', money: 'money', lengthcalc: 'lengthcalc',
  addPlain: 'add1000', addCarry: 'add1000', subPlain: 'sub1000', subBorrow: 'sub1000',
  story1000: 'story1000', tally: 'tally', pictograph: 'pictograph', chance: 'chance',
};
const objective = key => 'g2.objective.' + key;
const board = key => 'board.g2.kntt.' + key;
const objectives = Object.entries(skills).map(([key, skillId]) => ({
  objectiveId: objective(key), skillId, evidenceGroup: objective(key),
}));
const boards = boardRows.map(([id, name, paths]) => ({
  boardId: board(id), name, places: paths.split(' '), semester: Number(id) <= 7 ? 1 : 2,
}));
const lessons = lessonRows.map(([id, owner, keys, action, constraints]) => ({
  lessonRef: 'B' + id, questId: 'g2.kntt.b' + id, boardId: board(owner),
  objectiveIds: keys.split(' ').map(objective), action, constraints, requires: [],
}));

// Only executable data goes here. The 75 authored briefs above are NOT
// silently turned into 75 playable or independently assessed missions.
export const cargoDefinition = freeze({
  missionId: 'g2.kntt.b19.practice', questId: 'g2.kntt.b19', boardId: board('04'),
  objectiveId: objective('add1'), skillId: 'add1', phase: 'practice', family: 'cargo',
  placeId: 'wind-station', anchorId: 'u2:wind-station:regroup-add1',
  returnAnchor: landing('wind-station'), ruleVersion: 1, contentVersion: 1,
  variants: [
    { variantId: 'cargo-47-8', initial: 47, incoming: 8 },
    { variantId: 'cargo-36-7', initial: 36, incoming: 7 },
    { variantId: 'cargo-28-4', initial: 28, incoming: 4 },
  ],
  hints: ['Mỗi bó có mười thùng.', 'Sáu thùng thêm bốn thùng thì vừa một bó.',
    'Thử gom mười thùng lẻ thành một bó rồi xếp tiếp nhé.'],
  worldEffect: 'raise-flag', grants: [], independent: false,
});
export const bayDefinition = freeze({
  missionId:'g2.kntt.b02.practice', questId:'g2.kntt.b02', boardId:board('01'),
  objectiveId:objective('line'), skillId:'line', phase:'practice', family:'ray',
  placeId:'turtle-bay', anchorId:'u2:turtle-bay:raft',
  returnAnchor:landing('turtle-bay'), ruleVersion:1, contentVersion:1,
  variants:[{variantId:'raft-1-plus-3', origin:0, step:1, count:6, start:1, jumps:3}],
  hints:['Mỗi khoảng giữa hai vạch là một bước.', 'Đừng tính chỗ bè đang đứng.',
    'Từ vạch 1, đếm ba khoảng về bên phải nhé.'],
  worldEffect:'reach-shore', grants:[], independent:false,
});
export const bridgeDefinition = freeze({
  missionId:'g2.kntt.b57.practice', questId:'g2.kntt.b57', boardId:board('11'),
  objectiveId:objective('lengthcalc'), skillId:'lengthcalc', phase:'practice', family:'span',
  placeId:'cloud-bridge', anchorId:'u2:cloud-bridge:planks',
  returnAnchor:landing('cloud-bridge'), ruleVersion:1, contentVersion:1,
  variants:[{variantId:'span-8', span:8, lengths:[3,5,4,4]}],
  hints:['Đo từ vạch 0 tới vạch 8.', 'Hai mép ván phải chạm nhau.',
    'Ván đầu dài 3 cm thì ván sau bắt đầu từ vạch 3.'],
  worldEffect:'cross-bridge', grants:[], independent:false,
});
const definitions = [cargoDefinition, bayDefinition, bridgeDefinition];
export const registry = freeze({ catalogVersion: 1, places, boards, objectives, lessons, definitions });

const text = s => typeof s === 'string' && s.trim().length > 0;
const sameKeys = (a, b) => bounded(a, b.length) && a.length === b.length &&
  new Set(a).size === b.length && a.every(id => b.includes(id));
const index = (rows, key) => new Map(rows.map(row => [row[key], row]));
const boardEnds = [6, 14, 18, 24, 28, 32, 36, 45, 47, 54, 58, 63, 67, 75];
const pad = n => String(n).padStart(2, '0');
function assert(ok, message) {
  if (!ok) throw new Error('Invalid universe catalog: ' + message);
}

/** Throw with a useful build-time error. Inputs may be in any display order. */
export function validateRegistry(data = registry) {
  assert(data.catalogVersion === 1, 'version');
  for (const [key, id, count] of [['places','placeId',11], ['boards','boardId',14],
    ['lessons','questId',75], ['objectives','objectiveId',Object.keys(skills).length],
    ['definitions','missionId',definitions.length]]) {
    const rows = data[key];
    assert(bounded(rows, count) && rows.length === count && rows.every(row => token(row[id])) &&
      index(rows, id).size === count, key + ' count/duplicates');
  }
  const locations = index(data.places, 'placeId');
  const groups = index(data.boards, 'boardId');
  const goals = index(data.objectives, 'objectiveId');
  const quests = index(data.lessons, 'questId');
  for (const ref of places) {
    const p = locations.get(ref.placeId);
    assert(p && p.version === 1 && text(p.name) && p.anchorId === landing(p.placeId), ref.placeId);
    assert(sameKeys(p.exits.map(x => x.placeId), ref.exits.map(x => x.placeId)), 'exits ' + p.placeId);
    for (const edge of p.exits) {
      const dest = locations.get(edge.placeId);
      assert(dest && dest !== p && edge.anchorId === dest.anchorId && edge.returnAnchor === p.anchorId &&
        dest.exits.some(e => e.placeId === p.placeId), 'broken route ' + p.placeId);
    }
  }
  const visited = new Set(['home']);
  for (const placeId of visited) for (const e of locations.get(placeId).exits) visited.add(e.placeId);
  assert(visited.size === locations.size, 'unreachable place');
  for (const [id, , paths] of boardRows) {
    const b = groups.get(board(id));
    assert(b && text(b.name) && b.semester === (+id <= 7 ? 1 : 2) &&
      sameKeys(b.places, paths.split(' ')) && b.places.every(p => locations.has(p)), 'board ' + id);
  }
  for (const [key, skill] of Object.entries(skills)) {
    const o = goals.get(objective(key));
    assert(o && o.skillId === skill && o.evidenceGroup === o.objectiveId, 'objective ' + key);
  }
  const path = new Set(), done = new Set(), used = new Set();
  function visit(id) {
    if (done.has(id)) return;
    const q = quests.get(id);
    assert(q && !path.has(id), 'missing or cyclic dependency ' + id);
    path.add(id);
    for (const dep of q.requires) visit(dep);
    path.delete(id);
    done.add(id);
  }
  for (let n = 1; n <= 75; n++) {
    const q = quests.get('g2.kntt.b' + pad(n));
    const owner = board(pad(1 + boardEnds.findIndex(end => n <= end)));
    assert(q && q.lessonRef === 'B' + pad(n) && q.boardId === owner && groups.has(owner), 'lesson ' + n);
    assert(text(q.action) && text(q.constraints) && bounded(q.requires, 74) &&
      new Set(q.requires).size === q.requires.length, 'brief ' + n);
    const expected = lessonRows.find(([id]) => id === pad(n))[2].split(' ').map(objective);
    assert(sameKeys(q.objectiveIds, expected), 'objectives ' + n);
    for (const key of q.objectiveIds) {
      assert(goals.has(key), 'unknown objective ' + key);
      used.add(key);
    }
    visit(q.questId);
  }
  assert(used.size === goals.size, 'orphan objective');
  for (const def of data.definitions) {
    const q = quests.get(def.questId);
    assert(q && q.boardId === def.boardId && q.objectiveIds.includes(def.objectiveId) &&
      goals.get(def.objectiveId).skillId === def.skillId &&
      groups.get(q.boardId).places.includes(def.placeId) &&
      locations.get(def.placeId).anchorId === def.returnAnchor, 'definition links');
    const ref = definitions.find(d => d.missionId === def.missionId);
    assert(ref && fields(def, Object.keys(ref)) &&
      Object.keys(ref).every(k => ['hints','variants','grants'].includes(k) ||
        def[k] === ref[k]), 'unknown definition');
    assert(bounded(def.hints, 3) && def.hints.length === 3 && def.hints.every(text) &&
      bounded(def.grants, 0) && sameKeys(def.variants.map(v => v.variantId),
        ref.variants.map(v => v.variantId)), 'definition data');
    if (def.family !== 'cargo') {
      assert(JSON.stringify(def.variants) === JSON.stringify(ref.variants), 'unsupported prototype variant');
      continue;
    }
    for (const v of def.variants) {
      assert(fields(v, ['variantId','initial','incoming']) && Number.isInteger(v.initial) &&
        v.initial >= 10 && Number.isInteger(v.incoming) && v.incoming >= 1 && v.incoming <= 9 &&
        v.initial + v.incoming < 100 && v.initial % 10 + v.incoming >= 10 &&
        v.variantId === 'cargo-' + v.initial + '-' + v.incoming, 'cargo domain');
    }
  }
  return true;
}
