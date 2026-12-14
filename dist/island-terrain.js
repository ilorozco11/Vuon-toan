// Walking uses grid coordinates (x, y, height), never render vertices or DOM.
import { SIZE, groundLevel } from './island-materials.js';

export const home = { x: 8, y: 8 };
// These are visual rewards, derived from completed quests. No extra inventory
// or persistent state; the build grid and the walkable height map never change.
export const regionalRewards = new Map([
  ['cloud-bridge', { effect: 5, title: 'Cầu Mây', message: 'Mây đã nâng nhịp cầu!' }],
  ['wind-station', { effect: 6, title: 'Ga Tàu Gió', message: 'Tàu vừa vào ga!' }],
  ['floating-market', { effect: 7, title: 'Chợ Nổi', message: 'Thuyền đã cập bến!' }],
]);
export const landmarks = [
  { id: 'house', label: 'Nhà Thỏ', x: 4, y: 4, size: 1.5, roof: 1.75, task: 'Ôn 3 câu' },
  { id: 'farm', label: 'Vườn rau', x: 6, y: 11, size: 1.2, roof: 1.9, task: 'Nhân 2', skill: 'mult2' },
  {
    id: 'workshop',
    label: 'Xưởng hình',
    x: 11,
    y: 6,
    size: 1.28,
    roof: 2.15,
    task: 'Tìm hình',
    skill: 'flatshapes',
  },
  {
    id: 'clock',
    region: 'wind-station',
    label: 'Đồng hồ',
    x: 16,
    y: 11,
    size: 1.23,
    roof: 2.1,
    task: 'Xem giờ',
    skill: 'clock',
  },
  {
    id: 'bridge',
    region: 'cloud-bridge',
    label: 'Cầu gỗ',
    x: 10,
    y: 15,
    size: 1.62,
    roof: 0.78,
    task: 'Đo độ dài',
    skill: 'lengthcalc',
  },
  {
    id: 'market',
    region: 'floating-market',
    label: 'Chợ nhỏ',
    x: 13,
    y: 14,
    size: 1.16,
    roof: 1.42,
    task: 'Tính tiền',
    skill: 'money',
  },
  {
    id: 'lighthouse',
    label: 'Bến tàu',
    x: 19,
    y: 8,
    size: 1.35,
    roof: 2.35,
    task: 'Chọn đơn vị',
    skill: 'measurechoice',
  },
  {
    id: 'turtle-bay',
    label: 'Vịnh Rùa',
    x: 3,
    y: 19,
    size: 1.7,
    roof: 0.61,
    task: 'Ghép đủ 10',
    skill: 'pairs10',
  },
  {
    id: 'firefly-forest',
    label: 'Đom đóm',
    x: 19,
    y: 3,
    size: 1.55,
    roof: 0.8,
    task: 'Chia đều',
    skill: 'div2',
  },
  {
    id: 'star-observatory',
    label: 'Đài sao',
    x: 19,
    y: 18,
    size: 1.45,
    roof: 0.98,
    task: 'Đếm sao',
    skill: 'tally',
  },
];
export const deltas = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
export const inside = (x, y) => x >= 0 && x < SIZE && y >= 0 && y < SIZE;
export const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// Decorations in the promenade are scenery, not new save data. Never reserve
// space on the child's grid: their own blocks and toys always win.
export function terrain(world) {
  const height = Array.from({ length: SIZE }, (_, x) =>
    Array.from({ length: SIZE }, (_, y) => groundLevel(x, y))
  );
  for (const key of Object.keys(world.voxels)) {
    const [x, y, z] = key.split(',').map(Number);
    height[x][y] = Math.max(z + 1, height[x][y]);
  }
  return height;
}

// Four-neighbour steps. Rabbit can hop one block, never through a tower.
// A tap on a landmark approaches its doorway instead of hiding inside the mesh.
export function walkRoute(height, start, goal, approach = false) {
  if (!inside(goal.x, goal.y)) return null;
  const queue = [{ x: start.x, y: start.y, prev: -1 }],
    seen = new Set([start.x * SIZE + start.y]);
  for (let i = 0; i < queue.length; i++) {
    const tile = queue[i];
    if (near(tile, goal) <= (approach ? 1 : 0)) {
      const path = [];
      for (let j = i; j >= 0; j = queue[j].prev) {
        const { x, y } = queue[j];
        path.unshift({ x, y, z: height[x][y] });
      }
      return path;
    }
    for (const [dx, dy] of deltas) {
      const x = tile.x + dx,
        y = tile.y + dy,
        k = x * SIZE + y;
      if (!inside(x, y) || seen.has(k) || Math.abs(height[x][y] - height[tile.x][tile.y]) > 1) continue;
      seen.add(k);
      queue.push({ x, y, prev: i });
    }
  }
  return null;
}
