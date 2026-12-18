// Town activity is a projection of the committed Voyage journal, not a save format.
// A place can be lively without claiming that the child has mastered its lessons.
import { freeze } from './contracts.js';
import { fieldDefinition, missions } from './fields.js';
import { registry } from './registry.js';

const actors = freeze({
  home: ['Thỏ Nâu', 'soạn bản đồ', 'gắn dấu lên bản đồ', 'mở hội ở quảng trường', 'Con có thể bắt đầu từ vùng mình thích.'],
  'turtle-bay': ['Bạn Rùa', 'kiểm tra bậc đá', 'thử một chuyến bè', 'đón bè về bến', 'Bậc xuất phát và bước đi không phải là một.'],
  'firefly-forest': ['Bạn Đóm', 'dọn lối trong rừng', 'tiếp đèn cho lối đi', 'thắp sáng lối qua rừng', 'Hãy thử xếp những nhóm bằng nhau.'],
  'floating-market': ['Bạn Sóc', 'chuẩn bị sạp', 'xếp hàng lên sạp', 'mở chợ nổi', 'Nhãn và đơn vị giúp mình so sánh đúng.'],
  'cloud-bridge': ['Bạn Hải Âu', 'kiểm tra hai đầu cầu', 'lắp các nhịp cầu', 'đón bạn qua cầu', 'Thử so độ dài của các nhịp trước khi ghép.'],
  'wind-station': ['Bạn Thỏ', 'kiểm tra các toa', 'chuyển hàng lên toa', 'đón tàu vào ga', 'Một bó chục gom những đồ vật rời lại.'],
  'star-observatory': ['Bạn Cú', 'chuẩn bị kính ngắm', 'ghi dấu lên bản đồ sao', 'mở buổi ngắm sao', 'Quan sát hình và vị trí trước khi chọn.'],
  'tide-isle': ['Bạn Cua', 'xem lịch bến', 'xếp lịch đón tàu', 'đón tàu đúng giờ', 'Nhìn cả kim ngắn lẫn kim dài.'],
  'light-song-cave': ['Bạn Dơi', 'thử tiếng vang', 'ghép các nhịp', 'mở buổi hòa nhạc', 'Tìm xem những phần nào có thể ghép với nhau.'],
  'curious-grove': ['Bạn Nhím', 'chia luống gieo hạt', 'gieo hạt theo luống', 'thu hoạch trong vườn', 'Xếp các hạt thành nhóm để nhìn cho rõ.'],
  'wind-kingdom': ['Bạn Diều', 'chuẩn bị dây diều', 'thử gió trên đồi', 'mở hội thả diều', 'Hãy so sánh đặc điểm của từng vật.'],
});

const phases = ['ready','scaffold','lit'];
const cohorts = new Map(registry.places.map(({placeId})=>[placeId,new Set()]));
const canonical = new Set(registry.lessons.map(({questId})=>questId));
function isSchoolTask(d) {
  return d && !d.table && !d.trip && canonical.has(d.questId) && cohorts.has(d.placeId);
}
for (const d of missions) if (isSchoolTask(d)) cohorts.get(d.placeId).add(d.questId);

const entry = (placeId, done, total) => {
  const [actor, ready, during, finished, hint] = actors[placeId];
  const stage=done===0?0:done===total?2:1;
  return {placeId, phase:phases[stage], completedLessons:done, totalLessons:total,
    activity:{actor,verb:[ready,during,finished][stage],hint}};
};

/**
 * Derive a deterministic immutable snapshot from an already validated journal.
 * A lesson touched by several tasks or modes counts once per place. Home is
 * the world union of canonical lesson IDs, not the sum of neighborhood counts.
 * Only persisted field completions count; no preview, replay, save or timers.
 */
export function townSnapshot(state) {
  const progress = new Map(registry.places.map(({placeId})=>[placeId,new Set()]));
  const world = new Set();
  for (const run of state.runs) {
    if (run?.status!=='complete') continue;
    const d=fieldDefinition(run.missionId);
    if (!isSchoolTask(d)) continue;
    progress.get(d.placeId).add(d.questId);
    world.add(d.questId);
  }
  return freeze(Object.fromEntries([...cohorts].map(([placeId,lessons])=>
    [placeId,placeId==='home'
      ? entry(placeId,world.size,canonical.size)
      : entry(placeId,progress.get(placeId).size,lessons.size)])));
}

export function townSummary(town) {
  const {activity,phase,completedLessons,totalLessons}=town;
  const detail=phase==='ready' ? '' :
    ' Đã hoàn thành ít nhất một nhiệm vụ ở '+completedLessons+'/'+totalLessons+' bài.';
  return activity.actor+' đang '+activity.verb+'.'+detail;
}
