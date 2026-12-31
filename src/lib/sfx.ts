let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function tone(freq: number, start: number, duration: number, type: OscillatorType = "sine", gain = 0.2) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.value = gain;
  osc.connect(amp).connect(c.destination);
  osc.start(c.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + duration);
  osc.stop(c.currentTime + start + duration);
}

function sweep(f1: number, f2: number, duration: number, type: OscillatorType = "sawtooth", gain = 0.12) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f1, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(f2, c.currentTime + duration);
  amp.gain.value = gain;
  osc.connect(amp).connect(c.destination);
  osc.start();
  amp.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.stop(c.currentTime + duration);
}

/** Filtered white noise — a crowd roar. */
function noise(duration: number, gain = 0.12) {
  const c = getCtx();
  if (!c) return;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * duration), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  const amp = c.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(c.destination);
  src.start();
}

export const sfx = {
  thud: () => tone(90, 0, 0.16, "square", 0.2),
  post: () => tone(880, 0, 0.3, "triangle", 0.22),
  power: () => sweep(180, 1400, 0.55),
  cheer: () => noise(1.4, 0.16),
  fulltime: () => [0, 0.3, 0.6].forEach((t) => tone(1200, t, t === 0.6 ? 0.6 : 0.2, "square", 0.1)),
  kick: () => tone(180, 0, 0.1, "square", 0.15),
  goal: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.25, "sine", 0.2));
  },
  save: () => tone(120, 0, 0.35, "sawtooth", 0.15),
  whistle: () => tone(1200, 0, 0.4, "square", 0.1),
  missile: () => sweep(900, 220, 0.3, "sawtooth", 0.06),
  gun: () => noise(0.05, 0.05),
  morph: () => { sweep(90, 1500, 2.3, "sawtooth", 0.05); sweep(180, 2400, 2.3, "sine", 0.09); [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3 + i * 0.24, 0.35, "triangle", 0.1)); },
  unleash: () => { sweep(900, 50, 0.7, "square", 0.1); noise(0.6, 0.25); [523, 659, 784, 1047].forEach((f) => tone(f, 0.05, 1, "triangle", 0.09)); },
  zap: () => { sweep(2400, 90, 0.45, "square", 0.07); noise(0.3, 0.2); },
  shield: () => { sweep(220, 900, 0.5, "sine", 0.16); tone(1320, 0.12, 0.5, "sine", 0.08); },
  shift: () => { noise(0.25, 0.15); [180, 240, 320, 430, 580].forEach((f, i) => { tone(f, i * 0.09, 0.08, "square", 0.07); }); sweep(120, 1400, 0.7, "sawtooth", 0.06);
    for (let i = 0; i < 13; i++) { tone(130 + (i % 4) * 55, 0.6 + i * 0.25, 0.05, "square", 0.09); tone(1900 - (i % 3) * 420, 0.63 + i * 0.25, 0.09, "triangle", 0.05); } }, // parts clanking into place,
  loop: () => { sweep(240, 1300, 0.6, "triangle", 0.1); noise(0.9, 0.08); },
  laser: () => sweep(1500, 160, 0.4, "sawtooth", 0.06),
  whoosh: () => sweep(300, 1100, 0.25, "triangle", 0.09),
  boom: () => { tone(70, 0, 0.35, "square", 0.16); noise(0.35, 0.3); },
  alarm: () => [0, 0.28, 0.56].forEach((t) => tone(t === 0.28 ? 520 : 700, t, 0.22, "square", 0.07)),
  magic: () => [523, 784, 1047, 1568].forEach((f, i) => tone(f, i * 0.09, 0.5, "sine", 0.13)),
  coin: () => [988, 1319].forEach((f, i) => tone(f, i * 0.06, 0.12, "triangle", 0.12)),
  correct: () => [659, 988].forEach((f, i) => tone(f, i * 0.09, 0.18, "sine", 0.16)),
  wrong: () => tone(160, 0, 0.26, "sawtooth", 0.14),
};
