// Original music and foley for Ga Tàu Gió. Mono PCM is rendered only on demand.
// No samples, network requests, codecs, timers or per-frame audio updates.
export const trainRate = 24000;
const seconds = new Map([
  ['music', 24], ['load', .20], ['bundle', .79], ['depart', 1.52],
  ['hint', .60], ['undo', .30], ['wait', .35],
]);
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

// A damped partial; the recursive oscillator needs no per-sample trig.
// A short attack knocks off the hard edge. At 6 decay times the tail fades to zero.
function partial(out, frequency, gain, decay, attack) {
  const w = 2 * Math.PI * frequency / trainRate;
  const r = Math.exp(-1 / (decay * trainRate));
  const a = 2 * r * Math.cos(w), b = r * r;
  const n = Math.min(out.length, Math.round(6 * decay * trainRate));
  const rise = attack * trainRate, end = Math.min(n / 5, .05 * trainRate);
  let prev = -gain * Math.sin(w) / r, value = 0;
  for (let i = 0; i < n; i++) {
    out[i] += value * Math.min(1, i / rise, (n - i - 1) / end);
    const next = a * value - b * prev;
    prev = value;
    value = next;
  }
}

function pluck(note, soft) {
  const f = hz(note);
  const out = new Float32Array(soft ? 48000 : 33000);
  partial(out, f, 1, soft ? .36 : .23, soft ? .028 : .009);
  partial(out, f * 2.002, soft ? .28 : .36, .13, .006);
  partial(out, f * 3.008, .10, .08, .004);
  if (!soft) partial(out, f * 4.10, .095, .06, .004);
  return out;
}

// 12 bars of 3/4 at 90 bpm. A low harp answers the music box, then they
// trade phrases. Notes spill across the loop point rather than being cut.
function* score(out) {
  // Bass, off-beat chord, melody [eighth-note index, MIDI pitch].
  const bars = [
    [50, [57, 62, 64], [[0, 66], [2, 69], [3, 71]]],
    [49, [57, 61, 64], [[0, 69], [4, 64]]],
    [47, [54, 62, 69], [[0, 66], [3, 62], [4, 64]]],
    [43, [55, 59, 62], [[0, 62]]],
    [42, [57, 62, 66], [[1, 69], [2, 71], [4, 74]]],
    [40, [55, 59, 64], [[0, 76], [3, 74]]],
    [43, [55, 59, 62], [[0, 71], [2, 69], [4, 66]]],
    [45, [57, 62, 64], [[0, 64], [5, 66]]],
    [47, [54, 59, 62], [[0, 69], [3, 66], [4, 62]]],
    [43, [55, 59, 64], [[1, 64], [2, 66], [4, 71]]],
    [40, [55, 59, 62], [[0, 69], [2, 66], [3, 64]]],
    [45, [57, 61, 64], [[0, 64]]],
  ];
  const samples = new Map();
  function add(t, note, gain, soft) {
    const key = soft ? -note : note;
    if (!samples.has(key)) samples.set(key, pluck(note, soft));
    const src = samples.get(key);
    let at = Math.round(t * trainRate) % out.length;
    for (let i = 0; i < src.length; i++) {
      out[at++] += src[i] * gain;
      if (at === out.length) at = 0;
    }
  }
  for (const [bar, [bass, chord, phrase]] of bars.entries()) {
    const start = bar * 2;
    add(start, bass, .091, true);
    chord.forEach((note, i) => add(start + 2/3 + .029*i, note, .031, true));
    add(start + 4/3, chord[bar % 3], .045, true);
    for (const [step, note] of phrase) {
      const time = start + step / 3 + (step % 2 ? .022 : 0);
      const gain = step === 0 ? .081 : .068;
      add(time, note, gain, false);
      add(time + .335, note, gain * .098, false);
    }
    yield;
  }
}

function cue(out, name) {
  const at = t => out.subarray(Math.round(t * trainRate));
  // Seeded band-pass noise: wood scrape on a crate, steam in the whistle.
  function breath(t, seconds, level) {
    const dst = at(t);
    let seed = 6143, fast = 0, slow = 0;
    const n = Math.min(dst.length, Math.round(seconds * trainRate));
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      fast += .44 * (seed / 2147483648 - 1 - fast);
      slow += .14 * (fast - slow);
      dst[i] += level * (fast-slow) * Math.min(1, i/(.15*n), (n-i-1)/(.55*n));
    }
  }
  const pop = (t, f, level) => {
    partial(at(t), f, level, .021, .002);
    partial(at(t), f * 2.76, level * .5, .014, .0012);
    partial(at(t), f * 4.16, level * .22, .009, .0015);
  };
  const ring = (t, note, level, decay) => {
    partial(at(t), hz(note), level, decay, .009);
    partial(at(t), hz(note)*2.015, level * .28, decay * .5, .004);
    partial(at(t), hz(note)*3.01, level * .12, decay * .3, .004);
  };
  switch (name) {
    case 'load': // wood meets wood, then settles on the wagon
      breath(0, .07, .034);
      pop(0, 351, .169);
      pop(.059, 223, .141);
      break;
    case 'bundle':
      [62, 66, 69, 74].forEach((n, i) => ring(i * .087, n, .151, .104));
      break;
    case 'hint':
      ring(0, 69, .131, .088);
      ring(.157, 71, .130, .091);
      break;
    case 'undo':
      pop(0, 422, .136);
      pop(.116, 282, .157);
      break;
    case 'wait':
      ring(0, 62, .145, .053);
      break;
    case 'depart':
      // Two breath-shaped wooden whistle calls, with a soft pair of wheel clicks.
      for (const [start, duration] of [[0, .32], [.415, .87]]) {
        breath(start, duration, .028);
        let phase = 0;
        const dst = at(start);
        for (let i = 0; i < duration * trainRate; i++) {
          const t = i / trainRate;
          const envelope = Math.min(1, t/.055, (duration - t)/.17);
          const bend = 1 - .07 * Math.exp(-t * 33) + .002 * Math.sin(27 * t) - .018 * (1 - envelope);
          phase += 2 * Math.PI * hz(74) * bend / trainRate;
          dst[i] += envelope * (.089*Math.sin(phase) + .042*Math.sin(phase*.75) + .014*Math.sin(phase*2));
        }
      }
      breath(.947, .541, .023);
      pop(1.215, 223, .096);
      pop(1.321, 281, .086);
  }
}

export function renderTrainAudio(name) {
  if (!seconds.has(name)) return null;
  const out = new Float32Array(Math.round(seconds.get(name) * trainRate));
  if (name === 'music') {
    const bars = score(out);
    while (!bars.next().done) { /* render the complete score offline */ }
  } else cue(out, name);
  return out;
}

// The two channels are local to this visit. No audio device is opened until
// an explicit gesture. Effects are optional feedback, never a game clock.
export function createTrainAudio() {
  const page = globalThis.document;
  const cache = new Map();
  const effects = new Set();
  let context = null, loop = null, enabled = false, disposed = false, paused = false;
  let pending = null;
  function cancelRender() {
    if (pending !== null) globalThis.cancelAnimationFrame(pending);
    pending = null;
  }
  function wantsMusic() {
    return pending !== null || !!loop;
  }

  function stopEffects() {
    for (const node of effects) node.stop();
    effects.clear();
  }
  function stopMusic() {
    cancelRender();
    if (!loop) return;
    const {source, gain} = loop;
    loop = null;
    // A suspended context freezes time; don't leave a scheduled tail to
    // reappear when the child next enables effects.
    if (!enabled) {
      gain.disconnect();
      source.stop();
      return;
    }
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, .006);
    source.stop(now + .035);
  }
  function release() {
    cancelRender();
    // Closing the graph does not guarantee an ended event on every engine.
    // Stop the long-running loop and any pending cues explicitly.
    try { loop?.source.stop(); } catch {}
    for (const source of effects) try { source.stop(); } catch {}
    const old = context;
    context = null;
    enabled = false;
    loop = null;
    effects.clear();
    cache.clear();
    try { old?.close().catch(() => {}); } catch {}
  }
  function updateOutput() {
    if (!context) return;
    const current = context;
    if (page?.hidden || paused) stopEffects();
    const audible = !page?.hidden && !paused && (enabled || wantsMusic());
    const operation = audible ? current.resume() : current.suspend();
    operation.catch(() => { if (context === current) release(); });
  }
  function visibility() {
    try { updateOutput(); } catch { release(); }
  }
  function sourceFor(name) {
    if (!cache.has(name)) {
      const data = renderTrainAudio(name);
      const buffer = context.createBuffer(1, data.length, trainRate);
      buffer.getChannelData(0).set(data);
      cache.set(name, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = cache.get(name);
    return source;
  }
  function startLoop() {
    const source = sourceFor('music'), gain = context.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(1, context.currentTime + .05);
    source.loop = true;
    source.connect(gain);
    gain.connect(context.destination);
    source.onended = () => gain.disconnect();
    source.start();
    loop = {source, gain};
  }
  function startMusic() {
    // Keep steering responsive even on a slower phone. Render one bar per
    // frame the first time only; playback itself uses the audio clock.
    if (cache.has('music') || !globalThis.requestAnimationFrame) return startLoop();
    const buffer = context.createBuffer(1, trainRate * seconds.get('music'), trainRate);
    const bars = score(buffer.getChannelData(0));
    function renderBar() {
      try {
        if (!bars.next().done) {
          pending = globalThis.requestAnimationFrame(renderBar);
          return;
        }
        pending = null;
        cache.set('music', buffer);
        startLoop();
      } catch { release(); }
    }
    pending = globalThis.requestAnimationFrame(renderBar);
  }
  function toggle(music) {
    if (disposed || page?.hidden) return false;
    try {
      if (!context) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return false;
        context = new Audio();
      }
      if (music && !wantsMusic()) {
        startMusic();
      } else if (music) {
        stopMusic();
      } else {
        enabled = !enabled;
        if (!enabled) stopEffects();
      }
      updateOutput();
      return music ? wantsMusic() : enabled;
    } catch {
      release();
      return false;
    }
  }
  function play(name) {
    if (!enabled || paused || page?.hidden || !seconds.has(name) || name === 'music') return false;
    try {
      // Limit rapid tap overlap. The two loudest cues plus music stay below 0 dB.
      if (effects.size >= 2) {
        const first = effects.values().next().value;
        first.stop();
        effects.delete(first);
      }
      const source = sourceFor(name);
      source.connect(context.destination);
      effects.add(source);
      source.onended = () => effects.delete(source);
      source.start();
      return true;
    } catch {
      release();
      return false;
    }
  }
  page?.addEventListener('visibilitychange', visibility);
  return {
    get enabled() { return enabled; },
    get musicEnabled() { return wantsMusic(); },
    pause(value) { paused = !!value; visibility(); },
    toggle: () => toggle(false),
    toggleMusic: () => toggle(true),
    play,
    dispose() {
      disposed = true;
      page?.removeEventListener('visibilitychange', visibility);
      release();
    },
  };
}
