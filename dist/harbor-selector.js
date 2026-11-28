import {skillStatus} from './curriculum.js';
import {shiftDay} from './learning-history.js';
import {HARBOR_TEMPLATES} from './harbor-catalog.js';

export function selectHarborTrip(learning, harbor, day) {
  const priority=template=>{
    const status=skillStatus(learning,template.skill);
    if (status==='learning') return 0;
    if (status==='new') return 2;
    const last=learning.skills[template.skill].samples.at(-1).day;
    return last<=shiftDay(day,-3)?1:3;
  };
  const mostRecent=Math.max(0,...Object.values(harbor.lastTrips));
  return HARBOR_TEMPLATES.slice().sort((a,b)=>{
    const lastA=harbor.lastTrips[a.id]||0, lastB=harbor.lastTrips[b.id]||0;
    // Rotate the jobs for a skill, including when only one skill needs practice.
    return Number(lastA>0&&lastA===mostRecent)-Number(lastB>0&&lastB===mostRecent)||
      priority(a)-priority(b)||lastA-lastB;
  })[0];
}
