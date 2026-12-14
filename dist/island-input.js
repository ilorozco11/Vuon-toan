// Gesture recognition has no knowledge of the world, renderer or DOM. A tap
// can become a drag or a pinch; once promoted it must never commit an edit.
import { clampZoom, clampPan } from './island-camera.js';
import { targetAt } from './island-editor.js';

export function createGestures() {
  const pointers = new Map();
  let touch = null,
    pinch = null;
  function distance() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function down(id, x, y, scale, zoom) {
    pointers.set(id, { x, y });
    if (pointers.size > 1) {
      pinch = { distance: distance() || 1, zoom };
      return 'pinch';
    }
    touch = { id, x, y, lastX: x, lastY: y, scale, drag: false };
    return 'start';
  }
  function move(id, x, y) {
    if (pointers.has(id)) pointers.set(id, { x, y });
    if (pinch) {
      return pointers.size < 2
        ? null
        : { type: 'zoom', zoom: clampZoom((pinch.zoom * distance()) / pinch.distance) };
    }
    if (!touch) return { type: 'hover' };
    if (touch.id !== id) return null;
    const start = !touch.drag;
    if (start && Math.hypot(x - touch.x, y - touch.y) <= 8) return null;
    const dx = (x - touch.lastX) / touch.scale,
      dy = (y - touch.lastY) / touch.scale;
    touch.drag = true;
    touch.lastX = x;
    touch.lastY = y;
    return { type: 'pan', start, dx, dy };
  }
  function up(id) {
    if (!pointers.delete(id)) return null;
    if (pinch && pointers.size) return null;
    const result = pinch ? 'zoom' : touch.drag ? 'pan' : 'tap';
    cancel();
    return result;
  }
  function cancel() {
    touch = null;
    pinch = null;
    pointers.clear();
  }
  return { down, move, up, cancel };
}

export function bindIslandInput(
  root,
  { read, renderScene, scheduleScene, scheduleCamera, finishCamera, tap }
) {
  const gestures = createGestures();
  let start = null;
  function restore(ui) {
    if (start) ui.point = start.priorPoint;
    root.querySelector('#creative-stage [data-ghost]')?.remove();
  }
  function down(e) {
    const stage = e.target.closest('#creative-stage');
    const { ui, camera, preview, canPlace } = read();
    if (!stage || preview || e.button > 0) return;
    root.setPointerCapture?.(e.pointerId);
    const scale = stage.querySelector('svg').getScreenCTM()?.a || 1;
    if (gestures.down(e.pointerId, e.clientX, e.clientY, scale, camera.zoom) === 'pinch') {
      restore(ui);
      return;
    }
    start = { target: e.target, priorPoint: ui.point ? { ...ui.point } : null };
    if (canPlace) {
      const p = targetAt(e.target, ui, camera.rotation);
      if (p) {
        ui.point = p;
        renderScene();
      }
    }
  }
  function move(e) {
    const action = gestures.move(e.pointerId, e.clientX, e.clientY);
    if (!action) return;
    const { ui, camera, canPlace } = read();
    if (action.type === 'hover') {
      if (canPlace && e.target.closest('#creative-stage')) {
        const p = targetAt(e.target, ui, camera.rotation);
        if (p && (!ui.point || p.x !== ui.point.x || p.y !== ui.point.y || p.z !== ui.point.z)) {
          ui.point = p;
          scheduleScene();
        }
      }
      return;
    }
    if (action.type === 'zoom') camera.zoom = action.zoom;
    else {
      if (action.start) restore(ui);
      camera.panX = clampPan(camera.panX + action.dx);
      camera.panY = clampPan(camera.panY + action.dy);
    }
    scheduleCamera();
  }
  function up(e) {
    const action = gestures.up(e.pointerId);
    root.releasePointerCapture?.(e.pointerId);
    if (!action) return;
    const target = start.target;
    start = null;
    if (action === 'tap') tap(target);
    else finishCamera(action);
  }
  function cancel() {
    if (start) read().ui.point = start.priorPoint;
    gestures.cancel();
    start = null;
    renderScene();
  }
  const handlers = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel };
  for (const [event, handler] of Object.entries(handlers)) root.addEventListener(event, handler);
  window.addEventListener('blur', cancel);
  return {
    cancel,
    dispose() {
      for (const [event, handler] of Object.entries(handlers)) root.removeEventListener(event, handler);
      window.removeEventListener('blur', cancel);
      gestures.cancel();
      start = null;
    },
  };
}
