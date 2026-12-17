import React, { useState } from "react";
import { ExternalLink } from "lucide-react";
import { ECUADOR, EPA, Norma, REVIEWED_ON } from "../../shared/normas";
import { KM_PER_KG_CO2, MATERIALS, MATERIAL_KEYS, co2Factor } from "../../shared/residuos";

const VIEWS = [
  { id: "ecuador", label: "Ecuador" },
  { id: "epa", label: "EPA" },
  { id: "co2", label: "Cómo se calcula" },
] as const;

const FOOD_SCALE = ["Evitar que sobre", "Donar o transformar en otro alimento", "Dar a animales o dejar en el campo", "Compostar o generar biogás con buen uso del residuo", "Último recurso: relleno, incineración o desagüe"];

const num = (n: number) => n.toLocaleString("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const Item: React.FC<{ n: Norma }> = ({ n }) => (
  <li className="p-5">
    {n.status && (
      <span className={`mb-2 inline-block rounded-md px-2 py-1 text-xs font-bold ${n.status.tone === "warn" ? "bg-amber-400/20 text-amber-200" : "bg-emerald-400/20 text-emerald-200"}`}>
        {n.status.text}
      </span>
    )}
    <h3 className="font-display text-lg font-bold leading-snug text-white">{n.name}</h3>
    <p className="mt-0.5 text-sm text-slate-400">{n.published}</p>
    <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-200">{n.use}</p>
    <a href={n.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir documento: ${n.name}`} className="mt-2 inline-flex items-center gap-1.5 py-1.5 text-sm font-semibold text-emerald-300 underline underline-offset-4 hover:text-emerald-200">
      Abrir documento <ExternalLink className="h-4 w-4" />
    </a>
  </li>
);

export default function Normas() {
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("ecuador");
  const list = "divide-y divide-white/10 rounded-3xl border border-white/10 bg-slate-900/70";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">Normas y fuentes</h2>
        <p className="mt-1 text-base text-slate-300">En qué se basa cada indicación de la app. Revisado el {REVIEWED_ON}.</p>
      </div>

      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-slate-900/70 p-1" role="tablist">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" role="tab" aria-selected={view === v.id} onClick={() => setView(v.id)}
            className={`rounded-xl px-2 py-3 text-sm font-bold transition cursor-pointer ${view === v.id ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-white/5"}`}>
            {v.label}
          </button>
        ))}
      </div>

      {view === "ecuador" && <ul className={list}>{ECUADOR.map((n) => <Item key={n.id} n={n} />)}</ul>}

      {view === "epa" && (
        <>
          <p className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4 text-sm leading-relaxed text-sky-50">
            La EPA es la agencia ambiental de Estados Unidos. Sus reglas no son obligatorias en Ecuador: la app usa sus datos como referencia técnica.
          </p>
          <ul className={list}>{EPA.map((n) => <Item key={n.id} n={n} />)}</ul>
          <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5">
            <h3 className="font-display text-lg font-bold text-white">Qué hacer con los restos de comida</h3>
            <p className="mt-0.5 text-sm text-slate-400">Resumen de la escala de la EPA, de lo mejor a lo peor</p>
            <ol className="mt-3 space-y-1.5">
              {FOOD_SCALE.map((s, i) => (
                <li key={s} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-950" style={{ backgroundColor: ["#34d399", "#6ee7b7", "#bef264", "#fde047", "#fb923c"][i], marginLeft: `${i * 3}%`, marginRight: `${i * 3}%` }}>
                  <span className="font-mono">{i + 1}</span>{s}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      {view === "co2" && (
        <section className="space-y-5 rounded-3xl border border-white/10 bg-slate-900/70 p-5">
          <div className="space-y-2 text-sm leading-relaxed text-slate-200">
            <h3 className="font-display text-lg font-bold text-white">CO₂ evitado</h3>
            <p>Peso del residuo × (emisión en relleno sanitario − emisión al reciclar o compostar).</p>
            <p>Los valores vienen de EPA WARM v16, de diciembre de 2023, convertidos de toneladas cortas a kilogramos.</p>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/20 text-left text-slate-300"><th className="py-2 pr-3 font-semibold">Material</th><th className="py-2 text-right font-semibold">kg de CO₂e por kg</th></tr></thead>
            <tbody>
              {MATERIAL_KEYS.filter((k) => k !== "none").map((k) => (
                <tr key={k} className="border-b border-white/10 align-top text-slate-100">
                  <td className="py-2.5 pr-3">{MATERIALS[k].label}{MATERIALS[k].epaName && <span className="block text-xs text-slate-400">{MATERIALS[k].epaName}</span>}</td>
                  <td className="py-2.5 text-right font-mono font-bold">{MATERIALS[k].epaName ? num(co2Factor(k)) : "Sin factor"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-2 text-sm leading-relaxed text-slate-200">
            <h3 className="font-display text-lg font-bold text-white">Equivalencias</h3>
            <p>1 kg de CO₂e equivale a {num(KM_PER_KG_CO2)} km en un auto promedio a gasolina. Un árbol urbano joven absorbe unos 16 g al día, en promedio durante sus primeros 10 años.</p>
          </div>
          <div className="space-y-2 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm leading-relaxed text-amber-50">
            <h3 className="font-display text-lg font-bold">Límites del cálculo</h3>
            <p>Son promedios de Estados Unidos. En Ecuador cambian la electricidad, las distancias y el tipo de relleno, así que el resultado es una referencia, no una medición.</p>
            <p>El peso lo estima la IA o lo escribes tú. Las hojas y restos de cosecha marcan cero porque, según WARM, compostarlos no evita más CO₂ que enviarlos al relleno. Su beneficio está en el suelo.</p>
            <p>Los tiempos de degradación y los precios son orientativos y no tienen respaldo normativo.</p>
          </div>
        </section>
      )}
    </div>
  );
}
