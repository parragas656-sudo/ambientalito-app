import React, { useState } from "react";
import { motion } from "motion/react";
import { ExternalLink, Minus, Plus } from "lucide-react";

// Relaciones C:N típicas. Fuente: Cornell Waste Management Institute y extensiones universitarias.
const MATERIALS = [
  { id: "cocina", name: "Restos de verduras", cn: 17, green: true },
  { id: "cafe", name: "Residuo de café", cn: 20, green: true },
  { id: "pasto", name: "Pasto o hierba fresca", cn: 20, green: true },
  { id: "vaca", name: "Estiércol de vaca", cn: 20, green: true },
  { id: "gallina", name: "Gallinaza", cn: 10, green: true },
  { id: "hojas", name: "Hojas secas", cn: 60, green: false },
  { id: "maiz", name: "Tallos secos de maíz", cn: 60, green: false },
  { id: "paja", name: "Paja", cn: 80, green: false },
];

const MIN = 25, MAX = 35;

const CHECKS = [
  { title: "Pica todo", text: "Trozos pequeños se descomponen más rápido." },
  { title: "Prueba del puño", text: "Aprieta un puñado: debe salir apenas una gota. Si chorrea, agrega seco; si se desarma, agrega agua." },
  { title: "Voltea", text: "Hazlo cuando baje la temperatura o huela mal. El aire evita los malos olores." },
  { title: "Saca lo que no es orgánico", text: "Botellas al tacho azul, vidrio y latas al blanco, plástico agrícola al acopio." },
  { title: "Está listo cuando", text: "Se ve oscuro, huele a tierra y ya no reconoces los materiales." },
];

const polar = (deg: number, r: number) => [150 + r * Math.cos((deg * Math.PI) / 180), 140 + r * Math.sin((deg * Math.PI) / 180)];
const arc = (from: number, to: number) => { const [a, b] = polar(from, 110), [c, d] = polar(to, 110); return `M${a} ${b}A110 110 0 0 1 ${c} ${d}`; };
/** 10:1 a la izquierda, 70:1 a la derecha */
const angle = (cn: number) => 180 + ((Math.min(70, Math.max(10, cn)) - 10) / 60) * 180;

export default function Mezcla() {
  const [parts, setParts] = useState<Record<string, number>>({ cocina: 2, hojas: 1 });
  const total = MATERIALS.reduce((s, m) => s + (parts[m.id] ?? 0), 0);
  const cn = total ? MATERIALS.reduce((s, m) => s + (parts[m.id] ?? 0) * m.cn, 0) / total : 0;
  const good = cn >= MIN && cn <= MAX;

  // Cuántas partes faltan para llegar a 30:1
  const fix = (() => {
    if (!total) return "Agrega materiales para ver la mezcla.";
    if (good) return "Buena mezcla. Arma la pila y cuida la humedad y el aire.";
    const helper = MATERIALS.find((m) => m.id === (cn < MIN ? "hojas" : "vaca"))!;
    const need = Math.max(1, Math.round((total * (30 - cn)) / (helper.cn - 30)));
    return `${cn < MIN ? "Le falta material seco" : "Le falta material verde"}. Agrega ${need} ${need === 1 ? "parte" : "partes"} de ${helper.name.toLowerCase()}.`;
  })();

  const change = (id: string, d: number) => setParts((p) => ({ ...p, [id]: Math.min(20, Math.max(0, (p[id] ?? 0) + d)) }));
  const round = "flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-default";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">Mezcla para compost</h2>
        <p className="mt-1 max-w-2xl text-base text-slate-300">Combina lo que tienes en la finca hasta que la aguja llegue a la zona verde.</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="order-1 rounded-3xl border border-white/10 bg-slate-900/70 p-5 text-center lg:sticky lg:top-24 lg:order-2" aria-label="Resultado">
          <svg viewBox="0 0 300 168" className="mx-auto w-full max-w-xs" role="img" aria-label={total ? `Relación ${Math.round(cn)} a 1` : "Sin mezcla"}>
            <path d={arc(180, 360)} fill="none" stroke="#1e293b" strokeWidth="30" />
            <path d={arc(180, angle(MIN))} fill="none" stroke="#4ade80" strokeWidth="24" opacity=".35" /><path d={arc(angle(MAX), 360)} fill="none" stroke="#d9a441" strokeWidth="24" opacity=".55" /><path d={arc(angle(MIN), angle(MAX))} fill="none" stroke="#a3e635" strokeWidth="30" />
            <motion.g initial={false} animate={{ rotate: total ? angle(cn) - 270 : -90 }} transition={{ type: "spring", stiffness: 90, damping: 13 }} style={{ originX: 0.5, originY: 1 }}>
              <path d="M144 140 150 46l6 94Z" fill="#fff" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
            </motion.g>
            <circle cx="150" cy="140" r="11" fill="#fff" stroke="#0f172a" strokeWidth="3" />
            <text x="34" y="164" textAnchor="middle" fontSize="14" fontWeight="700" fill="#86efac">Verde</text><text x="268" y="164" textAnchor="middle" fontSize="14" fontWeight="700" fill="#e9c46a">Seca</text>
          </svg>
          <p className="mt-1 font-display text-4xl font-extrabold text-white">{total ? `${Math.round(cn)}:1` : "Sin datos"}</p>
          <p className="text-sm text-slate-400">carbono por cada parte de nitrógeno</p>
          <p role="status" className={`mt-3 text-base font-semibold leading-snug ${good ? "text-lime-300" : "text-amber-200"}`}>{fix}</p>
        </section>

        <div className="order-2 space-y-6 lg:order-1">
          <section aria-label="Materiales">
            {[true, false].map((green) => (
              <div key={String(green)} className="mb-5 last:mb-0">
                <h3 className="font-display text-xl font-bold text-white">{green ? "Verdes y húmedos" : "Secos"}</h3>
                <ul className="mt-2 divide-y divide-white/10 rounded-3xl border border-white/10 bg-slate-900/70">
                  {MATERIALS.filter((m) => m.green === green).map((m) => (
                    <li key={m.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: green ? "#4ade80" : "#d9a441" }} aria-hidden="true" />
                      <span className="flex-1 text-base font-semibold leading-tight text-white">{m.name}<span className="block text-sm font-normal text-slate-400">{m.cn}:1</span></span>
                      <button type="button" className={round} aria-label={`Quitar ${m.name}`} disabled={!parts[m.id]} onClick={() => change(m.id, -1)}><Minus className="h-5 w-5" /></button>
                      <span className="w-6 text-center font-mono text-lg font-bold text-white" aria-live="polite">{parts[m.id] ?? 0}</span>
                      <button type="button" className={round} aria-label={`Agregar ${m.name}`} onClick={() => change(m.id, 1)}><Plus className="h-5 w-5" /></button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="mt-3 text-sm leading-relaxed text-slate-300"><strong className="text-white">¿Cáscaras de cacao?</strong> Pícalas y mézclalas con una fuente de nitrógeno, como gallinaza. No están en la lista porque su valor cambia mucho entre estudios.</p>
          </section>
          <section aria-label="Cuidados de la pila">
            <h3 className="font-display text-xl font-bold text-white">Cuida la pila</h3>
            <dl className="mt-2 space-y-3">{CHECKS.map((c) => <div key={c.title}><dt className="font-semibold text-lime-200">{c.title}</dt><dd className="text-sm leading-relaxed text-slate-300">{c.text}</dd></div>)}</dl>
          </section>
          <p className="text-sm leading-relaxed text-slate-400">
            Estimación por partes iguales, con valores típicos. Para un resultado exacto hay que analizar humedad, carbono y nitrógeno.
            <a href="https://www.css.cornell.edu/cwmi/compost/chemistry.html" target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-1 py-1 text-lime-300 underline underline-offset-4">Cornell, química del compost <ExternalLink className="h-3.5 w-3.5" /></a>
          </p>
        </div>
      </div>
    </div>
  );
}
