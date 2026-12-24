// Web Audio with no sound: every node, wire and time a game asks for, checked as strictly as a browser checks them.
// It finds a sound that breaks, a number that isn't one, and a note that never stops. It can't tell you how it sounds.

const number = (v, what) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${what} was given ${v}, not a number`); return v; };
export function fakeSound(env) {
  const log = { made: 0, started: 0, live: new Set() };
  class Param {
    constructor(v = 0, what = 'a value') { this.v = v; this.what = what; }
    get value() { return this.v; } set value(v) { this.v = number(v, this.what); }
    at(t) { if (number(t, `${this.what}'s time`) < 0) throw new RangeError(`${this.what} was given a time before the start: ${t}`); return this; }
    setValueAtTime(v, t) { this.value = v; return this.at(t); }
    linearRampToValueAtTime(v, t) { this.value = v; return this.at(t); }
    exponentialRampToValueAtTime(v, t) { this.value = v; if (v === 0) throw new RangeError(`${this.what} can't ramp exponentially to 0: end at 0.0001`); return this.at(t); }
    setTargetAtTime(v, t, c) { this.value = v; number(c, `${this.what}'s easing time`); return this.at(t); }
    setValueCurveAtTime(list, t, d) { for (const v of list) number(v, this.what); if (!(number(d, `${this.what}'s length`) > 0)) throw new RangeError(`${this.what} has a curve with no length`); return this.at(t); }
    cancelScheduledValues(t) { return this.at(t); } cancelAndHoldAtTime(t) { return this.at(t); }
  }
  class Node {
    constructor(ac, params = {}, more = {}) { log.made++; this.context = ac; for (const [k, v] of Object.entries(params)) this[k] = new Param(v, `${this.constructor.name}.${k}`); Object.assign(this, { channelCount: 2 }, more); }
    connect(to) { if (!(to instanceof Node) && !(to instanceof Param)) throw new TypeError('connect() was given something that is not a sound node'); return to; }
    disconnect() {}
  }
  class Source extends Node {
    start(t = 0) { if (this.on) throw new Error('A source can only be started once'); if (number(t, 'start()') < 0) throw new RangeError(`start(${t}) is before the beginning`); this.on = true; log.started++; if (!this.buffer || this.loop) log.live.add(this); }
    stop(t = 0) { if (!this.on) throw new Error('stop() came before start()'); if (number(t, 'stop()') < 0) throw new RangeError(`stop(${t}) is before the beginning`); log.live.delete(this); }
    addEventListener() {} setPeriodicWave() {}
  }
  const named = (name, base) => ({ [name]: class extends base {} })[name];
  const K = Object.fromEntries(['Gain', 'Filter', 'Panner', 'StereoPanner', 'Compressor', 'Delay', 'Shaper', 'Convolver', 'Analyser', 'Merger', 'Splitter', 'IIR', 'Worklet'].map((n) => [n, named(n, Node)])), S = Object.fromEntries(['Oscillator', 'BufferSource', 'ConstantSource'].map((n) => [n, named(n, Source)]));
  class AudioContext {
    constructor() { this.state = 'suspended'; this.sampleRate = 48000; this.destination = new Node(this); this.listener = { positionX: new Param(), positionY: new Param(), positionZ: new Param(), forwardX: new Param(), forwardY: new Param(), forwardZ: new Param(), upX: new Param(), upY: new Param(), upZ: new Param(), setPosition() {}, setOrientation() {} }; this.log = log; }
    get currentTime() { return env.time / 1000; }
    resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } close() { this.state = 'closed'; return Promise.resolve(); }
    addEventListener() {}
    createGain() { return new K.Gain(this, { gain: 1 }); }
    createOscillator() { return new S.Oscillator(this, { frequency: 440, detune: 0 }, { type: 'sine' }); }
    createBufferSource() { return new S.BufferSource(this, { playbackRate: 1, detune: 0 }, { buffer: null, loop: false, loopStart: 0, loopEnd: 0 }); }
    createConstantSource() { return new S.ConstantSource(this, { offset: 1 }); }
    createBiquadFilter() { return new K.Filter(this, { frequency: 350, detune: 0, Q: 1, gain: 0 }, { type: 'lowpass' }); }
    createStereoPanner() { return new K.StereoPanner(this, { pan: 0 }); }
    createPanner() { return Object.assign(new K.Panner(this, { positionX: 0, positionY: 0, positionZ: 0, orientationX: 1, orientationY: 0, orientationZ: 0 }), { setPosition() {}, setOrientation() {} }); }
    createDynamicsCompressor() { return new K.Compressor(this, { threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 }); }
    createDelay() { return new K.Delay(this, { delayTime: 0 }); }
    createWaveShaper() { return new K.Shaper(this, {}, { curve: null, oversample: 'none' }); }
    createConvolver() { return new K.Convolver(this, {}, { buffer: null, normalize: true }); }
    createAnalyser() { return Object.assign(new K.Analyser(this), { fftSize: 2048, frequencyBinCount: 1024, smoothingTimeConstant: 0.8, getByteFrequencyData() {}, getFloatFrequencyData() {}, getByteTimeDomainData() {}, getFloatTimeDomainData() {} }); }
    createChannelMerger() { return new K.Merger(this); } createChannelSplitter() { return new K.Splitter(this); }
    createIIRFilter() { return new K.IIR(this); }
    createPeriodicWave(real, imag) { for (const v of [...real, ...imag]) number(v, 'createPeriodicWave()'); return {}; }
    createBuffer(channels, length, rate) { if (!(channels > 0 && length > 0 && rate > 0)) throw new RangeError(`createBuffer(${channels}, ${length}, ${rate}) has nothing in it`); const data = Array.from({ length: channels }, () => new Float32Array(Math.floor(length))); return { numberOfChannels: channels, length: Math.floor(length), sampleRate: rate, duration: length / rate, getChannelData: (i) => data[i], copyToChannel(from, i) { data[i].set(from.subarray(0, data[i].length)); }, copyFromChannel(to, i) { to.set(data[i].subarray(0, to.length)); } }; }
    decodeAudioData() { return Promise.resolve(this.createBuffer(2, 48000, 48000)); }
  }
  class OfflineAudioContext extends AudioContext { constructor(channels, length, rate) { super(); this.size = [channels, length, rate]; } startRendering() { return Promise.resolve(this.createBuffer(...this.size)); } }
  return { AudioContext, OfflineAudioContext, soundLog: log };
}
