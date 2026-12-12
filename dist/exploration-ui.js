import {archLabel} from './archipelago-ui.js';
import {EXPLORATION_REGIONS, EXPLORATION_COLORS, explorationMission, explorationRegion,
  explorationLights, explorationUnlocked, nextExplorationMission, dailyExploration, explorationRewardId} from './island-exploration.js';
import {missionPassed} from './island-rules.js';
import {objectArt} from './island-scene.js';

const landmarks = [
  ['🐢','🍃','🪨','🛶'], ['🪲','🏮','✨','🌳'], ['🍎','🫗','🧺','⛵'],
  ['🧩','📏','🪵','🌉'], ['🚃','📦','🕰️','🚂'], ['🔭','🗒️','🌟','🌌']
];

const stories = [
  'Rùa Con muốn dẫn cả đàn qua vịnh. Bé giúp các bạn tìm đường và chèo bè sang bờ nhé!',
  'Đom đóm đang chuẩn bị hội đèn. Bé giúp chia hạt sáng và tìm lối rực rỡ nhất.',
  'Cáo Nâu vừa mở phiên chợ trên sông. Mình cân quả, đong nước và trả tiền cùng Cáo nhé!',
  'Mưa làm gãy cầu qua suối. Bé cùng các bạn đo ván và ghép lại lối đi.',
  'Tàu Gió sắp rời ga. Bé xếp toa, ghép kiện hàng và tìm giờ khởi hành.',
  'Đài Sao đang chờ đêm quan sát. Bé giúp chọn thấu kính và đếm sao để thắp đài.'
];

function landmark(region, count, index) {
  return `<div class="exp-terrain" aria-hidden="true"><span>${region.icon}</span><div>${landmarks[index].slice(0,count).map(icon=>`<i>${icon}</i>`).join('')}</div></div>`;
}

export function explorationMarkup(island, {regionId, pending, day, voyage, arch, harborLabel}) {
  const lights = explorationLights(island);
  const region = explorationRegion(regionId);
  const unlocked = missionPassed(island,'m01');
  const done = Object.values(island.exploration || {}).filter(record=>record.completed).length;
  const active = explorationMission(pending);
  const lit = lights.filter(light=>light.lit).length;
  const primary = arch?.recent ? "archipelago" : pending ? "lesson" : lit===6 && !island.beacon ? "beacon" : "harbor";
  const daily = island.beacon && dailyExploration(day);
  if (region && unlocked) {
    const index = EXPLORATION_REGIONS.indexOf(region);
    const count = region.missions.filter(mission=>island.exploration?.[mission.id]?.completed).length;
    const next = nextExplorationMission(island,region.id);
    return `<section class="creative-mission-page expedition" style="--exp-color:${EXPLORATION_COLORS[index]}">
      <button class="text-btn" data-act="exp-map">← Hải đồ</button>
      <header class="exp-region-header">${landmark(region,count,index)}
        <div><h2 tabindex="-1">${region.name}</h2><p>${count}/4 thử thách đã qua</p><p>${stories[index]}</p></div>
      </header>
      <div class="exp-mission-list">${region.missions.map(mission=>{
        const record = island.exploration?.[mission.id];
        const available = explorationUnlocked(island,mission.id);
        const current = active?.id === mission.id;
        return `<button class="creative-mission ${record?.completed?'complete':''} ${next?.id===mission.id?'exp-next':''}"
          data-act="mission" data-mission="${mission.id}" ${available?'':'disabled'}>
          <span aria-hidden="true">${record?.completed?'✓':available?'✦':'🔒'}</span><div><b>${mission.title}</b>
          <small>${current?'Tiếp tục lượt đang làm':record?.completed?`Tốt nhất ${record.best}/3 · Chơi lại`:available?'Tự đúng 2/3 câu':'Hoàn thành thử thách trước'}</small></div></button>`;
      }).join('')}</div>
      <p class="exp-reward">${lights[index].lit?'Đã mở':'Quà khi hoàn thành'} · ${region.reward}</p>
    </section>`;
  }
  return `<section class="creative-mission-page expedition">
    ${unlocked&&arch?`<div class="harbor-compass"><div><b>🐋 Quần đảo Kỳ Diệu</b><small>${arch.solutions.length}/24 nhiệm vụ · 4 mảnh hải đồ</small></div><button class="${primary==='archipelago'?'btn':'text-btn'}" data-act="archipelago">${archLabel(arch)} →</button></div>`:''}
    ${unlocked&&harborLabel?`<div class="harbor-compass"><div><b>⛵ Làng Cảng Hải Âu</b><small>Xây sáu bến bên vịnh</small></div>
      <button type="button" class="${primary==='harbor'?'btn':'text-btn'}" data-act="harbor" >${harborLabel} →</button></div>`:''}
    <div class="exp-map-header"><div><h2 tabindex="-1">Hải đăng Sáu Sắc</h2><p>${done}/24 nhiệm vụ khám phá · ${lit}/6 màu đèn</p></div>
      <button class="text-btn" data-act="tab" data-tab="missions">🎁 Nhiệm vụ mở khối</button></div>
    ${!unlocked?`<div class="exp-invitation"><p>Mở khối cỏ để nhận La bàn và ghé sáu địa danh.</p>
      <button class="btn" data-act="mission" data-mission="m01">Mở khối cỏ →</button></div>`:''}
    ${pending && unlocked?`<div class="exp-invitation"><button class="${primary==='lesson'?'btn':'text-btn'}" data-act="mission" data-mission="${pending}" >Tiếp tục${active?' '+active.title:''} →</button></div>`:''}
    <div class="exp-chart" aria-label="Hải đồ sáu địa danh">
      ${EXPLORATION_REGIONS.map((place,i)=>{
        const count = place.missions.filter(m=>island.exploration?.[m.id]?.completed).length;
        return `<button class="exp-place" style="--exp-color:${EXPLORATION_COLORS[i]}" data-act="exp-region"
          data-region="${place.id}" ${unlocked?'':'disabled'}>
          ${landmark(place,count,i)}<strong>${place.name}</strong><small>${count}/4 ${lights[i].lit?'· Đã thắp đèn':''}</small></button>`;
      }).join('')}
      <div class="exp-beacon ${island.beacon?'active':''}">
        <div class="exp-lighthouse" aria-hidden="true"><i></i><b></b><span></span></div>
        <div class="exp-lights" aria-label="${lit} trên 6 màu đã thắp">${lights.map((light,i)=>`<span style="--exp-color:${EXPLORATION_COLORS[i]}" class="${light.lit?'lit':''}"></span>`).join('')}</div>
        ${lit===6?`<button class="${primary==='beacon'?'btn':'text-btn'}" data-act="exp-beacon" >${island.beacon?'Xem sáu thuyền về hội':'Bật hải đăng'}</button>`:''}
        ${voyage?`<div class="exp-fleet" role="img" aria-label="Sáu chiếc thuyền đã về hội">${EXPLORATION_COLORS.map((color,i)=>`<i style="--exp-color:${color};--boat-delay:${i*110}ms">⛵</i>`).join('')}</div>`:''}
      </div>
    </div>
    ${daily?`<aside class="exp-invitation"><b>🕊 Thư từ Hải Âu</b><p>Hôm nay mình ghé lại ${explorationRegion(daily.region).name} nhé!</p>
      <button class="btn secondary" data-act="mission" data-mission="${daily.id}">Đi thăm lại →</button></aside>`:''}
  </section>`;
}

export function explorationResultMarkup(session, island) {
  const mission = explorationMission(session.islandMission);
  const region = explorationRegion(mission.region);
  const index = EXPLORATION_REGIONS.indexOf(region);
  const count = region.missions.filter(m=>island.exploration?.[m.id]?.completed).length;
  const reward = session.islandRewards?.includes(explorationRewardId(region.id));
  const passed = session.score >= 2;
  return `<div class="panel expedition exp-result" style="--exp-color:${EXPLORATION_COLORS[index]}">
    ${landmark(region,count,index)}
    <p>${region.name} · ${mission.title}</p><h1>${reward?'Một màu đèn vừa sáng!':passed?'Bé đã giúp được các bạn!':'Mình thử lại nhé!'}</h1>
    <p class="score">${session.score}/3 <small>câu tự làm đúng</small></p>
    ${reward?`<svg class="exp-reward-art" viewBox="-55 -95 110 120" aria-hidden="true">${objectArt(explorationRewardId(region.id),index)}</svg>
      <p><b>${region.reward}</b> đã có trong Kho đồ.</p>`:''}
    <div class="lesson-actions">
      ${reward?'<button class="btn" id="island-build">Mang về xây →</button>':''}
      <button class="btn ${reward||!passed?'secondary':''}" id="exp-return">Về ${region.name}</button>
      <button class="btn ${passed?'secondary':''}" id="island-replay">${passed?'Chơi lại':'Thử 3 câu mới'}</button>
    </div>
  </div>`;
}
