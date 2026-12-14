// Stateless editor decisions. A selection changes the view model, but never
// touches saved blocks. Only the controller can commit returned commands.
import { groundLevel, TOYS, DECOR, MATERIALS, cellKey, objectAt, isToy } from './creative.js';
export const names = Object.fromEntries([
  ...TOYS.map((t) => [t.id, t.name]),
  ...DECOR.map((d) => [d[0], d[1]]),
  ...MATERIALS.map((d) => [d[0], d[1]]),
]);
export const defaults = () => ({
  layer: 0,
  mode: 'place',
  palette: 'blocks',
  material: 'grass',
  kind: null,
  color: 0,
  painted: false,
  rotation: 0,
  setting: 0,
  point: null,
  selectedId: null,
  portalFirst: null,
  linkFrom: null,
  tab: 'build',
  idea: null,
  rewardTarget: null,
  manualLayer: false,
});
export const slots = (ui) => {
  const items = MATERIALS.slice(0, 6);
  if (!ui.kind && !items.some(([id]) => id === ui.material))
    items[5] = MATERIALS.find(([id]) => id === ui.material);
  return items;
};
export function targetAt(target, ui, rotation) {
  const face = target.closest('[data-block]');
  if (face) {
    const [x, y, z] = face.dataset.block.split(',').map(Number);
    if (ui.mode !== 'place') return { x, y, z };
    if (face.dataset.face === 'top') return { x, y, z: z + 1 };
    const dirs = [
        [
          [0, 1],
          [1, 0],
        ],
        [
          [-1, 0],
          [0, 1],
        ],
        [
          [0, -1],
          [-1, 0],
        ],
        [
          [1, 0],
          [0, -1],
        ],
      ],
      d = dirs[rotation][face.dataset.face === 'left' ? 0 : 1];
    return { x: x + d[0], y: y + d[1], z };
  }
  const cell = target.closest('[data-cell]');
  if (cell) {
    const [x, y] = cell.dataset.cell.split(',').map(Number);
    return { x, y, z: ui.manualLayer ? ui.layer : groundLevel(x, y) };
  }
  return null;
}

export function selectTarget(world, selection, point, id = null) {
  const ui = { ...selection };
  let notice;
  ui.point = { ...point };
  ui.layer = point.z;
  ui.selectedId = id || objectAt(world, point)?.id || null;
  const obj = world.objects.find((o) => o.id === ui.selectedId);
  if (ui.mode === 'link') {
    if (!obj || !isToy(obj.kind)) {
      notice = 'Chạm một đồ chơi nhé. Khối và đồ trang trí không có đường nối.';
    } else if (!ui.linkFrom) {
      ui.linkFrom = obj.id;
      notice = 'Đã chọn ' + names[obj.kind] + '. Chạm món tiếp theo.';
    } else {
      const from = ui.linkFrom;
      ui.linkFrom = null;
      return { ui, action: { type: 'link', from, to: obj.id } };
    }
  } else if (ui.mode === 'copy') {
    const block = world.voxels[cellKey(point.x, point.y, point.z)];
    if (obj) {
      ui.kind = obj.kind;
      ui.color = obj.color;
      ui.rotation = obj.rotation;
      ui.setting = obj.setting;
      ui.palette = isToy(obj.kind) ? 'toys' : 'decor';
      ui.mode = 'place';
      ui.portalFirst = null;
      notice = 'Đã lấy mẫu. Chọn ô trống để đặt bản sao.';
    } else if (block) {
      ui.kind = null;
      ui.material = block.material;
      ui.color = block.color;
      ui.painted = block.painted === true;
      ui.palette = 'blocks';
      ui.mode = 'place';
      notice = 'Đã lấy mẫu khối. Chọn ô trống để đặt bản sao.';
    } else notice = 'Chọn một khối hoặc đồ vật đang có để lấy mẫu nhé.';
  } else
    notice = obj
      ? `Đang chọn ${names[obj.kind]}. Bé có thể xoay, đổi màu hoặc nối phép màu.`
      : 'Ô đã sẵn sàng. Chạm nút bên dưới để thực hiện.';

  return { ui, notice };
}

export function planPlacement(world, ui, hasReward) {
  if (!ui.point) return null;
  if (ui.mode === 'place' && !hasReward(ui.kind || ui.material)) return { preview: ui.kind || ui.material };
  const position = { ...ui.point };
  if (ui.mode === 'erase' || ui.mode === 'paint')
    return { action: { type: ui.mode, position, color: ui.color } };
  if (ui.mode !== 'place') return null;
  if (ui.kind === 'portal' && !ui.portalFirst) {
    if (objectAt(world, position) || world.voxels[cellKey(position.x, position.y, position.z)])
      return { notice: 'Chọn một ô trống cho cửa đầu tiên nhé.' };
    return {
      patch: { portalFirst: position, point: null },
      notice: 'Cửa đầu đã được chọn. Chạm ô khác để đặt cửa thứ hai.',
    };
  }
  const action = ui.kind
    ? {
        type: 'object',
        kind: ui.kind,
        position: ui.kind === 'portal' ? ui.portalFirst : position,
        partner: position,
        color: ui.color,
        rotation: ui.rotation,
        setting: ui.setting,
      }
    : { type: 'block', position, material: ui.material, color: ui.color, painted: ui.painted };

  return { action };
}
