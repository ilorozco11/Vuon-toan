import test from 'node:test';
import assert from 'node:assert/strict';
import { registry, validateRegistry, archipelagoPlaces } from '../dist/universe/registry.js';
import { legacyCrosswalk, legacySuggestion, validateCrosswalk } from '../dist/universe/legacy.js';
import { catalogIdentity, checkUniverse } from '../scripts/check-universe.mjs';

const copy = () => structuredClone(registry);
test('P0: 14 boards, 75 distinct quests, boundaries and 11 reachable places, not 75 shipped missions', () => {
  checkUniverse();
  const expected = [[1,6],[7,14],[15,18],[19,24],[25,28],[29,32],[33,36],
    [37,45],[46,47],[48,54],[55,58],[59,63],[64,67],[68,75]];
  for (const [index, [start, end]] of expected.entries()) {
    const id = 'board.g2.kntt.' + String(index + 1).padStart(2, '0');
    const rows = registry.lessons.filter(l => l.boardId === id);
    assert.equal(rows.length, end - start + 1);
    assert.equal(registry.boards.find(b => b.boardId === id).semester, start <= 36 ? 1 : 2);
    for (let n = start; n <= end; n++) {
      const ref = 'B' + String(n).padStart(2, '0');
      const row = rows.find(l => l.lessonRef === ref);
      assert.equal(row.questId, 'g2.kntt.' + ref.toLowerCase());
      assert.ok(row.action && row.constraints && row.objectiveIds.length);
    }
  }
  const objectives = ref => registry.lessons.find(q => q.lessonRef === ref).objectiveIds;
  assert.ok(objectives('B21').includes(objectives('B19')[0]));
  assert.deepEqual(objectives('B41'), ['g2.objective.share','g2.objective.pack']);
  assert.ok(['kg','litre','clock','calendar'].every(key => objectives('B36').includes('g2.objective.' + key)));
  assert.deepEqual(registry.definitions.map(d => d.family), ['cargo','ray','span']);
  assert.equal(catalogIdentity({...registry, definitions:[registry.definitions[0]]}),
    'ea6f9651b7db68aaae78f2bfc02c3f95e5d776e3eaf0a22e811fcd988799c33c');
  assert.equal(registry.places.length, 11);
  assert.deepEqual(Object.values(archipelagoPlaces), ['tide-isle','light-song-cave','curious-grove','wind-kingdom']);
  assert.throws(() => registry.lessons[0].objectiveIds.push('oops'), TypeError);
  const shuffled = copy();
  for (const rows of Object.values(shuffled)) if (Array.isArray(rows)) rows.reverse();
  assert.equal(validateRegistry(shuffled), true);
  assert.equal(catalogIdentity(shuffled, [...legacyCrosswalk].reverse()), catalogIdentity());
});

test('P0: fail closed on data gaps, double counting, missing returns, cycles or unsupported rules', () => {
  for (const mutate of [
    d => d.lessons.pop(), d => d.boards.pop(), d => d.objectives.pop(),
    d => d.lessons[0].lessonRef = 'B02', d => d.lessons[36].boardId = 'board.g2.kntt.07',
    d => d.lessons[36].questId = 'g2.kntt.b36', d => d.lessons[0].objectiveIds = [],
    d => d.lessons[0].objectiveIds.push(d.lessons[0].objectiveIds[0]),
    d => d.lessons[0].requires.push('gone'),
    d => { d.lessons[0].requires.push('g2.kntt.b02'); d.lessons[1].requires.push('g2.kntt.b01'); },
    d => d.places.pop(), d => d.places[0].exits.pop(), d => d.places[0].exits[0].returnAnchor = '',
    d => d.places[0].exits[0].placeId = 'missing', d => d.definitions[0].returnAnchor = 'bad',
    d => d.definitions[0].ruleVersion++, d => d.definitions[0].grants.push('m01'),
    d => d.definitions[0].variants[0].incoming = 2, d => d.definitions[0].correct = true,
  ]) {
    const data = copy();
    mutate(data);
    assert.throws(() => validateRegistry(data), /Invalid universe catalog/);
  }
});

test('P0: 272 v16 IDs are version/source/skill scoped, never scores or pilot awards', () => {
  assert.equal(legacyCrosswalk.length, 272);
  assert.equal(validateCrosswalk([...legacyCrosswalk].reverse()), true);
  const lookup = legacySuggestion(16, 'lesson', 37, 'pairs10');
  assert.equal(lookup.relation, 'overlap');
  assert.deepEqual(lookup.objectiveIds, ['g2.objective.add20']);
  assert.equal(legacySuggestion(16, 'lesson', 37, 'multmeaning'), null);
  assert.equal(legacySuggestion(15, 'lesson', 37, 'pairs10'), null);
  assert.equal(legacySuggestion(16, 'lesson', 49, 'multmeaning').objectiveIds[0], 'g2.objective.multmeaning');
  assert.equal(legacySuggestion(16, 'stage', 'line:1:1', null).relation, 'legacy-only');
  assert.equal(legacySuggestion(16, 'pilot', 'ga-gio', 'add1'), null);
  const bad = structuredClone(legacyCrosswalk);
  bad.find(r => r.source === 'lesson' && r.id === 37).objectiveIds = ['g2.objective.multmeaning'];
  assert.throws(() => validateCrosswalk(bad));
});
