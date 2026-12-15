import type { SaveState } from '../types';

let ac: AudioContext | null = null;
let melodyStep = 0;
let musicTimer: number | null = null;
let getStateRef: (() => SaveState) | null = null;
let isModalOpenRef: (() => boolean) | null = null;

export function initAudio(getState: () => SaveState, isModalOpen: () => boolean): void {
  getStateRef = getState;
  isModalOpenRef = isModalOpen;

  const unlock = () => {
    if (!window.AudioContext) return;
    if (!ac) ac = new AudioContext();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  if (musicTimer !== null) window.clearInterval(musicTimer);
  // Soft Ghibli-inspired forest pentatonic kalimba ambience (off by default until turned up in settings)
  const bassNotes = [174.61, 146.83, 196.0, 130.81]; // F3, D3, G3, C3
  const melRatios = [2, 2.5, 3, 0, 3.75, 3, 0, 2.5, 2, 3, 3.333, 0, 4, 3, 0, 2.5, 2, 3, 4, 3.75, 0, 3, 0, 0, 3, 4, 5, 0, 4, 3, 2.5, 0];

  musicTimer = window.setInterval(() => {
    const st = getStateRef?.();
    if (!ac || !st || st.musicVol <= 0.01 || document.hidden) return;
    const i = melodyStep++ % melRatios.length;
    const base = bassNotes[i >> 3];
    const modalDamp = isModalOpenRef?.() ? 0.35 : 1;
    const vol = 0.085 * st.musicVol * modalDamp;
    if (i % 8 === 0) playTone(base, vol, 2.8, 'sine');
    const ratio = melRatios[i];
    if (ratio > 0) playTone(base * ratio, vol * 0.58, 1.5, 'triangle');
  }, 560);
}

function playTone(freq: number, volume: number, duration: number, type: OscillatorType = 'sine'): void {
  if (!ac || volume <= 0.0005) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const t = ac.currentTime;
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ac.destination);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  } catch {
    // Ignore audio context edge errors on locked mobile tabs
  }
}

export function playSfx(kind: 'tap' | 'slice' | 'correct' | 'milestone' | 'wrong' | 'fox'): void {
  const st = getStateRef?.();
  const vol = st ? st.soundVol : 0.35;
  if (!ac || vol <= 0.01) return;

  if (kind === 'tap') {
    playTone(440, 0.1 * vol, 0.08, 'triangle');
  } else if (kind === 'slice') {
    playTone(587.33, 0.14 * vol, 0.12, 'triangle');
  } else if (kind === 'correct') {
    playTone(523.25, 0.2 * vol, 0.28, 'sine');
    setTimeout(() => playTone(659.25, 0.22 * vol, 0.32, 'sine'), 110);
  } else if (kind === 'milestone') {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playTone(f, 0.22 * vol, 0.42, 'sine'), idx * 125);
    });
  } else if (kind === 'wrong') {
    playTone(246.94, 0.16 * vol, 0.22, 'triangle');
  } else if (kind === 'fox') {
    playTone(740, 0.14 * vol, 0.12, 'sine');
    setTimeout(() => playTone(987.77, 0.14 * vol, 0.18, 'sine'), 95);
  }
}
