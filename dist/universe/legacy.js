// Build/compatibility-only bridge. Never used to award credit or migrate a score.
import { lessons } from '../content.js';
import { MISSIONS } from '../island-catalog.js';
import { EXPLORATION_MISSIONS } from '../exploration-catalog.js';
import { HARBOR_MISSIONS, HARBOR_TEMPLATES } from '../harbor-catalog.js';
import { worlds, stageKey } from '../quests.js';
import { catalog } from '../archipelago-catalog.js';
import { registry } from './registry.js';
import { freeze, fields } from './contracts.js';

// Use skill meaning, never an implicit 37 -> B37 or old island/mission order.
const overlap = {
  review1: 'number terms nocarry', mix20: 'add20 story20', review20: 'add20 sub20 moreless',
  measure: 'kg litre', addmix: 'add1 add2', mix100: 'add1 add2 sub1 sub2',
  geometry: 'lines shapes flatshapes draw', time: 'clock calendar',
  finalcalc: 'nocarry add1 add2 sub1 sub2 add20 sub20', finalmeasure: 'kg litre clock calendar',
  pairs10: 'add20', pairs100: 'add1 add2', clockquarter: 'clock', calendarfull: 'calendar',
  massvolume1000: 'kg litre', realpractice: 'measurechoice tally', next1000: 'compare1000',
};
// Old stages aggregate several skills into one score. No unique mapping.
const stages = worlds.flatMap(world => [1,2,3].flatMap(level =>
  [1,2,3,4].map(round => ({ id: stageKey(world.id, level, round), skill: null }))));
const sources = {
  stage: stages,
  lesson: lessons, island: MISSIONS, exploration: EXPLORATION_MISSIONS,
  harbor: [...HARBOR_MISSIONS, ...HARBOR_TEMPLATES], archipelago: catalog(0),
};
function entry(source, {id, skill}) {
  const skills = skill === null ? [] : Object.hasOwn(overlap, skill) ? overlap[skill].split(' ') : [skill];
  const objectiveIds = registry.objectives.filter(o => skills.includes(o.skillId)).map(o => o.objectiveId);
  // Equivalent subject matter is still only a suggestion, not evidence.
  const relation = !objectiveIds.length ? 'legacy-only'
    : source === 'lesson' && ['add1','add2','sub1','sub2','mult2','mult5','div2','div5'].includes(skill)
      ? 'exact' : 'overlap';
  return { legacyVersion: 16, source, id, skill, objectiveIds, relation };
}
export const legacyCrosswalk = freeze(Object.entries(sources)
  .flatMap(([source, rows]) => rows.map(row => entry(source, row))));

export function legacySuggestion(legacyVersion, source, id, skill) {
  return legacyCrosswalk.find(x => x.legacyVersion === legacyVersion && x.source === source &&
    x.id === id && x.skill === skill) ?? null;
}

export function validateCrosswalk(rows = legacyCrosswalk) {
  const expected = { stage: 72, lesson: 84, island: 12, exploration: 24, harbor: 48, archipelago: 32 };
  const seen = new Set();
  if (rows.length !== 272) throw Error('Invalid v16 crosswalk size');
  for (const row of rows) {
    const ref = legacySuggestion(row.legacyVersion, row.source, row.id, row.skill);
    const key = row.source + ':' + row.id;
    if (!ref || seen.has(key) || !fields(row, Object.keys(ref)) || row.relation !== ref.relation ||
      !Array.isArray(row.objectiveIds) || row.objectiveIds.length !== ref.objectiveIds.length ||
      !ref.objectiveIds.every(id => row.objectiveIds.includes(id))) throw Error('Invalid legacy key ' + key);
    seen.add(key);
    expected[row.source]--;
  }
  if (Object.values(expected).some(Boolean) || !legacySuggestion(16, 'lesson', 37, 'pairs10') ||
    legacySuggestion(16, 'lesson', 37, 'pairs10').objectiveIds.includes('g2.objective.multmeaning'))
    throw Error('Unexpected v16 catalog');
  return true;
}
