// Emberwild — sound, synthesized live with Web Audio. No audio files, no
// network: every effect is a few oscillators shaped in code. Mute with M.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, low) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low || 900;
  const gain = a.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(t);
}

export const sfx = {
  play(name) {
    if (muted) return;
    switch (name) {
      case 'chop': noise(0.09, 0.25, 500); tone(140, 0.08, 'triangle', 0.2, 70); break;
      case 'pickup': tone(660, 0.09, 'sine', 0.18, 990); break;
      case 'craft': tone(523, 0.12, 'sine', 0.2); setTimeout(() => tone(784, 0.16, 'sine', 0.2), 90); break;
      case 'eat': tone(300, 0.1, 'sine', 0.16, 420); break;
      case 'hurt': tone(180, 0.22, 'sawtooth', 0.22, 70); break;
      case 'swing': noise(0.12, 0.12, 2400); break;
      case 'wolf': tone(95, 0.5, 'sawtooth', 0.16, 60); break;
      case 'die': tone(220, 0.5, 'triangle', 0.2, 55); break;
      case 'dawn': tone(392, 0.18, 'sine', 0.16); setTimeout(() => tone(523, 0.2, 'sine', 0.16), 140); break;
      case 'dusk': tone(330, 0.25, 'sine', 0.14, 196); break;
      case 'fire': noise(0.3, 0.05, 400); break;
      default: break;
    }
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
};
