import React, { useState } from "react";
import { motion } from "motion/react";
import { Droplets, ExternalLink, Minus, Plus } from "lucide-react";
import { MATERIALS, analyze, missing, recipe, type Kilos, type Level } from "../../lib/compost";

const CHECKS = [
  { title: "Pica todo", text: "Trozos pequeños se descomponen más rápido." },
  { title: "Prueba del puño", text: "Aprieta un puñado: debe salir apenas una gota. Si chorrea, agrega seco; si se desarma, agrega agua." },
  { title: "Voltea", text: "Hazlo cuando baje la temperatura o huela mal. El aire evita los malos olores." },
  { title: "Saca lo que no es orgánico", text: "Botellas al tacho azul, vidrio y latas al blanco, plástico agrícola al acopio." },
  { title: "Está listo cuando", text: "Se ve oscuro, huele a tierra y ya no reconoces los materiales." },
];

const LEVELS: { id: Level; color: string }[] = [
  { id: "Deficiente", color: "#fb923c" },
  { id: "Equilibrado", color: "#facc15" },
  { id: "Excelente", color: "#a3e635" },
];
const polar = (deg: number) => [150 + 110 * Math.cos((deg * Math.PI) / 180), 136 + 110 * Math.sin((deg * Math.PI) / 180)];
/** De seco (90:1, izquierda) a verde (10:1, derecha). En escala logarítmica, 30:1 queda justo al centro */
const angle = (cn: number) => 180 + (Math.log(90 / Math.min(90, Math.max(10, cn))) / Math.log(9)) * 180;
const arc = (from: number, to: number) => { const [a, b] = polar(angle(from)), [c, d] = polar(angle(to)); return `M${a} ${b}A110 110 0 0 1 ${c} ${d}`; };
const fmt = (n: number) => n.toLocaleString("es-EC", { maximumFractionDigits: n < 10 ? 1 : 0 });

function KiloInput({ value, label, onChange, className }: { value: number; label: string; onChange: (kg: number) => void; className: string }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input
      inputMode="decimal" aria-label={label} placeholder="0"
      value={text ?? (value ? String(value).replace(".", ",") : "")}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => setText(null)}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^\d.,]/g, "").slice(0, 7);
        setText(raw);
        onChange(Math.min(10000, parseFloat(raw.replace(",", ".")) || 0));
      }}
      className={`rounded-xl border border-white/15 bg-slate-950/70 text-center font-bold tabular-nums text-white placeholder:text-slate-500 ${className}`}
    />
  );
}

export default function CompostCalc() {
  const [goal, setGoal] = useState(100);
  const [kilos, setKilos] = useState<Kilos>(() => recipe(100, ["cocina", "cafe", "hojas"]));
  const a = analyze(kilos);
  const need = missing(kilos);
  const color = LEVELS.find((l) => l.id === a.level)!.color;
  const set = (id: string, kg: number) => setKilos((k) => ({ ...k, [id]: Math.max(0, Math.min(10000, kg)) }));
  const round = "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-default max-[379px]:hidden";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold text-white">Calculadora de compost</h2>
        <p className="mt-1 max-w-2xl text-base text-slate-300">Averigua cuántos kilos de cada material necesitas para un buen compost.</p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3 rounded-3xl border border-lime-300/25 bg-lime-950/30 p-5"
        onSubmit={(e) => { e.preventDefault(); if (goal > 0) setKilos(recipe(goal, MATERIALS.filter((m) => kilos[m.id] > 0).map((m) => m.id))); }}
      >
        <div className="text-sm font-semibold text-slate-200">
          <span className="mb-1.5 block">¿Cuántos kilos vas a preparar?</span>
          <span className="flex items-center gap-2 text-base"><KiloInput value={goal} label="Kilos que vas a preparar" onChange={setGoal} className="h-12 w-28 text-xl" /> kg</span>
        </div>
        <button type="submit" disabled={!goal} className="h-12 rounded-xl bg-lime-400 px-5 text-base font-bold text-slate-950 hover:bg-lime-300 disabled:opacity-40 cursor-pointer max-sm:w-full">Calcular kilos</button>
        <p className="w-full text-sm leading-relaxed text-slate-300">Se reparte entre los materiales que tengan kilos en la lista. También puedes escribir lo que ya tienes y mirar el resultado.</p>
      </form>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 text-center lg:sticky lg:top-24 lg:order-2" aria-label="Resultado">
          <svg viewBox="0 0 300 166" className="mx-auto w-full max-w-xs" role="img" aria-label={a.total ? `${a.level}. Carbono y nitrógeno ${Math.round(a.cn)} a 1` : "Sin materiales"}>
            <path d={arc(90, 10)} fill="none" className="text-slate-400" stroke="currentColor" strokeOpacity=".3" strokeWidth="30" />
            <path d={arc(90, 40)} fill="none" stroke="#b7813a" strokeWidth="24" />
            <path d={arc(20, 10)} fill="none" stroke="#2f855a" strokeWidth="24" />
            <path d={arc(40, 20)} fill="none" stroke="#facc15" strokeWidth="24" />
            <path d={arc(35, 25)} fill="none" stroke="#a3e635" strokeWidth="32" />
            <motion.g initial={false} animate={{ rotate: a.total ? angle(a.cn) - 270 : -90 }} transition={{ type: "spring", stiffness: 90, damping: 13 }} style={{ originX: 0.5, originY: 1 }}>
              <path d="M144 136 150 42l6 94Z" className="text-white" fill="currentColor" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
            </motion.g>
            <circle cx="150" cy="136" r="11" className="text-white" fill="currentColor" stroke="#0f172a" strokeWidth="3" />
            <text x="40" y="161" textAnchor="middle" fontSize="16" fontWeight="700" className="texto-acento" style={{ "--acento": "#e9c46a" } as React.CSSProperties}>Seco</text><text x="260" y="161" textAnchor="middle" fontSize="16" fontWeight="700" className="texto-acento" style={{ "--acento": "#86efac" } as React.CSSProperties}>Verde</text>
          </svg>
          <div role="status">
            <p className="texto-acento mt-1 text-3xl font-extrabold" style={{ "--acento": a.total ? color : "#94a3b8" } as React.CSSProperties}>{a.total ? a.level : "Agrega materiales"}</p>
            {a.total > 0 && (
              <p className="mt-1 text-base leading-snug text-slate-200">
                {need ? <>Está {a.level === "Deficiente" ? "muy" : "un poco"} {a.dryness}. Agrega <strong className="text-white">{fmt(need.kg)} kg</strong> de {need.material.name.toLowerCase()}.</> : "La proporción de seco y verde es la correcta."}
              </p>
            )}
          </div>
          {need && a.total > 0 && (
            <button type="button" onClick={() => set(need.material.id, (kilos[need.material.id] || 0) + need.kg)} className="mt-3 min-h-11 rounded-xl border border-lime-300/50 bg-lime-400/10 px-4 text-base font-bold text-lime-200 hover:bg-lime-400/20 cursor-pointer">
              Agregar {fmt(need.kg)} kg
            </button>
          )}
          <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm" aria-hidden="true">
            {LEVELS.map((l) => <li key={l.id} className={`flex items-center gap-1.5 ${a.total && l.id === a.level ? "font-bold text-white" : "text-slate-400"}`}><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />{l.id}</li>)}
          </ul>

          {a.total > 0 && (
            <dl className="mt-5 divide-y divide-white/10 border-t border-white/10 text-left">
              <div className="flex items-baseline justify-between gap-4 py-3"><dt className="text-base text-slate-300">Total de materiales</dt><dd className="whitespace-nowrap text-xl font-bold tabular-nums text-white">{fmt(a.total)} kg</dd></div>
              <div className="flex items-baseline justify-between gap-4 py-3"><dt className="text-base text-slate-300">Compost al final</dt><dd className="whitespace-nowrap text-xl font-bold tabular-nums text-white">{fmt(a.total * 0.2)} a {fmt(a.total * 0.6)} kg</dd></div>
              <div className="flex items-baseline justify-between gap-4 py-3"><dt className="text-base text-slate-300">Carbono y nitrógeno</dt><dd className="whitespace-nowrap text-xl font-bold tabular-nums text-white">{Math.round(a.cn)}:1</dd></div>
              <div className="py-3">
                <div className="flex items-baseline justify-between gap-4"><dt className="text-base text-slate-300">Humedad estimada</dt><dd className="whitespace-nowrap text-xl font-bold tabular-nums text-white">{Math.round(a.moisture)} %</dd></div>
                <p className="mt-1 flex items-start gap-2 text-sm leading-relaxed text-sky-200">
                  <Droplets className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {a.addWater > 0 ? `Le falta agua: riega unos ${fmt(a.addWater)} litros, poco a poco.` : a.excessWater > 0 ? `Le sobran unos ${fmt(a.excessWater)} litros de agua: orea los verdes antes de mezclar y voltea más seguido.` : "La humedad está bien."}
                </p>
              </div>
            </dl>
          )}
        </section>

        <div className="space-y-6 lg:order-1">
          <section aria-label="Materiales">
            {[true, false].map((green) => (
              <div key={String(green)} className="mb-5 last:mb-0">
                <h3 className="text-xl font-bold text-white">{green ? "Verdes y húmedos" : "Secos"}</h3>
                <ul className="mt-2 divide-y divide-white/10 rounded-3xl border border-white/10 bg-slate-900/70">
                  {MATERIALS.filter((m) => m.green === green).map((m) => (
                    <li key={m.id} className="flex items-center gap-2 px-4 py-2.5">
                      <span className="mr-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: green ? "#4ade80" : "#d9a441" }} aria-hidden="true" />
                      <span className="flex-1 text-base font-semibold leading-tight text-white">{m.name}</span>
                      <button type="button" className={round} aria-label={`Quitar 1 kg de ${m.name}`} disabled={!kilos[m.id]} onClick={() => set(m.id, (kilos[m.id] || 0) - 1)}><Minus className="h-5 w-5" /></button>
                      <KiloInput value={kilos[m.id] || 0} label={`Kilos de ${m.name}`} onChange={(kg) => set(m.id, kg)} className="h-11 w-16 text-lg" />
                      <span className="text-sm text-slate-300" aria-hidden="true">kg</span>
                      <button type="button" className={round} aria-label={`Agregar 1 kg de ${m.name}`} onClick={() => set(m.id, (kilos[m.id] || 0) + 1)}><Plus className="h-5 w-5" /></button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <button type="button" onClick={() => setKilos({})} className="min-h-11 text-base font-semibold text-slate-300 underline underline-offset-4 hover:text-white cursor-pointer">Vaciar la lista</button>
            <p className="mt-2 text-sm leading-relaxed text-slate-300"><strong className="text-white">¿Cáscaras de cacao?</strong> Pícalas y mézclalas con una fuente de nitrógeno, como gallinaza. No están en la lista porque su valor cambia mucho entre estudios.</p>
          </section>
          <section aria-label="Cuidados de la pila">
            <h3 className="text-xl font-bold text-white">Cuida la pila</h3>
            <dl className="mt-2 space-y-3">{CHECKS.map((c) => <div key={c.title}><dt className="font-semibold text-lime-200">{c.title}</dt><dd className="text-sm leading-relaxed text-slate-300">{c.text}</dd></div>)}</dl>
          </section>
          <div className="text-sm leading-relaxed text-slate-400">
            <p>Pesa los materiales frescos, como los encuentras. El cálculo usa promedios publicados de nitrógeno, carbono y humedad; un análisis de laboratorio da el valor exacto. Excelente es de 25:1 a 35:1 y equilibrado de 20:1 a 40:1. Durante el proceso la pila pierde entre 40 y 80 % de su peso, casi todo agua.</p>
            <p className="mt-2 flex flex-wrap gap-x-4">
              {[["Fórmula: Cornell", "https://www.css.cornell.edu/cwmi/compost/calc/cn_ratio.html"], ["Rangos: NC State", "https://content.ces.ncsu.edu/large-scale-organic-materials-composting"], ["Materiales: On-Farm Composting Handbook", "https://ecommons.cornell.edu/entities/publication/711c8820-42d5-4e26-97e8-6eb4e8677938"]].map(([t, u]) => (
                <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-1 text-lime-300 underline underline-offset-4">{t} <ExternalLink className="h-3.5 w-3.5 shrink-0" /></a>
              ))}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
