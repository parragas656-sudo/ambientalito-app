import { getAudioContext } from "../game/audio";

type Note = [freq: number, at: number, length: number, type?: OscillatorType, volume?: number];

const SOUNDS: Record<string, Note[]> = {
  tap: [[420, 0, 0.07]],
  pick: [[520, 0, 0.08], [780, 0.07, 0.1]],
  good: [[523, 0, 0.12], [659, 0.08, 0.12], [784, 0.16, 0.2]],
  bad: [[210, 0, 0.16, "triangle", 0.09], [150, 0.12, 0.22, "triangle", 0.09]],
  flip: [[300, 0, 0.05], [460, 0.04, 0.06]],
  win: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.34]],
  water: [[900, 0, 0.06], [700, 0.06, 0.06], [980, 0.12, 0.08]],
  turn: [[180, 0, 0.12, "triangle", 0.08], [240, 0.12, 0.12, "triangle", 0.08]],
};

const KEY = "eco_juegos_silencio";
let muted = (() => { try { return localStorage.getItem(KEY) === "si"; } catch { return false; } })();

export const isMuted = () => muted;
export function setMuted(value: boolean) {
  muted = value;
  try { localStorage.setItem(KEY, value ? "si" : "no"); } catch { /* sin almacenamiento */ }
}

export function play(name: keyof typeof SOUNDS) {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    for (const [freq, at, length, type = "sine", volume = 0.06] of SOUNDS[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + at;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    }
  } catch { /* sin sonido */ }
}

/** Mejor marca de cada juego, guardada en este dispositivo */
export function loadBest(id: string): number {
  try { return Number(localStorage.getItem(`eco_juego_${id}`)) || 0; } catch { return 0; }
}
export function saveBest(id: string, stars: number) {
  if (stars <= loadBest(id)) return;
  try { localStorage.setItem(`eco_juego_${id}`, String(stars)); } catch { /* sin almacenamiento */ }
}
