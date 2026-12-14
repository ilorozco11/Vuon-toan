// Small, non-scoring scene feedback. Only previously recorded independent answers fill it.
const themes = {
  mult2: {name:'Vườn rau',action:'Mọc thêm một luống', kind:'garden'},
  clock: {name:'Hải đăng',action:'Thắp sáng một ô đèn',kind:'light'},
  clockquarter: {name:'Hải đăng',action:'Thắp sáng một ô đèn',kind:'light'},
  lengthcalc: {name:'Cầu Gỗ',action:'Ghép thêm một tấm ván',kind:'bridge'},
  flatshapes: {name:'Xưởng hình',action:'Lát thêm một viên gạch',kind:'tiles'},
  money: {name:'Chợ Đảo',action:'Xếp thêm một kiện hàng',kind:'crate'},
  measurechoice: {name:'Bến đo đạc',action:'Đặt thêm một cọc mốc',kind:'flag'},
};
const fallback={name:'Chuyến khám phá',action:'Thu thêm một hạt mầm',kind:'garden'};
const shapes={
  garden:'<path d="M7 22h22l4 7H3z" fill="var(--land)"/><path d="M18 24v-9m0 3c-5 1-8-2-8-6 5-1 9 1 8 6zm0 1c5 0 8-3 8-7-5 0-8 3-8 7z" fill="var(--detail)" stroke="var(--detail)" stroke-width="2" stroke-linecap="round"/>',
  light:'<path d="M8 25h20v4H8zm6-12h8l2 12H12z" fill="var(--land)"/><path d="M12 12h12l-3-6h-6zM11 9L5 6m20 3 6-3M18 5V2" fill="var(--detail)" stroke="var(--detail)" stroke-width="2" stroke-linecap="round"/>',
  bridge:'<path d="m4 20 10-9h18l-9 9zm0 0h19v6H4zm19 0 9-9v6l-9 9z" fill="var(--land)"/><path d="M9 21h10m-7-5h10" stroke="var(--detail)" stroke-width="2" stroke-linecap="round"/>',
  tiles:'<path d="M6 23 18 8l12 15-12 7z" fill="var(--land)"/><path d="m18 8 12 15-12 7z" fill="var(--detail)"/>',
  crate:'<path d="m7 13 11-5 11 5v12l-11 5-11-5z" fill="var(--land)"/><path d="m13 10 10 5v7M7 13l11 6 11-6m-11 6v9" fill="none" stroke="var(--detail)" stroke-width="2"/>',
  flag:'<path d="M10 28h16M17 28V8" fill="none" stroke="var(--land)" stroke-width="4" stroke-linecap="round"/><path d="M18 6h13l-5 5 5 5H18z" fill="var(--detail)"/>'
};
export function trailProgressMarkup(session,pulse=false){
  if(!session?.fromIsland||session.phase!=='practice'||!session.curriculum)return '';
  const theme=themes[session.curriculum.skill]||fallback;
  const total=Math.min(6,session.questions?.length||0);
  const count=Math.min(total,Math.max(0,session.score||0));
  if(!total)return '';
  const tokens=Array.from({length:total},(_,i)=>`<span class="trail-task-token ${i<count?'lit':''} ${pulse&&i===count-1?'fresh':''}"><svg viewBox="0 0 36 34" focusable="false">${shapes[theme.kind]}</svg></span>`).join('');
  return `<section class="trail-task-progress theme-${theme.kind}" aria-label="${theme.name}: ${count} trên ${total} câu tự làm đúng"><div><strong>${theme.name}</strong><small>${pulse&&count?theme.action:count+' / '+total+' tự làm đúng'}</small></div><div class="trail-task-tokens" aria-hidden="true">${tokens}</div></section>`;
}
