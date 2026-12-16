import { bayRules, bridgeRules } from './shore-rules.js';
import { cargoRules } from './cargo.js';
import { bounded, fields, freeze, token, uint } from './contracts.js';
import { fieldRules } from './term1/rules.js';
import { fieldDefinition } from './fields.js';
import { registry } from './registry.js';

// Pin by mission, content AND rule version. Never fall back to the latest
// rules for a paused run. New families register their own pure operations.
const families = new Map([['field:1', fieldRules], ['cargo:1', cargoRules], ['ray:1', bayRules], ['span:1', bridgeRules]]);
export const maxRunEvents = 256;
const runFields = ['runId','missionId','ruleVersion','contentVersion','variantId','seed',
  'seq','steps','maxHint','firstCheck','status','returnAnchor'];
const eventTypes = new Set(['move','bundle','check','undo','hint']);
function legalEvent(step, extra = []) {
  return eventTypes.has(step?.type) &&
    fields(step, [...extra, 'type', ...(step.type === 'move' ? ['targetId'] : [])]);
}

export function createRun(def, options) {
  if (!def || (!registry.definitions.includes(def) && fieldDefinition(def.missionId) !== def) || !fields(options, ['runId','variantId','seed']) ||
    !token(options.runId) || !uint(options.seed) || (def.table && def.fixedSeed!==options.seed) ||
    !def.variants.some(v => v.variantId === options.variantId)) return null;
  const { missionId, ruleVersion, contentVersion, returnAnchor } = def;
  return freeze({ ...options, missionId, ruleVersion, contentVersion, returnAnchor,
    seq: 0, steps: [], maxHint: 0, firstCheck: null, status: 'active' });
}

// steps is a bounded semantic event stream; undo only rewinds physical work.
// maxHint, firstCheck and completion are derived on reload, never trusted.
function apply(session, event) {
  if (session.status !== 'active' || !legalEvent(event)) return false;
  const { rules, problem, physical } = session;
  if (event.type === 'hint') {
    if (session.maxHint === (problem.hints ?? session.def.hints).length) return false;
    session.maxHint++;
  } else if (event.type === 'check') {
    const check = rules.check(problem, rules.replay(problem, physical));
    // Trying the horn before loading all crates isn't a math submission.
    if (check.reason === 'unfinished') return false;
    if (check.ready) session.status = 'complete';
    else if (session.lastCheckAt === physical) return false;
    session.firstCheck ??= check.ready ? 'correct' : 'incorrect';
    session.lastCheckAt = physical;
  } else {
    const next = rules.reduce(problem, physical, event);
    if (!next) return false;
    session.physical = next;
  }
  return true;
}
// Never leave a full journal with no way to finish. Near the cap, retain
// enough room for a legal finish (including required undos).
function canFinish(session, seq) {
  if (session.status === 'complete') return true;
  const remaining = session.rules.reserve?.(session.problem, session.physical)
    ?? session.problem.incoming + 2 - session.physical.length;
  return seq + remaining <= maxRunEvents;
}
function restore(run) {
  if (!fields(run, runFields) || !token(run.runId) || !uint(run.seed) ||
    !bounded(run.steps, maxRunEvents) || run.seq !== run.steps.length) return null;
  const def = fieldDefinition(run.missionId) ?? registry.definitions.find(d => d.missionId === run.missionId);
  if (def?.contentVersion !== run.contentVersion || def?.ruleVersion !== run.ruleVersion) return null;
  if (!def || run.returnAnchor !== def.returnAnchor) return null;
  const rules = families.get(def.family + ':' + def.ruleVersion);
  const problem = rules?.make(def, run.variantId, run.seed);
  if (!problem) return null;
  const session = { def, rules, problem, physical: [], maxHint: 0, firstCheck: null, status: 'active' };
  for (const [i, event] of run.steps.entries()) {
    if (!apply(session, event) || !canFinish(session, i + 1)) return null;
  }
  if (run.status !== session.status || run.maxHint !== session.maxHint ||
    run.firstCheck !== session.firstCheck) return null;
  return session;
}
export const validRun = run => restore(run) !== null;

export function describeRun(run) {
  const session = restore(run);
  if (!session) return null;
  const { def, rules, problem, physical, maxHint } = session;
  const position = rules.replay(problem, physical);
  const view = rules.describe(problem, position);
  if (run.status === 'complete') Object.assign(view, { actions: [], hitAreas: [], primary: null });
  else if (maxHint < (problem.hints ?? def.hints).length) view.actions.push({type: 'hint'});
  const available = view.actions.filter(action => {
    const draft = { ...session };
    return apply(draft, action) && canFinish(draft, run.seq + 1);
  });
  const nearLimit = run.seq + (problem.incoming ?? 3) + 2 >= maxRunEvents;
  view.actions = available;
  view.hitAreas = available.filter(a => a.targetId).map(a => a.targetId);
  if (!available.some(a => a.type === view.primary)) view.primary = available[0]?.type ?? null;
  return freeze({ ...view, position, nearLimit, fingerprint: problem.fingerprint,
    hint: maxHint ? (problem.hints ?? def.hints)[maxHint - 1] : null, check: rules.check(problem, position) });
}

/** A candidate, never a save. Only render it after the caller has committed it. */
export function transition(run, action) {
  const session = restore(run);
  const blocked = reason => ({ ok: false, reason, run });
  if (!session) return blocked('invalid-run');
  if (action?.runId !== run.runId || action.expectedSeq !== run.seq) return blocked('stale');
  if (!legalEvent(action, ['runId','expectedSeq'])) return blocked('invalid-event');
  if (run.seq >= maxRunEvents) return blocked('event-limit');
  const { runId, expectedSeq, ...event } = action;
  if (!apply(session, event)) return blocked('blocked');
  if (!canFinish(session, run.seq + 1)) return blocked('event-limit');
  const { maxHint, firstCheck, status } = session;
  // Copy untrusted JSON so freezing a candidate never mutates its input.
  const steps = [...run.steps.map(step => ({ ...step })), event];
  return { ok: true, run: freeze({ ...run, steps, seq: expectedSeq + 1, maxHint, firstCheck, status }) };
}
