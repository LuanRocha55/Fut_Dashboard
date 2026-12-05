export const soundWhistle = { type: "whistle", volume: 0.3 };
export const soundGoal = { type: "goal", volume: 0.4 };
export const soundMiss = { type: "miss", volume: 0.5 };

let _audioCtx = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!_audioCtx) {
    _audioCtx = new Ctx();
  }
  if (_audioCtx.state === "suspended") {
    _audioCtx.resume().catch(() => {});
  }
  return _audioCtx;
}

export function isAudioMuted() {
  try {
    return (
      typeof localStorage !== "undefined" &&
      localStorage.getItem("FUT_AUDIO_MUTED") === "true"
    );
  } catch {
    return false;
  }
}

export function setAudioMuted(muted) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("FUT_AUDIO_MUTED", muted ? "true" : "false");
    }
  } catch {
    // ignore storage errors
  }
}

function playWhistle(ctx, volume) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const masterGain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(2850, now);
  osc.frequency.exponentialRampToValueAtTime(2650, now + 0.35);

  lfo.type = "sine";
  lfo.frequency.setValueAtTime(36, now);
  lfoGain.gain.setValueAtTime(110, now);

  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.linearRampToValueAtTime(volume * 0.4, now + 0.02);
  masterGain.gain.setValueAtTime(volume * 0.35, now + 0.25);
  masterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

  osc.connect(masterGain);
  masterGain.connect(ctx.destination);

  osc.start(now);
  lfo.start(now);
  osc.stop(now + 0.4);
  lfo.stop(now + 0.4);
}

function createNoiseBuffer(ctx, durationSec) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playGoal(ctx, volume) {
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 1.15);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(650, now);
  filter.frequency.linearRampToValueAtTime(1350, now + 0.45);
  filter.Q.value = 0.8;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume * 0.55, now + 0.15);
  gain.gain.setValueAtTime(volume * 0.5, now + 0.6);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + 1.15);

  // Acorde leve de celebração
  [523.25, 659.25, 783.99].forEach((freq) => {
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(volume * 0.1, now + 0.05);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  });
}

function playMiss(ctx, volume) {
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.75);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(550, now);
  filter.frequency.exponentialRampToValueAtTime(220, now + 0.7);
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume * 0.45, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + 0.75);
}

export const playSound = (audio) => {
  if (!audio || isAudioMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const volume = typeof audio.volume === "number" ? audio.volume : 0.4;
    if (audio.type === "whistle") playWhistle(ctx, volume);
    else if (audio.type === "goal") playGoal(ctx, volume);
    else if (audio.type === "miss") playMiss(ctx, volume);
  } catch (e) {
    console.warn("Áudio bloqueado pelo navegador", e);
  }
};
