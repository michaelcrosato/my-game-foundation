// The ears. They need node-web-audio-api, which needs a sound library on Linux: without it these tests step aside.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { engine, RATE } from '../tools/lib/real-sound.mjs';
import * as ears from '../tools/lib/ears.mjs';
import { Sound } from '../base/sound.js';
const { lib, why } = await engine(), skip = lib ? false : why;
const wave = (seconds, f) => Float32Array.from({ length: seconds * RATE }, (_, i) => f(i / RATE)), sine = (hz, gain = 1) => (t) => gain * Math.sin(2 * Math.PI * hz * t);

test('loudness is weighed as the standard says: a full sine at 1 kHz on both sides is 0 LUFS, a low one is less', () => {
  const at = (hz) => { const x = wave(1, sine(hz)); return Math.max(...ears.loudness([x, x])); };
  assert.ok(Math.abs(at(997)) < 0.1, `${at(997)}`); assert.ok(at(50) < -4); assert.ok(at(3000) > 2);
});
test('a leap in a wave is found, and a saw or a knock is none', () => {
  const cut = wave(1, (t) => (t < 0.5007 ? sine(440, 0.3)(t) : 0)), saw = wave(1, (t) => 0.3 * (((t * 60) % 1) * 2 - 1)), knock = wave(1, (t) => (t < 0.3 ? 0 : 0.5 * Math.min(1, (t - 0.3) / 0.001) * Math.exp(-(t - 0.3) * 20) * Math.sin(2 * Math.PI * 105 * (t - 0.3))));
  assert.equal(ears.jumps(cut).length, 1); assert.ok(Math.abs(ears.jumps(cut)[0].t - 0.5007) < 0.002); assert.equal(ears.jumps(saw).length, 0); assert.equal(ears.jumps(knock).length, 0);
});
test('the base\'s limiter holds a pile of loud sounds under the top, and leaves a soft one as it is', { skip }, async () => {
  const ac = new lib.OfflineAudioContext(2, 2 * RATE, RATE); Object.defineProperty(ac, 'state', { get: () => 'running' });
  const s = new Sound({ AudioContext: function () { return ac; }, addEventListener() {} }, { volume: 1, effects: 1 });
  s.define('tone', (a, out, t) => { const o = a.createOscillator(); o.frequency.value = 500; o.connect(out); o.start(t); o.stop(t + 0.5); }); s.wake(); s.play('tone', { gain: 0.2, wait: 0.2 }); s.play('tone', { gain: 4, wait: 1 });
  const x = (await ac.startRendering()).getChannelData(0).slice(), at = (a, b) => ears.peak(x, RATE * a, RATE * b); assert.ok(Math.abs(at(0.3, 0.6) - 0.2) < 0.01, `in at 0.2, out at ${at(0.3, 0.6).toFixed(2)}`); assert.ok(at(1, 1.6) > 0.4 && at(1, 1.6) < 1, `in at 4, out at ${at(1, 1.6).toFixed(2)}`);
});
const hear = (...more) => spawnSync(process.execPath, ['tools/hear.mjs', 'test/fixtures/noisy', ...more], { encoding: 'utf8' });
test('every fault put into a game is heard, and a good sound is left alone', { skip }, () => {
  const { stdout: said, stderr } = hear('--seconds', '12'), line = (word) => said.split('\n').find((l) => /^(FAIL|LOOK)/.test(l) && word.test(l)) ?? '';
  assert.match(line(/"mute"/), /^FAIL.*no sound at all/, said + stderr); assert.match(line(/"cut"/), /clicks as it ends/); assert.match(line(/"late"/), /until 0\.2/); assert.match(line(/"thud" and "thump"/), /sound the same/); assert.match(line(/"over"/), /over the top|limiter/); assert.equal(line(/"good"/), '');
});
test('a mix: the loop that doesn\'t meet itself is heard, and the same call says the same', { skip }, () => {
  const a = hear('--mix', '8'), b = hear('--mix', '8'); assert.match(a.stdout, /music loops with a click every 1\.00 s/, a.stdout + a.stderr); assert.equal(a.stdout, b.stdout);
});
