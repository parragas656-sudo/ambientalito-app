import React, { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { ClassificationResult } from "../../types";
import type { RecyclingCategory } from "../../../shared/residuos";
import { franjaDudosa, leerFoto, trazarSiluetas } from "../../lib/contorno";

const COLOR: Record<RecyclingCategory, string> = {
  plastic: "#60a5fa", glass: "#5eead4", metal: "#fde047", paper: "#d6a77a", organic: "#4ade80", agro: "#fb923c", hazardous: "#f87171", other: "#e2e8f0",
};

interface Props {
  src: string;
  items: ClassificationResult[] | null;
  active: number;
  show: boolean;
  /** Foto recién tomada: se pide la silueta a la IA. En el historial solo se traza en el celular */
  fresh: boolean;
  onSelect: (index: number) => void;
  onPatch: (index: number, patch: Partial<ClassificationResult>) => void;
  children?: React.ReactNode;
}

/** La foto completa, sin recortes, con la silueta de cada residuo marcada por su filo */
export default function FotoDetectada({ src, items, active, show, fresh, onSelect, onPatch, children }: Props) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [tracing, setTracing] = useState(false);
  const reduced = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const patch = useRef(onPatch);
  patch.current = onPatch;
  const ready = !!items?.length;

  useEffect(() => {
    if (!items?.length) return;
    const stop = new AbortController();
    setTracing(items.some((c) => c.boundingBox && !c.outline));
    (async () => {
      try {
        const foto = await leerFoto(src);
        if (stop.signal.aborted) return;
        items.forEach((c, i) => franjaDudosa(foto, c) && patch.current(i, { toxicBandBy: "doubt" }));
        await trazarSiluetas(foto, items, src, fresh, (i, outline) => patch.current(i, { outline }), stop.signal);
      } catch (err) { console.warn("No se pudieron trazar las siluetas:", err); }
      if (!stop.signal.aborted) setTracing(false);
    })();
    return () => stop.abort();
    // Solo se traza una vez por foto: los cambios de los propios residuos no lo repiten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, ready]);

  const W = size?.w ?? 4, H = size?.h ?? 3;
  const u = Math.max(W, H) / 100; // unidad relativa al tamaño de la foto
  const shapes = (items ?? []).map((c, i) => {
    const b = c.boundingBox;
    if (!b || b.length !== 4) return null;
    const [y0, x0, y1, x1] = [(b[0] / 1000) * H, (b[1] / 1000) * W, (b[2] / 1000) * H, (b[3] / 1000) * W];
    const d = c.outline?.map((r) => { let s = ""; for (let k = 0; k < r.length; k += 2) s += `${k ? "L" : "M"}${((r[k] / 10000) * W).toFixed(1)} ${((r[k + 1] / 10000) * H).toFixed(1)}`; return s + "Z"; }).join("");
    const e = Math.min(x1 - x0, y1 - y0) * 0.2;
    const corners = `M${x0} ${y0 + e}V${y0}H${x0 + e}M${x1 - e} ${y0}H${x1}V${y0 + e}M${x1} ${y1 - e}V${y1}H${x1 - e}M${x0 + e} ${y1}H${x0}V${y1 - e}`;
    let top = y0, cx = (x0 + x1) / 2;
    if (c.outline?.[0]) { top = H; for (const r of c.outline) for (let k = 1; k < r.length; k += 2) { const y = (r[k] / 10000) * H; if (y < top) { top = y; cx = (r[k - 1] / 10000) * W; } } }
    return { i, c, d, corners, box: `M${x0} ${y0}H${x1}V${y1}H${x0}Z`, top, cx, color: COLOR[c.recyclingCategory] ?? COLOR.other };
  }).filter((s) => s !== null);
  const order = [...shapes].sort((a, b) => Number(a.i === active) - Number(b.i === active));
  const current = shapes.find((s) => s.i === active);

  return (
    <div className="flex justify-center">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-xl" style={{ aspectRatio: `${W} / ${H}`, width: size ? `min(100%, calc(68vh * ${W / H}))` : "100%" }}>
        <img src={src} alt="Foto del residuo" className="block h-full w-full" onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth || 4, h: e.currentTarget.naturalHeight || 3 })} />

        {show && size && shapes.length > 0 && (
          <>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true" data-testid="siluetas">
              <defs>
                <mask id={`m${uid}`}><rect width={W} height={H} fill="#fff" />{shapes.map((s) => <path key={s.i} d={s.d ?? s.box} fill="#000" />)}</mask>
              </defs>
              <rect width={W} height={H} fill="#020617" opacity=".5" mask={`url(#m${uid})`} className="pointer-events-none" />
              {order.map((s) => {
                const on = s.i === active;
                return (
                  <g key={s.i} className="cursor-pointer" onClick={() => onSelect(s.i)}>
                    <path d={s.d ?? s.box} fill="transparent" style={{ pointerEvents: "all" }} />
                    {s.d ? (
                      <>
                        {on && <path d={s.d} fill="none" stroke={s.color} strokeOpacity=".35" strokeWidth="9" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
                        <path d={s.d} fill="none" stroke="#020617" strokeOpacity=".7" strokeWidth={on ? 4.5 : 3.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                        <motion.path key={s.d.length} d={s.d} fill="none" stroke={s.color} strokeWidth={on ? 3 : 2} strokeOpacity={on ? 1 : 0.85} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                          initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }} />
                      </>
                    ) : <path d={s.corners} fill="none" stroke={s.color} strokeWidth={on ? 4 : 2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
                    {shapes.length > 1 && !on && (
                      <g transform={`translate(${Math.min(W - 3 * u, Math.max(3 * u, s.cx))} ${Math.max(3.2 * u, s.top - 0.4 * u)})`}>
                        <circle r={2.7 * u} fill="#0f172a" stroke={s.color} strokeWidth={0.5 * u} /><text y={1.15 * u} textAnchor="middle" fontSize={3.2 * u} fontWeight="800" fill="#fff">{s.i + 1}</text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
            {current && (
              <div className="pointer-events-none absolute max-w-[90%]" style={{ top: `${Math.max(0, (current.top / H) * 100)}%`, left: `${4 + (current.cx / W) * 92}%`, transform: `translateX(-${(current.cx / W) * 100}%)` }}>
                <span className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-bold text-slate-950 shadow-lg ${current.top / H > 0.12 ? "-translate-y-[calc(100%+8px)]" : "translate-y-2"}`} style={{ backgroundColor: current.color }}>
                  {shapes.length > 1 && <span className="tabular-nums">{current.i + 1}</span>}
                  <span className="truncate">{current.c.spanishMaterialName}</span>
                </span>
              </div>
            )}
            {tracing && fresh && (
              <div role="status" className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#020617]/85 px-3 py-1.5 text-sm font-semibold text-[#f8fafc]">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#f8fafc]/30 border-t-[#34d399]" aria-hidden="true" /> Ajustando al filo
              </div>
            )}
          </>
        )}
        {children}
      </div>
    </div>
  );
}
