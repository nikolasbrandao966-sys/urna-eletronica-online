'use client';

type Ctx = AudioContext | null;
let ctx: Ctx = null;
let muted = false;

export function isMuted() { return muted; }

export function setMuted(value: boolean) {
  muted = value;
  if (typeof window !== 'undefined') window.localStorage.setItem('urna:mudo', value ? '1' : '0');
}

export function initMute() {
  if (typeof window === 'undefined') return false;
  muted = window.localStorage.getItem('urna:mudo') === '1';
  return muted;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Impl = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Impl) return null;
    ctx = new Impl();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, gain: number, type: OscillatorType = 'square') {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const vol = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  vol.gain.setValueAtTime(0.0001, ac.currentTime + start);
  vol.gain.exponentialRampToValueAtTime(gain, ac.currentTime + start + 0.008);
  vol.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(vol).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

/** Tecla numerica: bip curto e seco, igual ao clique da urna. */
export function playKey() {
  if (muted) return;
  tone(1568, 0, 0.05, 0.05, 'square');
}

/** BRANCO / CORRIGE: bip um pouco mais grave. */
export function playKeyBaixa() {
  if (muted) return;
  tone(1046, 0, 0.06, 0.05, 'square');
}

/** CONFIRMA: o "plim" grave de duas notas da urna. */
export function playConfirm() {
  if (muted) return;
  tone(784, 0, 0.1, 0.13, 'triangle');
  tone(523, 0.08, 0.18, 0.13, 'triangle');
  tone(1568, 0.08, 0.05, 0.035, 'square');
}

/** Erro / tecla invalida: buzz curto. */
export function playError() {
  if (muted) return;
  tone(196, 0, 0.18, 0.09, 'sawtooth');
}

/** Fim da votacao: tres notas ascendentes, igual ao FIM da urna. */
export function playFim() {
  if (muted) return;
  tone(523, 0, 0.13, 0.11, 'triangle');
  tone(659, 0.14, 0.13, 0.11, 'triangle');
  tone(784, 0.28, 0.38, 0.11, 'triangle');
}
