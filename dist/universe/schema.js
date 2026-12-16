import { fieldDefinition } from './term1/catalog.js';
import { registry } from './registry.js';
import { bounded, fields, record, uint } from './contracts.js';
import { validRun, describeRun } from './mission.js';

// In-memory rehearsal only. No import into the v16 application, no storage
// writes, no sync calls, no claims of independent work for a guided fixture.
const slot = id => typeof id === 'string' && /^world-[123]$/.test(id);
const empty = value => record(value) && Object.keys(value).length === 0;
export function emptyUniverse(buildSlotId) {
  if (!slot(buildSlotId)) throw Error('Unknown build slot');
  return {
    format: 1, catalogVersion: registry.catalogVersion,
    location: { placeId: 'home', anchorId: 'u2:home:arrival', buildSlotId, cameraPreset: 'arrival' },
    activeRunId: null, runs: [], milestones: {}, grants: {},
    evidence: { days: {}, objectiveAnchors: {} }, creations: {},
  };
}

export function validUniverse(data, activeWorldId) {
  if (!fields(data, ['format','catalogVersion','location','activeRunId','runs','milestones',
    'grants','evidence','creations']) || data.format !== 1 || data.catalogVersion !== registry.catalogVersion ||
    !fields(data.location, ['placeId','anchorId','buildSlotId','cameraPreset'])) return false;
  const { placeId, anchorId, buildSlotId, cameraPreset } = data.location;
  if (!slot(buildSlotId) || buildSlotId !== activeWorldId || cameraPreset !== 'arrival' ||
    !registry.places.some(p => p.placeId === placeId && p.anchorId === anchorId)) return false;
  if (!bounded(data.runs, 3) || !data.runs.every(run => validRun(run) && run.status === 'active') ||
    new Set(data.runs.map(run => run.runId)).size !== data.runs.length ||
    (data.activeRunId !== null && !data.runs.some(run => run.runId === data.activeRunId &&
      run.returnAnchor === anchorId))) return false;
  // Undeclared grant IDs, evidence, milestones and blueprints are rejected
  // rather than silently discarded or accepted before their readers exist.
  return empty(data.milestones) && empty(data.grants) && empty(data.creations) &&
    fields(data.evidence, ['days','objectiveAnchors']) &&
    empty(data.evidence.days) && empty(data.evidence.objectiveAnchors);
}

/** Validate a single candidate before the E05 ledger. A valid observation
 * is not a mastery claim. Local dates retain the recording device's offset. */
export function validObservation(o, run) {
  if (!validRun(run) || run.firstCheck === null || !fields(o, ['objectiveId','family','fingerprint',
    'localDay','checkedAtMs','offsetMinutes','firstOutcome','maxHint','corrected','context'])) return false;
  const def = fieldDefinition(run.missionId) ?? registry.definitions.find(d => d.missionId === run.missionId);
  if (o.objectiveId !== def.objectiveId || o.family !== def.family ||
    o.fingerprint !== describeRun(run).fingerprint || o.firstOutcome !== run.firstCheck ||
    o.maxHint !== run.maxHint || o.corrected !== (run.firstCheck === 'incorrect' && run.status === 'complete') ||
    !['practice','transfer','family','free'].includes(o.context) ||
    !uint(o.checkedAtMs, 253402300799999) || !Number.isInteger(o.offsetMinutes) ||
    o.offsetMinutes < -720 || o.offsetMinutes > 840) return false;
  const local = o.checkedAtMs + o.offsetMinutes * 60000;
  return uint(local, 253402300799999) && o.localDay === new Date(local).toISOString().slice(0, 10);
}
