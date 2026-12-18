import { siluetaDe, type Caja, type Foto, type Punto } from "./silueta";

export interface Tarea { index: number; caja: Caja; guia?: Punto[] }
export interface Pedido { foto: Foto; tareas: Tarea[] }
export interface Respuesta { index: number; outline: number[][] | null; fin?: boolean }

self.onmessage = (e: MessageEvent<Pedido>) => {
  const { foto, tareas } = e.data;
  for (const t of tareas) {
    let outline: number[][] | null = null;
    try {
      const s = siluetaDe(foto, t.caja, t.guia);
      if (s) outline = s.anillos.map((r) => r.flatMap(([x, y]) => [Math.round((x / foto.width) * 10000), Math.round((y / foto.height) * 10000)]));
    } catch (err) { console.warn("No se pudo trazar la silueta:", err); }
    (self as unknown as Worker).postMessage({ index: t.index, outline } satisfies Respuesta);
  }
  (self as unknown as Worker).postMessage({ index: -1, outline: null, fin: true } satisfies Respuesta);
};
