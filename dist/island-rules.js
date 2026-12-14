import {islandMission, MISSIONS} from './island-catalog.js';
export const ISLAND_RULES=2;

export function missionPassed(island,id) {
  if (island?.rulesVersion !== ISLAND_RULES) return false;
  let mission = islandMission(id);
  // A malformed catalog cycle must not hang the save validator.
  for (let depth=0; mission && depth < MISSIONS.length; depth++) {
    const r = island.missions?.[mission.id];
    if (!r?.completed || !Number.isInteger(r.best) || r.best < 2 || r.best > 3) return false;
    if (!mission.requires) return true;
    mission = islandMission(mission.requires);
  }
  return false;
}
