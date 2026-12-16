import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrainAudio, renderTrainAudio, trainRate } from '../dist/wind-audio.js';

test('station loop has a continuous seam; six distinct cues have headroom and zero endpoints', () => {
  const music = renderTrainAudio('music');
  assert.equal(music.length, trainRate * 24);
  assert.ok(Math.abs(music.at(-1) - music[0]) < .0003);
  assert.ok(Math.abs(music[1] - 2*music[0] + music.at(-1)) < .0004);
  assert.ok(music.every(x => Math.abs(x) < .21));
  assert.ok(music.some(x => Math.abs(x) > .08));
  const lengths = new Set();
  for (const name of ['load', 'bundle', 'depart', 'hint', 'undo', 'wait']) {
    const samples = renderTrainAudio(name);
    assert.equal(samples[0], 0);
    assert.equal(samples.at(-1), 0);
    assert.ok(samples.every(x => Math.abs(x) < .24));
    assert.ok(samples.some(x => Math.abs(x) > .04));
    assert.deepEqual(samples, renderTrainAudio(name));
    lengths.add(samples.length);
  }
  assert.equal(lengths.size, 6);
  assert.equal(renderTrainAudio('bogus'), null);
});

function installAudio(t, Constructor) {
  for (const [key, value] of Object.entries({ AudioContext: Constructor, document: new EventTarget() })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable: true});
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
}

test('station audio never auto-starts; music and cues are independent and stop on exit', t => {
  let devices = 0, state = 'idle', buffers = 0;
  const playing = new Set();
  installAudio(t, class {
    constructor() { devices++; }
    async suspend() { state = 'suspended'; }
    async resume() { state = 'running'; }
    async close() { state = 'closed'; }
    createBuffer(channels, size, rate) {
      assert.equal(channels, 1);
      assert.equal(rate, 24000);
      buffers++;
      return {getChannelData: () => new Float32Array(size)};
    }
    createGain() { return {gain:{linearRampToValueAtTime(){}, cancelScheduledValues(){}, setTargetAtTime(){}}, connect(){}, disconnect(){}}; }
    createBufferSource() {
      return {
        connect(){},
        start() { playing.add(this); },
        stop() { playing.delete(this); this.onended?.(); },
      };
    }
  });
  const channel = createTrainAudio();
  assert.equal(channel.enabled, false);
  assert.equal(channel.musicEnabled, false);
  assert.equal(channel.play('depart'), false);
  assert.equal(devices, 0);
  assert.equal(channel.toggleMusic(), true);
  assert.ok([...playing][0].loop);
  assert.equal(channel.play('bundle'), false);
  assert.equal(channel.toggle(), true);
  for (let i = 0; i < 11; i++) assert.equal(channel.play('load'), true);
  assert.equal(channel.play('music'), false);
  assert.equal(channel.play('bogus'), false);
  assert.equal(playing.size, 3);
  assert.equal(buffers, 2);
  assert.equal(devices, 1);
  assert.equal(channel.toggle(), false);
  assert.equal(playing.size, 1);
  assert.equal(channel.musicEnabled, true);
  assert.equal(channel.toggle(), true);
  channel.play('depart');
  channel.pause(true);
  assert.equal(state, 'suspended');
  assert.equal(playing.size, 1);
  assert.equal(channel.play('hint'), false);
  channel.pause(false);
  assert.equal(state, 'running');
  channel.play('depart');
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(state, 'suspended');
  assert.equal(playing.size, 1);
  assert.equal(channel.play('hint'), false);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(state, 'running');
  assert.equal(channel.toggleMusic(), false);
  assert.equal(playing.size, 0);
  assert.equal(channel.enabled, true);
  assert.equal(channel.toggle(), false);
  assert.equal(state, 'suspended');
  channel.toggleMusic();
  channel.dispose();
  channel.dispose();
  assert.equal(state, 'closed');
  assert.equal(playing.size,0);
  assert.equal(channel.play('hint'), false);
  assert.equal(channel.toggle(), false);
  assert.equal(channel.toggleMusic(), false);
  assert.equal(devices, 1);
});

test('audio unavailable or rejected is never a gameplay exception', async t => {
  for (const Constructor of [undefined, class { constructor(){ throw Error('offline'); } }, class {
    async resume() { throw Error('denied'); }
    async close() {}
  }]) {
    installAudio(t, Constructor);
    const channel = createTrainAudio();
    channel.toggle();
    await Promise.resolve();
    assert.equal(channel.enabled, false);
    assert.equal(channel.play('load'), false);
    channel.dispose();
  }
});

test('toggling off or leaving mid-render cancels a pending loop', t => {
  let job = null, started = 0;
  installAudio(t, class {
    async suspend() {}
    async resume() {}
    async close() {}
    createBuffer() { return {getChannelData: () => new Float32Array(24*trainRate)}; }
    createBufferSource() { started++; }
  });
  const save = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  globalThis.requestAnimationFrame = cb => { job = cb; return 0; };
  globalThis.cancelAnimationFrame = () => { job = null; };
  t.after(() => { [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = save; });
  const channel = createTrainAudio();
  assert.equal(channel.toggleMusic(), true);
  job();
  assert.equal(channel.toggleMusic(), false);
  assert.equal(job, null);
  assert.equal(channel.toggleMusic(), true);
  job();
  channel.dispose();
  assert.equal(job, null);
  assert.equal(channel.musicEnabled, false);
  assert.equal(started, 0);
});
