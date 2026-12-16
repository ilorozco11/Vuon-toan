import { createHash } from 'node:crypto';
import { registry, validateRegistry, archipelagoPlaces } from '../dist/universe/registry.js';
import { legacyCrosswalk, validateCrosswalk } from '../dist/universe/legacy.js';

// A reviewed, immutable identity snapshot catches an author changing the
// catalog AND its derived values together. Display labels and menu order
// are not save IDs. Check new versions in with explicit migration tests.
export function catalogIdentity(data = registry, legacy = legacyCrosswalk) {
  const ordered = rows => rows.map(row => JSON.stringify(row)).sort();
  const snapshot = [
    data.catalogVersion, archipelagoPlaces,
    ordered(data.places.map(p => [p.placeId, p.anchorId, ordered(p.exits)])),
    ordered(data.boards.map(b => [b.boardId, b.semester, [...b.places].sort()])),
    ordered(data.lessons.map(q => [q.lessonRef, q.questId, q.boardId, [...q.objectiveIds].sort(),
      [...q.requires].sort()])),
    ordered(data.objectives), ordered(data.definitions),
    ordered(legacy.map(r => [r.legacyVersion, r.source, r.id, r.skill, r.relation, [...r.objectiveIds].sort()])),
  ];
  return createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
}

export function checkUniverse() {
  validateRegistry();
  validateCrosswalk();
  if (catalogIdentity() !== 'ea6f9651b7db68aaae78f2bfc02c3f95e5d776e3eaf0a22e811fcd988799c33c')
    throw Error('Universe v1 identity drift: review the save contract before changing the lock.');
}
