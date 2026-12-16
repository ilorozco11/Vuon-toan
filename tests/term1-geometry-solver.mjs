import { geometry } from '../dist/universe/term1/geometry.js';

// Traverse the child's actual controls. Tests of the geometry itself use
// separate coordinate/length oracles, not this integration helper.
export function solution(kind, level, seed, lesson) {
  const task = geometry(kind,level,seed,lesson);
  const queue = [[task.initial,[]]], seen = new Set();
  for (const [state,route] of queue) {
    const id = JSON.stringify(state.edges ? {...state,edges:[...state.edges].sort()} : state);
    if (seen.has(id)) continue;
    seen.add(id);
    const scene = task.describe(state);
    if (scene.ready && scene.attempted) return route;
    for (const m of scene.moves) if (m.next) queue.push([m.next,[...route,m.id]]);
  }
  throw new Error('Unreachable geometry task: '+task.prompt);
}
