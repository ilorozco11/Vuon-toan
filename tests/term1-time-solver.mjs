import { time } from '../dist/universe/term1/time.js';

// Search only moves exposed to the child. Expected dates and angles are
// tested separately, without trusting this solver or the scene's grader.
export function solution(kind,level,seed,lesson) {
  const task=time(kind,level,seed,lesson);
  const queue=[[task.initial,[]]], visited=new Set();
  for (const [state,path] of queue) {
    const key=JSON.stringify(state);
    if (visited.has(key)) continue;
    visited.add(key);
    const view=task.describe(state);
    if (view.ready&&view.attempted) return path;
    for (const {id,next} of view.moves) if (next) queue.push([next,[...path,id]]);
  }
  throw Error('Unreachable time task: '+task.prompt);
}
