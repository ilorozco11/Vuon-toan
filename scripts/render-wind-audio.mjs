// Audition the same dry PCM used in the game. No binary assets need to ship.
// node scripts/render-wind-audio.mjs /tmp/ga-gio
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderTrainAudio, trainRate } from '../dist/wind-audio.js';

const dir = process.argv[2];
if (!dir) throw new Error('Specify an output directory outside dist/');
mkdirSync(dir, {recursive: true});
function save(name, samples) {
  const audio = Buffer.alloc(44 + samples.length * 2);
  audio.write('RIFF');
  audio.writeUInt32LE(audio.length-8, 4);
  audio.write('WAVEfmt ', 8);
  audio.writeUInt32LE(16, 16);
  audio.writeUInt16LE(1, 20);
  audio.writeUInt16LE(1, 22);
  audio.writeUInt32LE(trainRate, 24);
  audio.writeUInt32LE(trainRate*2, 28);
  audio.writeUInt16LE(2, 32);
  audio.writeUInt16LE(16, 34);
  audio.write('data', 36);
  audio.writeUInt32LE(audio.length-44, 40);
  for (let i = 0; i < samples.length; i++) audio.writeInt16LE(Math.round(samples[i]*32767), 44+i*2);
  writeFileSync(join(dir, name+'.wav'), audio);
}

const stems = {};
for (const name of ['music', 'load', 'bundle', 'depart', 'hint', 'undo', 'wait']) {
  stems[name] = renderTrainAudio(name);
  save(name, stems[name]);
}
// Illustrative playthrough: 3 loose crates, group ten, then the last 5.
// Let the loop turn once at 24 seconds and give the whistle space to ring out.
const demo = Float32Array.from({length: 28 * trainRate}, (_, i) => stems.music[i % stems.music.length]);
for (const [name, times] of Object.entries({
  hint: [2], load: [4, 4.8, 5.55, 8.4, 13.4, 14.25, 15, 16.5, 17.3],
  undo: [6.8], wait: [9.6], bundle: [11.5], depart: [20.25],
})) {
  for (const t of times) {
    const start = Math.round(t * trainRate);
    stems[name].forEach((value, i) => { demo[start+i] += value; });
  }
}
for (let i = 0; i < demo.length; i++) demo[i] *= Math.min(1, i/(.05*trainRate), (demo.length-i-1)/(trainRate*1.6));
save('Ga-Tau-Gio', demo);
