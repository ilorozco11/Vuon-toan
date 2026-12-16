import { harvest } from '../dist/universe/term1/harvest.js';

// E2E path via legal controls only. No solver is shipped in dist.
export function solution(kind,level,seed,lesson) {
  const task = harvest(kind,level,seed,lesson);
  const queue = [[task.initial,[]]];
  const visited = new Set([JSON.stringify(task.initial)]);
  for (const [state,path] of queue) {
    const view = task.describe(state);
    if (view.ready && view.attempted) return path;
    for (const {id,next} of view.moves) {
      if (!next || visited.has(JSON.stringify(next))) continue;
      visited.add(JSON.stringify(next));
      queue.push([next,[...path,id]]);
    }
  }
  throw Error('Unreachable harvest task: '+task.prompt);
}
