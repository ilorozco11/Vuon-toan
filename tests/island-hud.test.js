import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { EMPTY_ISLAND, MISSIONS } from '../dist/island.js';
import { IDEAS, TOYS } from '../dist/creative.js';
import { defaults } from '../dist/island-editor.js';
import { hudMarkup, offlineMarkup, inspectorPlacement } from '../dist/island-hud.js';

test('phone inspector clears the selected face before WebKit compatibility click', () => {
  const inspector = { width: 210, height: 185 };
  for (const y of [94, 359, 630]) {
    const face = { left: 171, right: 218, top: y - 12, bottom: y + 12 };
    const style = inspectorPlacement(face, inspector, 390, 844);
    const left = parseFloat(style.left),
      top = parseFloat(style.top);
    assert.ok(left >= 8 && left + inspector.width <= 382);
    assert.ok(top >= 70 && top + inspector.height <= 694);
    assert.ok(top >= face.bottom + 16 || top + inspector.height <= face.top - 16);
  }
});

test('WebGL fallback always offers a way back, with backup only for unsaved changes', () => {
  for (const saved of [true, false]) {
    const { document } = parseHTML(offlineMarkup(saved));
    assert.ok(document.querySelector('[data-act="trail-retry"]'));
    assert.ok(document.querySelector('[data-act="exit"]'));
    assert.equal(!!document.querySelector('[data-act="backup"]'), !saved);
    assert.equal(document.querySelector('#creative-stage'), null);
  }
});

test('mission and idea cards render without saving, unlocking or changing a world', () => {
  const island = EMPTY_ISLAND();
  const before = structuredClone(island);
  function panel(tab) {
    const ui = Object.freeze({ ...defaults(), tab });
    const html = hudMarkup({
      ui,
      island,
      world: island.worlds[0],
      day: '2026-05-01',
      unlocked: [],
      done: 0,
      direct: false,
      sound: false,
      run: null,
    });
    return parseHTML('<main>' + html + '</main>').document;
  }
  const missions = panel('missions');
  const lessonButtons = missions.querySelectorAll('details [data-lesson]');
  assert.equal(lessonButtons.length, 36);
  assert.equal(lessonButtons[0].dataset.mission, 'm01');
  assert.equal(lessonButtons[35].dataset.mission, 'm12');
  assert.equal(missions.querySelectorAll('.creative-mission').length, MISSIONS.length);
  assert.equal(missions.querySelectorAll('.creative-unlock-track button').length, TOYS.length);
  assert.equal(panel('ideas').querySelectorAll('[data-idea]').length, IDEAS.length);
  assert.deepEqual(island, before);
});
