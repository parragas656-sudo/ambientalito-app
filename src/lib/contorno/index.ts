import { colorDeFranja, esFranja } from "../../../shared/toxicidad";
import type { ClassificationResult } from "../../types";
import type { Caja, Foto, Punto } from "./silueta";
import type { Pedido, Respuesta, Tarea } from "./trabajador";

const LADO = 1280;

export function leerFoto(src: string): Promise<Foto> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return reject(new Error("Sin canvas"));
      ctx.drawImage(img, 0, 0, c.width, c.height);
      try { const d = ctx.getImageData(0, 0, c.width, c.height); resolve({ width: c.width, height: c.height, data: d.data }); } catch (e) { reject(e); }
    };
    img.onerror = () => reject(new Error("No se pudo leer la foto"));
    img.src = src;
  });
}

const aCaja = (b: number[], f: Foto): Caja => ({ x0: (b[1] / 1000) * f.width, y0: (b[0] / 1000) * f.height, x1: (b[3] / 1000) * f.width, y1: (b[2] / 1000) * f.height });

/** Une el recuadro con la guía, por si alguno de los dos dejó fuera una parte */
function tarea(index: number, box: number[], f: Foto, puntos?: number[][] | null): Tarea {
  const caja = aCaja(box, f);
  if (!puntos) return { index, caja };
  const guia = puntos.map(([y, x]): Punto => [(x / 1000) * f.width, (y / 1000) * f.height]);
  const xs = guia.map((p) => p[0]), ys = guia.map((p) => p[1]);
  return { index, guia, caja: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } };
}

/** Traza en segundo plano. Si el navegador no puede, no pasa nada: quedan las esquinas del recuadro */
function trazar(foto: Foto, tareas: Tarea[], listo: (index: number, outline: number[][]) => void, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (!tareas.length || signal.aborted) return resolve();
    let w: Worker;
    try { w = new Worker(new URL("./trabajador.ts", import.meta.url), { type: "module" }); } catch { return resolve(); }
    const fin = () => { clearTimeout(t); w.terminate(); resolve(); };
    const t = setTimeout(fin, 45_000);
    signal.addEventListener("abort", fin, { once: true });
    w.onerror = fin;
    w.onmessage = (e: MessageEvent<Respuesta>) => { if (e.data.fin) fin(); else if (e.data.outline && !signal.aborted) listo(e.data.index, e.data.outline); };
    w.postMessage({ foto, tareas } satisfies Pedido);
  });
}

/**
 * Siluetas de todos los residuos. Primero una rápida con el recuadro; después, si `pedirGuia`, la precisa
 * con la silueta que marca la IA. Llama a `listo` cada vez que mejora una.
 */
export async function trazarSiluetas(foto: Foto, items: ClassificationResult[], src: string, pedirGuia: boolean, listo: (index: number, outline: number[][]) => void, signal: AbortSignal) {
  const con = items.map((c, i) => ({ c, i })).filter(({ c }) => c.boundingBox?.length === 4 && !c.outline);
  if (!con.length) return;
  const precisas = new Set<number>();
  const rapida = trazar(foto, con.map(({ c, i }) => tarea(i, c.boundingBox!, foto)), (i, o) => { if (!precisas.has(i)) listo(i, o); }, signal);
  if (pedirGuia) {
    try {
      const r = await fetch("/api/contorno", { method: "POST", headers: { "Content-Type": "application/json" }, signal, body: JSON.stringify({ image: src, items: con.map(({ c }) => ({ name: c.spanishMaterialName, box: c.boundingBox })) }) });
      const d = r.ok ? await r.json() : null;
      const guias: Tarea[] = con.flatMap(({ c, i }, k) => (d?.outlines?.[k] ? [tarea(i, c.boundingBox!, foto, d.outlines[k])] : []));
      await trazar(foto, guias, (i, o) => { precisas.add(i); listo(i, o); }, signal);
    } catch { /* sin guía queda la silueta rápida */ }
  }
  await rapida;
}

/** Compara la franja que leyó la IA con el color real de los píxeles. true = no coinciden */
export function franjaDudosa(foto: Foto, c: ClassificationResult): boolean {
  if (!c.isAgrochemical || !esFranja(c.toxicBand) || !c.toxicBandBox || c.toxicBandBy) return false;
  const b = aCaja(c.toxicBandBox, foto), x0 = Math.floor(b.x0), y0 = Math.floor(b.y0), w = Math.min(foto.width, Math.ceil(b.x1)) - x0, h = Math.min(foto.height, Math.ceil(b.y1)) - y0;
  if (w < 6 || h < 3) return false;
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) px.set(foto.data.subarray(((y0 + y) * foto.width + x0) * 4, ((y0 + y) * foto.width + x0 + w) * 4), y * w * 4);
  const visto = colorDeFranja(px);
  return visto !== null && visto !== c.toxicBand;
}
