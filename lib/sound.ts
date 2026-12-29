"use client";
/** a soft paper rustle, made on the fly with WebAudio (no sound files) */

let ac: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function buffer(a: AudioContext) {
  if (noise) return noise;
  const len = Math.floor(a.sampleRate * 0.6);
  noise = a.createBuffer(1, len, a.sampleRate);
  const d = noise.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.03 * white) / 1.03;
    // paper = brownish noise with little crackles
    const crackle = Math.random() < 0.012 ? (Math.random() * 2 - 1) * 2.4 : 0;
    d[i] = white * 0.35 + brown * 3.2 + crackle;
  }
  return noise;
}

export function rustle(strength = 1) {
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") void ac.resume();
    const a = ac;
    const t = a.currentTime + 0.01;
    const dur = 0.38 + Math.random() * 0.12;

    const src = a.createBufferSource();
    src.buffer = buffer(a);
    src.playbackRate.value = 0.85 + Math.random() * 0.35;

    const bp = a.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(3200, t);
    bp.frequency.exponentialRampToValueAtTime(900, t + dur);

    const hp = a.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 350;

    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16 * strength, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.06 * strength, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp).connect(hp).connect(g).connect(a.destination);
    src.start(t, Math.random() * 0.1);
    src.stop(t + dur + 0.05);
  } catch {
    /* no audio, no problem */
  }
}
