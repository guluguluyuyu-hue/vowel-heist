// Tiny WebAudio blips, drawn from oscillators only: no audio files, nothing to load, and
// every call is safe before the first user gesture (it simply stays silent until a
// gesture has unlocked the context) or on a browser without WebAudio at all.

let context = null;

function ensureContext() {
  if (context !== null) return context;
  try {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (AudioContextClass === undefined) return null;
    context = new AudioContextClass();
  } catch {
    context = null;
  }
  return context;
}

function blip(frequency, seconds, { type = 'sine', gain = 0.08, when = 0 } = {}) {
  const audio = ensureContext();
  if (audio === null || audio.state === 'suspended') return;
  const start = audio.currentTime + when;
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(gain, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(envelope).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

/** Call from any click or key press so the browser lets later sounds play. */
export function unlockSound() {
  const audio = ensureContext();
  if (audio !== null && audio.state === 'suspended') void audio.resume();
}

export const sound = {
  restored() {
    blip(660, 0.09, { type: 'triangle' });
  },
  wrong() {
    blip(140, 0.16, { type: 'sawtooth', gain: 0.05 });
  },
  hinted() {
    blip(520, 0.1, { type: 'triangle' });
    blip(780, 0.12, { type: 'triangle', when: 0.07 });
  },
  solved() {
    blip(523, 0.1, { type: 'triangle' });
    blip(659, 0.1, { type: 'triangle', when: 0.08 });
    blip(784, 0.16, { type: 'triangle', when: 0.16 });
  },
  over() {
    blip(392, 0.14, { type: 'triangle' });
    blip(330, 0.14, { type: 'triangle', when: 0.13 });
    blip(262, 0.24, { type: 'triangle', when: 0.26 });
  },
};
