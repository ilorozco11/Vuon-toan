// Shared by SVG hit targets, WebGL, and DOM labels. Keep all three origins in sync.
import { SIZE } from './island-materials.js';
import { landmarks } from './island-terrain.js';
export function rotateCell(x, y, rotation = 0) {
  return [
    [x, y],
    [SIZE - 1 - y, x],
    [SIZE - 1 - x, SIZE - 1 - y],
    [y, SIZE - 1 - x],
  ][rotation];
}
export function project(x, y, z, rotation = 0) {
  const [a, b] = rotateCell(x, y, rotation);
  return { x: 480 + (a - b) * 24, y: 145 + (a + b) * 12 - z * 24 };
}
export function worldView(width, height, walk = true) {
  // Keep finger targets reasonably large on phones, and leave room under HUD.
  const scale = walk
    ? Math.min(width / 440, height / 665, Math.max(width / 1140, height / 925), 1.36)
    : Math.min(width / 500, height / 480, Math.max(width / 930, height / 845), 1.68);
  return {
    scale,
    width: width / scale,
    height: height / scale,
    cx: 480,
    cy: walk ? (height < 500 ? 395 : 420) : 400,
  };
}

export const clampZoom = (value) => Math.max(0.65, Math.min(2.5, value));
export const clampPan = (value) => Math.max(-800, Math.min(800, value));
export const svgTransform = ({ panX, panY, zoom }) =>
  `translate(${panX} ${panY}) translate(480 310) scale(${zoom}) translate(-480 -310)`;

export function cameraFrame(w, h, walk, { zoom, rotation, panX, panY }) {
  const focus = worldView(w, h, walk);
  const { width, height, cx, cy } = focus;
  const a = (-rotation * Math.PI) / 2;
  return {
    focus,
    viewBox: [cx - width / 2, cy - height / 2, width, height].join(' '),
    angle: [Math.cos(a), Math.sin(a)],
    // World height 0 is the top face of SVG layer -1, i.e. y = 145 + 24.
    view: [
      (2 * zoom) / width,
      (-2 * zoom) / height,
      ((480 + panX - cx) * 2) / width,
      ((cy - 310 - panY + (310 - 169) * zoom) * 2) / height,
    ],
  };
}

export function landmarkLayout(markers, w, h, focus, heights, { zoom, rotation, panX, panY }) {
  const { cx, cy } = focus;
  // Labels are laid out anew after every camera move. Prefer above roofs,
  // but keep text out of the HUD and don't stack names on small devices.
  const placed = [];
  const atPhone = w < 600,
    low = h < 500;
  return markers.map(({ id, selected }) => {
    const point = landmarks.find((m) => m.id === id);
    const { x, y } = point,
      p = project(x, y, heights[x][y] - 1, rotation);
    const left = (p.x - 480) * zoom + 480 + panX - cx,
      top = (p.y - 310) * zoom + 310 + panY - cy;
    const u = w / 2 + left * focus.scale,
      foot = h / 2 + top * focus.scale;
    const v = foot - 24 * point.roof * point.size * zoom * focus.scale - 5;
    const half = atPhone ? 39 : 48;
    const candidates = [
      [u, v],
      [u - 62, v + 22],
      [u + 62, v + 22],
      [u, foot + 44],
      [u - 66, foot + 6],
      [u + 66, foot + 6],
    ];
    if (point.id === 'market') candidates.unshift([u, v - 7]);
    if (point.id === 'star-observatory') candidates.unshift([u + (atPhone ? 37 : 60), v + 8]);
    if (point.id === 'house' && low) candidates.unshift([u, foot - 39]);
    const ok = ([cx, cy]) =>
      cx > half &&
      cx < w - half &&
      cy > (low ? 50 : 99) &&
      cy < h - (low ? 76 : 160) &&
      !(cx > w - 80 && cy < 166) &&
      !(cx < 215 && cy < 96) &&
      !placed.some(([ox, oy]) => Math.abs(cx - ox) < 2 * half + 2 && Math.abs(cy - oy) < 42);
    const slot = candidates.find(ok);
    // Landscape phones use six central pins. All locations stay one
    // tap away in the journal list, including any off-screen marker.
    const sparse =
      low && w < 940 && ['market', 'star-observatory', 'firefly-forest', 'lighthouse'].includes(point.id);
    const hidden = (sparse && !selected) || !slot || u < 0 || u > w || foot < 38 || foot > h - 65;
    if (hidden) return null;
    const [px, py] = slot;
    placed.push(slot);
    return { left: px, top: py, offset: Math.max(-16, Math.min(16, u - px)) };
  });
}
