// Procedural soundscape: ocean, wind, city hum, a slow chord-pad score,
// engine, footsteps and small wildlife cues. Everything is synthesized, so
// the offline bundle stays tiny. Audio starts only on a player gesture.
const CHORDS = [
  [110.0, 164.81, 261.63, 329.63],   // Am7
  [87.31, 130.81, 220.0, 329.63],    // Fmaj7
  [130.81, 196.0, 246.94, 329.63],   // Cmaj7
  [98.0, 146.83, 246.94, 293.66],    // G6
];

export function createAmbience() {
  let ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('sunline-sound-v1') === 'off'; } catch { /* private mode */ }
  let oceanGain, windGain, cityGain, musicGain, engineOsc, engineSub, engineGain, engineFilter;
  let chordIndex = 0, chordTimer = 0, stepTimer = 0, stepSide = 0, cueTimer = 6, t = 0;
  let radio = {tempo: 1, bright: 0.5, gain: 0.34}, musicFilter = null;
  let sirenOsc = null, sirenGain = null, skidGain = null;

  function noiseBuffer() {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish, loop-friendly rumble
      data[i] = last * 3.2;
    }
    return buffer;
  }
  function loopNoise(type, frequency, q = 0.6) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(); source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
    const gain = ctx.createGain(); gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return gain;
  }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
      oceanGain = loopNoise('lowpass', 520);
      windGain = loopNoise('bandpass', 420, 0.45);
      cityGain = loopNoise('lowpass', 210);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.5;
      musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass'; musicFilter.frequency.value = 950;
      musicGain.connect(musicFilter).connect(master);
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 58;
      engineSub = ctx.createOscillator(); engineSub.type = 'square'; engineSub.frequency.value = 29;
      const subGain = ctx.createGain(); subGain.gain.value = 0.55;
      engineOsc.connect(engineFilter); engineSub.connect(subGain).connect(engineFilter);
      engineFilter.connect(engineGain).connect(master);
      engineOsc.start(); engineSub.start();
      sirenOsc = ctx.createOscillator(); sirenOsc.type = 'triangle';
      sirenOsc.frequency.value = 760;
      sirenGain = ctx.createGain(); sirenGain.gain.value = 0;
      sirenOsc.connect(sirenGain).connect(master); sirenOsc.start();
      skidGain = loopNoise('bandpass', 1900, 2.2);
    } catch { ctx = null; /* silent play still works */ }
  }
  function padChord() {
    const at = ctx.currentTime + 0.05, chord = CHORDS[chordIndex++ % CHORDS.length];
    for (const freq of chord) {
      for (const detune of [-4, 4]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'triangle'; osc.frequency.value = freq; osc.detune.value = detune;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.016, at + 1.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 7.4);
        osc.connect(gain).connect(musicGain);
        osc.start(at); osc.stop(at + 7.6);
      }
    }
    // A sparse bell melody note over the pad, echoing the story bells.
    if (Math.random() < 0.75) {
      const note = chord[2] * 2 * [1, 1.189, 1.335][Math.floor(Math.random() * 3)];
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = note;
      const when = at + 1.2 + Math.random() * 3;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.02, when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 2.6);
      osc.connect(gain).connect(musicGain);
      osc.start(when); osc.stop(when + 2.8);
    }
  }
  function burst(freq, dur, level, type = 'bandpass') {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq; filter.Q.value = 1.1;
    const gain = ctx.createGain(), at = ctx.currentTime;
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    source.connect(filter).connect(gain).connect(master);
    source.start(at, Math.random()); source.stop(at + dur + 0.05);
  }
  function chirp(from, to, dur, level, delay = 0) {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), at = ctx.currentTime + delay;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + dur);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(master);
    osc.start(at); osc.stop(at + dur + 0.05);
  }
  function cue(name) {
    if (!ctx || muted) return;
    if (name === 'door') { burst(180, 0.16, 0.24, 'lowpass'); chirp(96, 58, 0.14, 0.1); }
    else if (name === 'chime') { chirp(880, 880, 0.5, 0.045); chirp(1318, 1318, 0.7, 0.035, 0.12); }
    else if (name === 'thud') burst(120, 0.22, 0.3, 'lowpass');
    else if (name === 'crash') { burst(300, 0.3, 0.32); chirp(420, 90, 0.35, 0.12); }
    else if (name === 'jump') { chirp(500, 1100, 0.4, 0.03); burst(900, 0.5, 0.02, 'highpass'); }
    else if (name === 'horn') { chirp(392, 392, 0.42, 0.055); chirp(494, 494, 0.42, 0.045); }
    else if (name === 'hornFar') { chirp(349, 349, 0.3, 0.022); chirp(440, 440, 0.3, 0.018); }
    else if (name === 'splash') { burst(1400, 0.45, 0.09, 'highpass'); burst(700, 0.35, 0.05); }
  }
  // state: {playing, speed (vehicle m/s or null), moving, running, dark, beach (0..1 nearness)}
  function update(dt, s) {
    if (!ctx) return;
    t += dt;
    const on = s.playing ? 1 : 0, smooth = 1 - Math.exp(-dt * 1.6);
    const set = (param, value) => { param.value += (value - param.value) * smooth; };
    const wave = 0.62 + 0.38 * Math.sin(t * 0.45) * Math.sin(t * 0.13 + 1.7);
    set(oceanGain.gain, on * (0.028 + 0.16 * s.beach) * wave);
    set(windGain.gain, on * (0.012 + 0.02 * s.beach + (s.speed ? Math.min(0.05, Math.abs(s.speed) * 0.0022) : 0) + (s.plane ? Math.min(0.06, Math.abs(s.speed || 0) * 0.0016) : 0)));
    set(cityGain.gain, on * (0.02 + 0.028 * (1 - s.beach)) * (0.75 + 0.25 * Math.sin(t * 0.21)));
    set(musicGain.gain, on * (s.speed !== null ? radio.gain : 0.5));
    if (musicFilter) musicFilter.frequency.setTargetAtTime(620 + radio.bright * 1500, ctx.currentTime, 0.2);
    if (s.playing) {
      chordTimer -= dt;
      if (chordTimer <= 0) { padChord(); chordTimer = 6.2 / (s.speed !== null ? radio.tempo : 1); }
    }
    const driving = s.speed !== null;
    set(engineGain.gain, on && driving ? 0.05 + Math.min(0.075, Math.abs(s.speed) * 0.0032) : 0);
    if (driving) {
      // Each vehicle family has its own voice: boat low and throaty,
      // jet ski a high whine, bike buzzy, car in between.
      const kind = s.plane ? 'plane' : s.craft || (s.bike ? 'bike' : 'car');
      const type = kind === 'bike' || kind === 'jetski' ? 'square' : 'sawtooth';
      if (engineOsc.type !== type) engineOsc.type = type;
      const rpm = kind === 'plane' ? 52 + (s.throttle || 0) * 88 + Math.abs(s.speed) * 0.7
        : kind === 'jetski' ? 118 + Math.abs(s.speed) * 11
        : kind === 'bike' ? 92 + Math.abs(s.speed) * 13
        : kind === 'boat' ? 46 + Math.abs(s.speed) * 5.2
        : 56 + Math.abs(s.speed) * 8.5;
      engineOsc.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.08);
      engineSub.frequency.setTargetAtTime(rpm / 2, ctx.currentTime, 0.08);
      engineFilter.frequency.setTargetAtTime(
        (kind === 'plane' ? 300 : kind === 'jetski' ? 640 : kind === 'bike' ? 520 : kind === 'boat' ? 300 : 360) +
        Math.abs(s.speed) * (kind === 'plane' ? 16 : kind === 'jetski' ? 66 : kind === 'bike' ? 72 : kind === 'boat' ? 34 : 46),
        ctx.currentTime, 0.1);
    }
    if (sirenGain) {
      const want = on && s.wanted > 0 ? 0.016 + s.wanted * 0.004 : 0;
      sirenGain.gain.setTargetAtTime(want, ctx.currentTime, 0.25);
      sirenOsc.frequency.setTargetAtTime(
        720 + 260 * (0.5 + 0.5 * Math.sin(t * 4.4)), ctx.currentTime, 0.05);
    }
    if (skidGain) skidGain.gain.setTargetAtTime(
      on && s.skidding ? 0.05 : 0, ctx.currentTime, 0.06);
    if (s.playing && !driving && s.moving) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        stepSide ^= 1;
        if (s.swimming) burst(1100, 0.16, 0.028, 'highpass'); // swim strokes
        else burst(stepSide ? 340 : 270, 0.09, 0.05);
        stepTimer = s.running ? 0.31 : 0.44;
      }
    } else stepTimer = 0.08;
    cueTimer -= dt;
    if (s.playing && cueTimer <= 0) {
      cueTimer = 5 + Math.random() * 9;
      if (s.dark > 0.65) { for (let i = 0; i < 5; i++) chirp(4200, 4200, 0.07, 0.008, i * 0.16); }
      else if (s.beach > 0.45 && Math.random() < 0.8) { chirp(1900, 1250, 0.32, 0.016); chirp(1750, 1180, 0.28, 0.012, 0.42); }
      else burst(650, 1.6, 0.018); // a distant car rolling past
    }
  }
  function setMuted(value) {
    muted = value;
    try { localStorage.setItem('sunline-sound-v1', muted ? 'off' : 'on'); } catch { /* ignore */ }
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.1);
    return muted;
  }
  function setRadio(station) { if (station) radio = station; }
  return { start, update, cue, setMuted, setRadio,
    get muted() { return muted; } };
}
