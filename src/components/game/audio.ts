// Un solo contexto de audio para todo el juego: los navegadores móviles limitan cuántos se pueden abrir.
let shared: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  const Ctor = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctor) return null;
  if (!shared) shared = new Ctor() as AudioContext;
  if (shared.state === "suspended") void shared.resume();
  return shared;
}
