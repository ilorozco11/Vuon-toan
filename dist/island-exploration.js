import {missionPassed} from './island-rules.js';

// Exploration missions use stable identifiers so saved progress remains portable.
export const EXPLORATION_REGIONS = [
  {id:'turtle-bay', name:'Vịnh Rùa Con', icon:'🐢', reward:'Tượng Rùa đội lá', missions:[
    ['Đếm rùa lên bãi','number','ten'], ['Ghép đàn đủ 10','pairs10','ten'],
    ['Dẫn rùa qua đá','line','line'], ['Chia rùa lên hai bè','div2','groups']
  ]},
  {id:'firefly-forest', name:'Rừng Đom Đóm', icon:'✨', reward:'Lọ đom đóm', missions:[
    ['Đếm cánh theo đôi','mult2','groups'], ['Treo đèn theo nhóm 5','mult5','groups'],
    ['Chia hạt sáng cho tổ','div5','groups'], ['Tìm lối nhiều đom đóm','pictograph',null]
  ]},
  {id:'floating-market', name:'Chợ Nổi Cáo Nâu', icon:'🦊', reward:'Thuyền chở trái cây', missions:[
    ['Cân giỏ quả','kg','shop'], ['Đong nước','litre','shop'],
    ['Chọn tiền trả đúng','money','wallet'], ['Tính tiền thừa','money','wallet']
  ]},
  {id:'cloud-bridge', name:'Xưởng Cầu Mây', icon:'🌉', reward:'Mô hình cầu mây', missions:[
    ['Ghép mặt cầu','flatshapes','shape'], ['Đo tấm ván','lengthcalc','shape'],
    ['Chọn ván vừa khe cầu','lengthcalc','shape'], ['Đo đường qua suối','lengthcalc','shape']
  ]},
  {id:'wind-station', name:'Ga Tàu Gió', icon:'🚂', reward:'Đầu tàu gió', missions:[
    ['Xếp toa theo số','order1000','place1000'], ['Ghép kiện hàng','place1000','place1000'],
    ['Chỉnh đồng hồ ga','clockquarter','clock15'], ['Tìm ngày khởi hành','calendarfull','time']
  ]},
  {id:'star-observatory', name:'Đài Sao', icon:'🔭', reward:'Kính thiên văn', missions:[
    ['Tìm thấu kính','solids','shape'], ['Kiểm đếm sao','tally',null],
    ['Đọc biểu đồ chòm sao','pictograph',null], ['Thắp sáng đài sao','missingadd','ten']
  ]}
].map(region => ({...region, missions:region.missions.map(([title, skill, activity], index) => ({
  id:`${region.id}-${index + 1}`, region:region.id, title, skill, activity
}))}));

export const EXPLORATION_MISSIONS = EXPLORATION_REGIONS.flatMap(region => region.missions);

export function explorationUnlocked(island, id) {
  const mission = EXPLORATION_MISSIONS.find(item => item.id === id);
  if (!mission || !missionPassed(island, 'm01')) return false;
  const region = EXPLORATION_REGIONS.find(item => item.id === mission.region);
  const index = region.missions.findIndex(item => item.id === id);
  return index === 0 || island.exploration?.[region.missions[index - 1].id]?.completed === true;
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
  const wasLit = region.missions.every(mission => island.exploration?.[mission.id]?.completed);
  const old = island.exploration?.[id];
  const best = Math.max(old?.best ?? 0, score);
  const records = island.exploration || (island.exploration = {});
  records[id] = {best, completed:best >= 2, attempts:(old?.attempts || 0) + 1,...(old?.showcase?{showcase:true}:{})};
  const lit = region.missions.every(mission => records[mission.id]?.completed);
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

/** The six lights are derived from saved results, not from opening the map. */
export function explorationLights(island) {
  return EXPLORATION_REGIONS.map(region => ({
    region:region.id,
    lit:region.missions.every(mission => island.exploration?.[mission.id]?.completed === true)
  }));
}

const showcaseMilestones=Object.freeze({'cloud-bridge':'cloud-bridge-3','wind-station':'wind-station-1','floating-market':'floating-market-4'});
export const completedShowcases=island=>Object.keys(showcaseMilestones).filter(region=>island.exploration?.[showcaseMilestones[region]]?.showcase===true);
export function recordShowcase(island,id,featuredCorrect){
 const region=Object.keys(showcaseMilestones).find(key=>showcaseMilestones[key]===id);
 const record=island.exploration?.[id];
 if(featuredCorrect!==true||!region||!record?.completed||record.showcase)return null;
 record.showcase=true;
 return region;
}
export const EXPLORATION_COLORS = ['#6cbb99','#e8be62','#ee947c','#7dc7db','#ad9ad8','#e3a2bc'];
export const explorationMission = id => EXPLORATION_MISSIONS.find(mission => mission.id === id);
export const explorationRegion = id => EXPLORATION_REGIONS.find(region => region.id === id);
export const explorationRewardId = id => 'gift-' + id;
export const explorationDecor = EXPLORATION_REGIONS.map(region =>
  [explorationRewardId(region.id), region.reward, region.icon]);
export const allLights = island => explorationLights(island).every(light => light.lit);

export function dailyExploration(day) {
  const index = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
  return EXPLORATION_MISSIONS[((index % 24) + 24) % 24];
}
