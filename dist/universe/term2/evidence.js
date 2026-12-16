import { routeInfo } from '../fields.js';

export const day=86400000;
// Only genuine changes of representation go here. The mode name, lesson
// number, changing a colour or moving the same board never qualifies.
export function representation(d) {
  if(d.kind==='lamps') return 'strings';
  if(d.kind==='holds') return 'ship';
  if(d.lesson===69) return 'fence';
  if(d.kind==='multmeaning' && d.lesson===75) return 'beds';
  return d.objectiveId;
}

// The immutable stamps are in submission order. Sorting by date instead
// would silently turn a clock rollback or imported future into progress.
export function markTransfers(state,rows,now=Date.now()) {
  const byId=new Map(rows.map(o=>[o.runId,o]));
  let high=0;
  const groups=new Map();
  for(const stamp of state.stamps??[]) {
    const row=byId.get(stamp.id);
    const valid=Number.isSafeInteger(stamp.checkedAtMs) && stamp.checkedAtMs>=high && stamp.checkedAtMs<=now;
    high=Math.max(high,stamp.checkedAtMs);
    if(!row?.independent || !valid) continue;
    const rep=representation(routeInfo(row.key).d);
    const previous=groups.get(row.objectiveId)??[];
    if(previous.length>=2 && stamp.checkedAtMs-previous.at(-1).time>=day &&
      previous.slice(-2).every(r=>r.rep!==rep))
      row.context='transfer';
    previous.push({rep,time:stamp.checkedAtMs});
    groups.set(row.objectiveId,previous);
  }
  return rows;
}
