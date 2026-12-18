import React, { useState } from "react";
import { ExternalLink, Phone } from "lucide-react";
import type { ClassificationResult } from "../../types";
import { AVISO_LAVADO, EMERGENCIA, FRANJAS, FRANJA_ORDEN, FUENTE_FRANJA, PELIGROS, PELIGROSOS, esFranja, normalizarTipo, type LecturaFranja } from "../../../shared/toxicidad";

function Emergencia() {
  return (
    <a href={`tel:${EMERGENCIA.tel}`} className="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10">
      <Phone className="h-4 w-4 shrink-0" aria-hidden="true" /> {EMERGENCIA.texto}
    </a>
  );
}

/** Grado de toxicidad: por la franja de la etiqueta si es agroquímico, o por el tipo de residuo si es otro peligroso */
export default function Toxicidad({ item, onBand }: { item: ClassificationResult; onBand: (band: LecturaFranja) => void }) {
  const [picking, setPicking] = useState(false);

  if (!item.isAgrochemical) {
    if (item.recyclingCategory !== "hazardous") return null;
    const tipo = PELIGROSOS[normalizarTipo(item.hazardType)];
    return (
      <section aria-label="Grado de peligro" className="mt-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-white">Peligro {tipo.nivel.toLowerCase()}</h3>
          <span className="flex gap-1" aria-hidden="true">{[1, 2, 3].map((n) => <span key={n} className={`h-2.5 w-7 rounded-full ${n <= (tipo.nivel === "Alto" ? 3 : 2) ? "bg-red-500" : "bg-white/15"}`} />)}</span>
        </div>
        <ul className="mt-2 flex flex-wrap gap-2">{tipo.peligros.map((p) => <li key={p} className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-sm font-semibold text-white">{PELIGROS[p].icon} {PELIGROS[p].label}</li>)}</ul>
        <p className="mt-3 text-sm leading-relaxed text-slate-200">{tipo.porque} {tipo.cuidado}</p>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">Nivel orientativo de la app según el tipo de residuo. La franja de color solo existe en plaguicidas.</p>
        <Emergencia />
      </section>
    );
  }

  // Con el color en duda no se muestra ningún grado: un grado menor por error sería peligroso
  const doubt = item.toxicBandBy === "doubt";
  const band = !doubt && esFranja(item.toxicBand) ? item.toxicBand : null;
  const info = band && FRANJAS[band];
  const choose = picking || !info;

  return (
    <section aria-label="Toxicidad" className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50">
      {info && (
        <div className="px-4 py-3" style={{ backgroundColor: info.hex, color: info.tinta }}>
          <p className="text-sm font-semibold">Franja {band === "rojo" ? "roja" : band === "amarillo" ? "amarilla" : band}</p>
          <h3 className="text-xl font-extrabold leading-tight">{info.grado}</h3>
          <p className="mt-0.5 text-sm">{info.categoria}</p>
        </div>
      )}
      <div className="p-4">
        {info ? (
          <>
            <div className="flex items-center gap-3" role="img" aria-label={`Toxicidad ${info.nivel} de 4`}>
              <span className="text-sm text-slate-300">Menor</span>
              <span className="grid flex-1 grid-cols-4 gap-1.5">
                {[...FRANJA_ORDEN].reverse().map((b) => <span key={b} className={`h-3 rounded-full ${b === band ? "ring-2 ring-white ring-offset-2 ring-offset-slate-950" : "opacity-35"}`} style={{ backgroundColor: FRANJAS[b].hex }} />)}
              </span>
              <span className="text-sm text-slate-300">Mayor</span>
            </div>
            {(item.labelName || item.labelActive) && (
              <p className="mt-3 text-sm text-slate-200">En la etiqueta se lee: <strong className="text-white">{[item.labelName, item.labelActive].filter(Boolean).join(", ")}</strong></p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-slate-200">{info.cuidado}</p>
            {info.nota && <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{info.nota}</p>}
          </>
        ) : (
          <>
            <h3 className="text-lg font-bold text-white">¿De qué color es la franja?</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{doubt ? "Se ve una franja, pero su color no está claro en la foto." : "No se distingue en la foto."} Búscala en la parte de abajo de la etiqueta: indica el grado de toxicidad. Mientras tanto, trátalo como muy tóxico.</p>
          </>
        )}

        {choose ? (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Color de la franja">
            {FRANJA_ORDEN.map((b) => (
              <button key={b} type="button" onClick={() => { onBand(b); setPicking(false); }} className="min-h-11 rounded-xl px-3 py-2 text-base font-bold capitalize cursor-pointer" style={{ backgroundColor: FRANJAS[b].hex, color: FRANJAS[b].tinta }}>{b}</button>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-300">{item.toxicBandBy === "person" ? "Color indicado por ti." : "Color leído por la IA."} <button type="button" onClick={() => setPicking(true)} className="py-1 font-semibold text-white underline underline-offset-4 cursor-pointer">¿Es otro color?</button></p>
        )}

        <p className="mt-3 border-t border-white/10 pt-3 text-sm font-semibold leading-relaxed text-white">{AVISO_LAVADO}</p>
        <Emergencia />
        <a href={FUENTE_FRANJA.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 py-1 text-sm text-emerald-300 underline underline-offset-4">{FUENTE_FRANJA.texto} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a>
      </div>
    </section>
  );
}
