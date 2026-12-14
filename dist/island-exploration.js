import {missionPassed} from './island-rules.js';

import {EXPLORATION_MISSIONS, EXPLORATION_REGIONS, explorationMission, explorationRegion, showcaseMilestones} from './exploration-catalog.js';
export {EXPLORATION_MISSIONS, EXPLORATION_REGIONS, EXPLORATION_COLORS, explorationMission, explorationRegion, showcaseMilestones} from './exploration-catalog.js';

export function explorationUnlocked(island, id) {
  const mission = explorationMission(id);
  if (!mission || !missionPassed(island, 'm01')) return false;
  return !mission.requires || island.exploration?.[mission.requires]?.completed === true;
}

export function validExploration(island) {
  const records = island.exploration;
  if (island.beacon !== undefined && (island.beacon !== true || !records)) return false;
  if (records === undefined) return true;
  if (!records || typeof records !== 'object' || Array.isArray(records)) return false;
  return (!island.beacon || allLights(island)) && Object.entries(records).every(([id, record]) =>
    explorationUnlocked(island, id) && record && typeof record === 'object' &&
    Number.isInteger(record.best) && record.best >= 0 && record.best <= 3 &&
    record.completed === (record.best >= 2) &&
    (record.showcase===undefined||(record.showcase===true&&record.completed&&Object.values(showcaseMilestones).includes(id))) &&
    Number.isSafeInteger(record.attempts) && record.attempts > 0
  );
}

export function recordExploration(island, id, score) {
  if (!explorationUnlocked(island, id)) throw Error('Nhiệm vụ này chưa mở.');
  if (!Number.isInteger(score) || score < 0 || score > 3) throw Error('Kết quả không hợp lệ.');
  const region = explorationRegion(explorationMission(id).region);
  const wasLit = regionProgress(island,region).lit;
  const old = island.exploration?.[id];
  const best = Math.max(old?.best ?? 0, score);
  const records = island.exploration || (island.exploration = {});
  records[id] = {best, completed:best >= 2, attempts:(old?.attempts || 0) + 1,...(old?.showcase?{showcase:true}:{})};
  const lit = regionProgress(island,region).lit;
  return {passed:score >= 2, newlyCompleted:!old?.completed && score >= 2,
    newRewards:lit && !wasLit ? [explorationRewardId(region.id)] : []};
}

/** Return the next available mission in a region, including a previously failed attempt. */
export function nextExplorationMission(island, regionId) {
  const region = EXPLORATION_REGIONS.find(item => item.id === regionId);
  if (!region) return null;
  return region.missions.find(mission =>
    explorationUnlocked(island, mission.id) && !island.exploration?.[mission.id]?.completed
  ) || null;
}

// Read-only gameplay report. Rewards and learning evidence are handled separately.
export function regionProgress(island, region) {
  const completed = region.missions.filter(m => island.exploration?.[m.id]?.completed === true);
  const total = region.missions.length;
  return {region:region.id, completed, total, lit:completed.length === total};
}

export function explorationProgress(island, regions = EXPLORATION_REGIONS) {
  const rows = regions.map(region => regionProgress(island, region));
  const done = rows.reduce((n, row) => n + row.completed.length, 0);
  const total = rows.reduce((n, row) => n + row.total, 0);
  return {rows, done, total, lit:rows.filter(row => row.lit).length};
}

export function explorationLights(island) {
  return explorationProgress(island).rows.map(({region,lit}) => ({region,lit}));
}

export const completedShowcases=island=>Object.keys(showcaseMilestones).filter(region=>island.exploration?.[showcaseMilestones[region]]?.showcase===true);
// A previous best score is not evidence that this attempt passed.
export function recordShowcase(island,id,featuredCorrect,attemptPassed){
 const region=Object.keys(showcaseMilestones).find(key=>showcaseMilestones[key]===id);
 const record=island.exploration?.[id];
 if(attemptPassed!==true||featuredCorrect!==true||!region||!record?.completed||record.showcase)return null;
 record.showcase=true;
 return region;
}
export const explorationRewardId = id => 'gift-' + id;
export const explorationDecor = EXPLORATION_REGIONS.map(region =>
  [explorationRewardId(region.id), region.reward, region.icon]);
export const allLights = island => explorationLights(island).every(light => light.lit);

export function dailyExploration(day) {
  const index = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
  const count = EXPLORATION_MISSIONS.length;
  return EXPLORATION_MISSIONS[((index % count) + count) % count];
}
