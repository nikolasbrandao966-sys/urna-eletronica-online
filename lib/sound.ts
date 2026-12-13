'use client';

type Ctx = AudioContext | null;
let ctx: Ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('urna:mudo', value ? '1' : '0');
  }
}

export function initMute() {
  if (typeof window === 'undefined') return false;
  muted = window.localStorage.getItem('urna:mudo') === '1';
  return muted;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Impl =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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

/** Tecla numerica: clique curto e seco. */
export function playKey() {
  if (muted) return;
  tone(1180, 0, 0.045, 0.05, 'square');
}

/** CONFIRMA: o "plim" grave de duas notas da urna. */
export function playConfirm() {
  if (muted) return;
  tone(880, 0, 0.09, 0.12, 'triangle');
  tone(660, 0.075, 0.16, 0.12, 'triangle');
  tone(1320, 0.075, 0.05, 0.03, 'square');
}

/** Erro / tecla invalida. */
export function playError() {
  if (muted) return;
  tone(240, 0, 0.16, 0.08, 'sawtooth');
}

/** Fim da votacao: sequencia ascendente. */
export function playFim() {
  if (muted) return;
  tone(660, 0, 0.12, 0.1, 'triangle');
  tone(880, 0.12, 0.12, 0.1, 'triangle');
  tone(1180, 0.24, 0.34, 0.1, 'triangle');
}
