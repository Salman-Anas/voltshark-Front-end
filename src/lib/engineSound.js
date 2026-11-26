// Synthesised motor sound for the throttle demo. No audio files: everything is built with Web Audio
// so it follows speed and throttle exactly. Must be started from a user gesture (the throttle press).

function distortionCurve(amount) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
  }
  return curve;
}

function noiseBuffer(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    // Brown-ish noise: deeper than white, reads as rumble rather than hiss.
    last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
    data[i] = last * 3.5;
  }
  return buf;
}

export function createEngineSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const t0 = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 6;
  master.connect(comp).connect(ctx.destination);

  // Growl: two detuned saws through a soft clipper and a lowpass that opens with throttle.
  const growlGain = ctx.createGain();
  growlGain.gain.value = 0;
  const shaper = ctx.createWaveShaper();
  shaper.curve = distortionCurve(18);
  shaper.oversample = '2x';
  const growlFilter = ctx.createBiquadFilter();
  growlFilter.type = 'lowpass';
  growlFilter.Q.value = 6;
  growlFilter.frequency.value = 200;
  const sawA = ctx.createOscillator();
  const sawB = ctx.createOscillator();
  sawA.type = 'sawtooth';
  sawB.type = 'square';
  sawB.detune.value = -1180; // roughly an octave down, slightly off for beating
  const sawMix = ctx.createGain();
  sawMix.gain.value = 0.5;
  sawA.connect(sawMix);
  sawB.connect(sawMix);
  sawMix.connect(shaper).connect(growlFilter).connect(growlGain).connect(master);

  // Flutter on the growl so it pulses like a working motor rather than a flat tone.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 22;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0;
  lfo.connect(lfoDepth).connect(growlGain.gain);

  // Electric whine: the bit that tells you it's an EV. Rises high with speed.
  const whine = ctx.createOscillator();
  whine.type = 'sine';
  const whine2 = ctx.createOscillator();
  whine2.type = 'triangle';
  const whineGain = ctx.createGain();
  whineGain.gain.value = 0;
  whine.connect(whineGain);
  whine2.connect(whineGain);
  whineGain.connect(master);

  // Rumble and wind: filtered noise.
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx);
  noise.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.Q.value = 0.8;
  noiseFilter.frequency.value = 140;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0;
  noise.connect(noiseFilter).connect(noiseGain).connect(master);

  [sawA, sawB, lfo, whine, whine2, noise].forEach((n) => n.start(t0));

  let muted = false;
  let suspendTimer;
  const k = 0.06; // smoothing time constant, seconds
  const set = (param, v, tc = k) => param.setTargetAtTime(v, ctx.currentTime, tc);

  return {
    // speed 0..1, throttle 0..1
    update({ speed, throttle }) {
      const active = speed > 0.003 || throttle > 0;
      if (active && ctx.state === 'suspended') ctx.resume();
      clearTimeout(suspendTimer);
      if (!active) suspendTimer = setTimeout(() => ctx.state === 'running' && ctx.suspend(), 1200);

      const base = 38 + speed * 150 + throttle * 18;
      set(sawA.frequency, base);
      set(sawB.frequency, base);
      set(growlFilter.frequency, 160 + speed * 900 + throttle * 1400);
      set(growlGain.gain, active ? 0.08 + throttle * 0.34 + speed * 0.06 : 0);
      set(lfo.frequency, 16 + speed * 40);
      set(lfoDepth.gain, throttle * 0.12);

      set(whine.frequency, 260 + speed * 2100);
      set(whine2.frequency, 390 + speed * 3150);
      set(whineGain.gain, active ? 0.015 + speed * 0.05 : 0);

      set(noiseFilter.frequency, 120 + speed * 900);
      set(noiseGain.gain, active ? throttle * 0.35 + speed * 0.18 : 0);

      set(master.gain, muted || !active ? 0 : 0.7, active ? 0.04 : 0.25);
    },
    // Short punch when the throttle is first opened.
    rev() {
      if (muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      growlFilter.frequency.cancelScheduledValues(now);
      growlFilter.frequency.setValueAtTime(growlFilter.frequency.value, now);
      growlFilter.frequency.linearRampToValueAtTime(2600, now + 0.08);
      growlFilter.frequency.setTargetAtTime(900, now + 0.08, 0.25);
    },
    setMuted(m) {
      muted = m;
      set(master.gain, 0, 0.05);
    },
    close() {
      clearTimeout(suspendTimer);
      ctx.close();
    },
  };
}
