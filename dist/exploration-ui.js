import {islands, secrets, catalog} from './archipelago-catalog.js';
import {archLabel} from './archipelago-ui.js';
import {EXPLORATION_REGIONS, explorationMission, explorationRegion,
  explorationProgress, regionProgress, explorationUnlocked, nextExplorationMission, dailyExploration, explorationRewardId} from './island-exploration.js';
import {missionPassed} from './island-rules.js';
import {objectArt} from './island-scene.js';

const archStoryCount = catalog().length - secrets.length;

function landmark(region, completed) {
  return `<div class="exp-terrain" aria-hidden="true"><span>${region.icon}</span><div>${completed.map(m=>`<i>${m.landmark}</i>`).join('')}</div></div>`;
}

export function explorationMarkup(island, {regionId, pending, day, voyage, arch, harborLabel, adventure}) {
  const {rows, done, total, lit} = explorationProgress(island);
  const region = explorationRegion(regionId);
  const unlocked = missionPassed(island,'m01');
  const active = explorationMission(pending);
  const primary = arch?.recent ? "archipelago" : pending ? "lesson" : lit===rows.length && !island.beacon ? "beacon" : "harbor";
  const daily = island.beacon && dailyExploration(day);
  if (region && unlocked) {
    const row = rows.find(r => r.region === region.id);
    const next = nextExplorationMission(island,region.id);
    return `<section class="creative-mission-page expedition" style="--exp-color:${region.color}">
      <button class="text-btn" data-act="exp-map">← Hải đồ</button>
      <header class="exp-region-header">${landmark(region,row.completed)}
        <div><h2 tabindex="-1">${region.name}</h2><p>${row.completed.length}/${row.total} thử thách đã qua</p><p>${region.story}</p></div>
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
      <p class="exp-reward">${row.lit?'Đã mở':'Quà khi hoàn thành'} · ${region.reward}</p>
    </section>`;
  }
  return `<section class="creative-mission-page expedition">
    ${adventure?`<button type="button" class="gems-compass" data-act="adventure">
      <span aria-hidden="true">🐉</span><span><b>Hành trình Bảy Viên Ngọc</b><small>Rồng Lá và những người bạn</small></span><strong>→</strong></button>`:''}
    ${unlocked&&arch?`<div class="harbor-compass"><div><b>🐋 Quần đảo Kỳ Diệu</b><small>${arch.solutions.length}/${archStoryCount} nhiệm vụ · ${islands.length} mảnh hải đồ</small></div><button class="${primary==='archipelago'?'btn':'text-btn'}" data-act="archipelago">${archLabel(arch)} →</button></div>`:''}
    ${unlocked&&harborLabel?`<div class="harbor-compass"><div><b>⛵ Làng Cảng Hải Âu</b><small>Xây sáu bến bên vịnh</small></div>
      <button type="button" class="${primary==='harbor'?'btn':'text-btn'}" data-act="harbor" >${harborLabel} →</button></div>`:''}
    <div class="exp-map-header"><div><h2 tabindex="-1">Hải đăng Sáu Sắc</h2><p>${done}/${total} nhiệm vụ khám phá · ${lit}/${rows.length} màu đèn</p></div>
      <button class="text-btn" data-act="tab" data-tab="missions">🎁 Nhiệm vụ mở khối</button></div>
    ${!unlocked?`<div class="exp-invitation"><p>Mở khối cỏ để nhận La bàn và ghé sáu địa danh.</p>
      <button class="btn" data-act="mission" data-mission="m01">Mở khối cỏ →</button></div>`:''}
    ${pending && unlocked?`<div class="exp-invitation"><button class="${primary==='lesson'?'btn':'text-btn'}" data-act="mission" data-mission="${pending}" >Tiếp tục${active?' '+active.title:''} →</button></div>`:''}
    <div class="exp-chart" aria-label="Hải đồ sáu địa danh">
      ${EXPLORATION_REGIONS.map((place,i)=>{
        const row = rows[i];
        return `<button class="exp-place" style="--exp-color:${place.color}" data-act="exp-region"
          data-region="${place.id}" ${unlocked?'':'disabled'}>
          ${landmark(place,row.completed)}<strong>${place.name}</strong><small>${row.completed.length}/${row.total} ${row.lit?'· Đã thắp đèn':''}</small></button>`;
      }).join('')}
      <div class="exp-beacon ${island.beacon?'active':''}">
        <div class="exp-lighthouse" aria-hidden="true"><i></i><b></b><span></span></div>
        <div class="exp-lights" aria-label="${lit} trên ${rows.length} màu đã thắp">${rows.map((light,i)=>`<span style="--exp-color:${EXPLORATION_REGIONS[i].color}" class="${light.lit?'lit':''}"></span>`).join('')}</div>
        ${lit===rows.length?`<button class="${primary==='beacon'?'btn':'text-btn'}" data-act="exp-beacon" >${island.beacon?'Xem sáu thuyền về hội':'Bật hải đăng'}</button>`:''}
        ${voyage?`<div class="exp-fleet" role="img" aria-label="Sáu chiếc thuyền đã về hội">${EXPLORATION_REGIONS.map(({color},i)=>`<i style="--exp-color:${color};--boat-delay:${i*110}ms">⛵</i>`).join('')}</div>`:''}
      </div>
    </div>
    ${daily?`<aside class="exp-invitation"><b>🕊 Thư từ Hải Âu</b><p>Hôm nay mình ghé lại ${explorationRegion(daily.region).name} nhé!</p>
      <button class="btn secondary" data-act="mission" data-mission="${daily.id}">Đi thăm lại →</button></aside>`:''}
  </section>`;
}

export function explorationResultMarkup(session, island) {
  const mission = explorationMission(session.islandMission);
  const region = explorationRegion(mission.region);
  const row = regionProgress(island, region);
  const reward = session.islandRewards?.includes(explorationRewardId(region.id));
  const passed = session.score >= 2;
  return `<div class="panel expedition exp-result" style="--exp-color:${region.color}">
    ${landmark(region,row.completed)}
    <p>${region.name} · ${mission.title}</p><h1>${reward?'Một màu đèn vừa sáng!':passed?'Bé đã giúp được các bạn!':'Mình thử lại nhé!'}</h1>
    <p class="score">${session.score}/3 <small>câu tự làm đúng</small></p>
    ${reward?`<svg class="exp-reward-art" viewBox="-55 -95 110 120" aria-hidden="true">${objectArt(explorationRewardId(region.id),region.palette)}</svg>
      <p><b>${region.reward}</b> đã có trong Kho đồ.</p>`:''}
    <div class="lesson-actions">
      ${reward?'<button class="btn" id="island-build">Mang về xây →</button>':''}
      <button class="btn ${reward||!passed?'secondary':''}" id="exp-return">Về ${region.name}</button>
      <button class="btn ${passed?'secondary':''}" id="island-replay">${passed?'Chơi lại':'Thử 3 câu mới'}</button>
    </div>
  </div>`;
}
