import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ExternalLink, RotateCcw } from "lucide-react";
import { ECUADOR } from "../../shared/normas";

const AGRO_URL = ECUADOR.find((n) => n.id === "agro")!.url;

type Scene = "empty" | "fill" | "shake" | "pour" | "pierce" | "caps" | "deliver";

interface WashStep {
  scene: Scene;
  title: string;
  text: string;
  action: string;
  round?: number;
}

const ROUND = (n: number): WashStep[] => [
  { scene: "fill", round: n, title: "Llena un cuarto", text: "Pon agua limpia hasta el 25 % del envase.", action: "Ya lo llené" },
  { scene: "shake", round: n, title: "Tapa y agita 30 segundos", text: "Cierra bien y agita en todas las direcciones.", action: "Ya agité 30 segundos" },
  { scene: "pour", round: n, title: "Vierte en el tanque", text: "Echa el agua en el tanque de aspersión y úsala en el cultivo. Nunca en ríos ni desagües.", action: "Ya la vertí" },
];

const STEPS: WashStep[] = [
  { scene: "empty", title: "Vacía el envase", text: "Hazlo apenas termines de usar el producto. Deja escurrir todo en el tanque de aspersión.", action: "Ya está vacío" },
  ...ROUND(1), ...ROUND(2), ...ROUND(3),
  { scene: "pierce", title: "Perfora el envase", text: "Haz huecos en el fondo y los costados para que nadie lo reutilice.", action: "Ya lo perforé" },
  { scene: "caps", title: "Separa las tapas", text: "Lávalas y ponlas en una funda aparte.", action: "Tapas listas" },
  { scene: "deliver", title: "Entrégalo en un acopio", text: "Llévalo a un centro de acopio primario, a un gestor autorizado o a la campaña del fabricante.", action: "Terminar" },
];

const SHAKE_SECONDS = 30;

function Jug({ scene, round, shaking }: { scene: Scene; round: number; shaking: boolean }) {
  const reduced = useReducedMotion();
  const level = scene === "fill" || scene === "shake" ? 34 : 0;
  const water = ["#86b86b", "#a5d4b8", "#bfe6f5"][Math.max(0, round - 1)] ?? "#bfe6f5";
  const capOn = scene === "shake" || scene === "empty";
  return (
    <svg viewBox="0 0 260 200" className="h-52 w-full" role="img" aria-label={`Envase: ${STEPS.find((s) => s.scene === scene)?.title}`}>
      <defs>
        <clipPath id="jug-body"><path d="M88 62h66l16 22v76a10 10 0 0 1-10 10H82a10 10 0 0 1-10-10V84Z" /></clipPath>
      </defs>
      <ellipse cx="120" cy="178" rx="78" ry="8" fill="#020617" opacity=".45" />

      {/* Tanque de aspersión */}
      <motion.g animate={{ opacity: scene === "pour" || scene === "empty" ? 1 : 0.18 }}>
        <path d="M196 116h48l-4 58h-40Z" fill="#1d4ed8" /><rect x="192" y="110" width="56" height="9" rx="4" fill="#60a5fa" />
        <text x="220" y="150" textAnchor="middle" fontSize="11" fontWeight="700" fill="#dbeafe">Tanque</text>
      </motion.g>

      <motion.g
        animate={
          scene === "pour" ? { rotate: 78, x: -4, y: -44 }
          : shaking && !reduced ? { rotate: [-9, 9, -9], x: [-7, 7, -7], y: [0, -6, 0] }
          : { rotate: 0, x: 0, y: 0 }
        }
        transition={shaking && !reduced && scene === "shake" ? { duration: 0.32, repeat: Infinity } : { type: "spring", stiffness: 120, damping: 15 }}
      >
        <path d="M88 62h66l16 22v76a10 10 0 0 1-10 10H82a10 10 0 0 1-10-10V84Z" fill="#e7efe9" />
        <g clipPath="url(#jug-body)">
          <motion.rect x="66" width="112" height="110" fill={water} initial={false} animate={{ y: 172 - level }} transition={{ duration: 0.8 }} />
          <path d="M146 62h30v110h-30Z" fill="#0f172a" opacity=".08" />
        </g>
        <path d="M88 62h66l16 22v76a10 10 0 0 1-10 10H82a10 10 0 0 1-10-10V84Z" fill="none" stroke="#0f172a" strokeWidth="4" strokeLinejoin="round" />
        <rect x="103" y="45" width="36" height="18" rx="3" fill="#e7efe9" stroke="#0f172a" strokeWidth="4" />
        <rect x="84" y="98" width="72" height="42" rx="5" fill="#f97316" />
        <text x="120" y="124" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">ENVASE</text>
        <motion.rect
          x="99" width="44" height="15" rx="4" fill="#dc2626" stroke="#0f172a" strokeWidth="4" initial={false}
          animate={{ y: capOn ? 35 : 12, opacity: capOn ? 1 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
        />
        {(scene === "pierce" || scene === "caps" || scene === "deliver") &&
          [[84, 88], [158, 100], [90, 154], [120, 158], [150, 152]].map(([cx, cy], i) => (
            <motion.circle key={i} cx={cx} cy={cy} r="5" fill="#0f172a" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.12, type: "spring", stiffness: 420, damping: 14 }} />
          ))}
      </motion.g>

      {scene === "fill" && (
        <motion.rect x="116" width="9" rx="4" fill="#7dd3fc" initial={{ y: 0, height: 0 }} animate={{ height: [0, 70, 70, 0], y: [0, 0, 0, 70] }} transition={{ duration: 1.1 }} />
      )}
      {scene === "pour" && !reduced && [0, 1, 2].map((i) => (
        <motion.circle key={i} cx="212" r="4.5" fill={water} initial={{ cy: 76, opacity: 0 }} animate={{ cy: [76, 112], opacity: [1, 0.4] }} transition={{ duration: 0.6, delay: 0.4 + i * 0.2, repeat: 4 }} />
      ))}
      {scene === "caps" && (
        <motion.g initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }}>
          <path d="M14 132h42l-4 40H18Z" fill="#fde68a" stroke="#0f172a" strokeWidth="3" /><rect x="24" y="140" width="22" height="9" rx="3" fill="#dc2626" /><rect x="27" y="153" width="19" height="9" rx="3" fill="#dc2626" />
        </motion.g>
      )}
      {scene === "deliver" && (
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} style={{ originX: 0.5, originY: 0.5 }}>
          <circle cx="178" cy="62" r="22" fill="#10b981" stroke="#0f172a" strokeWidth="4" /><path d="m168 62 7 8 13-15" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      )}
    </svg>
  );
}

function TripleWash() {
  const [index, setIndex] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  const done = index >= STEPS.length;
  const step = STEPS[Math.min(index, STEPS.length - 1)];

  useEffect(() => {
    if (seconds === null || seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const next = () => { setSeconds(null); setIndex(index + 1); };
  const restart = () => { setSeconds(null); setIndex(0); };
  const shaking = step.scene === "shake" && seconds !== null && seconds > 0;

  return (
    <div className="rounded-3xl border border-orange-400/30 bg-slate-900/70 p-5 md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-white">Triple lavado, paso a paso</h3>
          <p className="mt-1 text-sm text-slate-300">Usa guantes y la protección que indica la etiqueta del producto.</p>
        </div>
        {index > 0 && (
          <button type="button" onClick={restart} aria-label="Empezar de nuevo" className="shrink-0 rounded-lg p-2.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer">
            <RotateCcw className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={index} aria-label="Avance del triple lavado">
        <motion.div className="h-full rounded-full bg-orange-400" initial={false} animate={{ width: `${(index / STEPS.length) * 100}%` }} />
      </div>

      <div className="mt-4 rounded-2xl bg-gradient-to-b from-emerald-900/60 to-slate-950/60">
        <Jug scene={step.scene} round={step.round ?? 0} shaking={shaking} />
      </div>

      {done ? (
        <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
          <p className="font-display text-lg font-bold text-emerald-200">Envase listo para el acopio</p>
          <p className="mt-1 text-sm text-slate-200">Guárdalo bajo techo, lejos de alimentos y del agua, hasta entregarlo.</p>
          <button type="button" onClick={restart} className="mt-3 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer">Lavar otro envase</button>
        </div>
      ) : (
        <div className="mt-4">
          <AnimatePresence mode="wait">
            <motion.div key={index} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="min-h-[92px]">
              {step.round && <p className="text-sm font-bold text-orange-300">Lavado {step.round} de 3</p>}
              <p className="font-display text-lg font-bold text-white">{step.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-300">{step.text}</p>
            </motion.div>
          </AnimatePresence>
          {step.scene === "shake" && seconds !== 0 ? (
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={shaking} onClick={() => setSeconds(SHAKE_SECONDS)} className="flex-1 rounded-xl bg-orange-500 px-4 py-3.5 text-sm font-bold text-slate-950 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-orange-300 cursor-pointer disabled:cursor-default">
                {shaking ? `Sigue agitando: ${seconds} s` : "Iniciar 30 segundos"}
              </button>
              <button type="button" onClick={next} className="rounded-xl border border-white/15 px-4 py-3.5 text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer">Ya agité</button>
            </div>
          ) : (
            <button type="button" onClick={next} className="mt-3 w-full rounded-xl bg-orange-500 px-4 py-3.5 text-sm font-bold text-slate-950 hover:bg-orange-400 cursor-pointer">{step.action}</button>
          )}
        </div>
      )}
      <p className="mt-4 text-xs leading-relaxed text-slate-400">
        Para envases de hasta 20 litros. Los más grandes se lavan a presión. Si no puedes lavarlo, perfóralo igual y entrégalo como residuo peligroso a un gestor autorizado.
      </p>
    </div>
  );
}

const WASTES = [
  { icon: "🧴", name: "Envase de agroquímico lavado y perforado", where: "Centro de acopio primario", color: "#f97316", how: "Con triple lavado y perforado. Entrega las tapas aparte." },
  { icon: "☠️", name: "Envase sin lavar o con producto", where: "Gestor autorizado, como peligroso", color: "#dc2626", how: "No lo abras ni lo mezcles con otros residuos. Guárdalo en un lugar ventilado y con llave." },
  { icon: "🍌", name: "Fundas, corbatines y protectores", where: "Centro de acopio primario", color: "#f97316", how: "Recógelos del cultivo, sacude los restos y júntalos secos. No los dejes en el suelo ni en canales." },
  { icon: "🏕️", name: "Plástico de invernadero", where: "Centro de acopio o gestor autorizado", color: "#f97316", how: "Retíralo completo, quita tierra y alambres, y enróllalo." },
  { icon: "🍫", name: "Cáscaras de cacao, tallos y hojas sanas", where: "Compost o cobertura del suelo", color: "#16a34a", how: "Pícalos para que se descompongan más rápido. Las cáscaras de cacao y los restos con plagas pueden propagar enfermedades: compóstalas antes de usarlas y, si hubo plagas, consulta a un técnico." },
  { icon: "🍋", name: "Fruta que no se vende", where: "Primero consumo o donación; luego animales; luego compost", color: "#16a34a", how: "Es el orden que recomienda la EPA para los alimentos. Evita la que tenga residuos de agroquímicos." },
];

const FORBIDDEN = ["Quemarlos", "Enterrarlos", "Botarlos en el relleno, botadero o tacho común", "Dejarlos cerca de ríos, pozos o canales", "Llevarlos junto con alimentos", "Reutilizarlos para agua, comida o medicinas"];

export default function AgroGuide({ wasteFirst = false }: { wasteFirst?: boolean }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">{wasteFirst ? "Residuos de la finca" : "Residuos agrícolas"}</h2>
        <p className="mt-1 max-w-2xl text-base text-slate-300">Qué hacer con lo que queda después de fumigar, enfundar y cosechar.</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className={wasteFirst ? "order-2" : undefined}><TripleWash /></div>
        <div className="space-y-6">
          <section aria-labelledby="agro-where">
            <h3 id="agro-where" className="font-display text-xl font-bold text-white">¿A dónde va cada uno?</h3>
            <ul className="mt-3 divide-y divide-white/10 rounded-3xl border border-white/10 bg-slate-900/70">
              {(wasteFirst ? [...WASTES.slice(4), ...WASTES.slice(0, 4)] : WASTES).map((w) => (
                <li key={w.name} className="flex gap-3.5 p-4">
                  <span className="text-2xl leading-none" aria-hidden="true">{w.icon}</span>
                  <div>
                    <p className="font-semibold text-white">{w.name}</p>
                    <p className="mt-0.5 flex items-start gap-2 text-sm font-semibold text-slate-100">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: w.color }} aria-hidden="true" />{w.where}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">{w.how}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-3xl border border-red-400/30 bg-red-950/40 p-5" aria-labelledby="agro-no">
            <h3 id="agro-no" className="font-display text-lg font-bold text-white">Con envases y plásticos agrícolas está prohibido</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-red-50">
              {FORBIDDEN.map((f) => <li key={f} className="flex gap-2"><span aria-hidden="true">✕</span>{f}</li>)}
            </ul>
          </section>
          <a href={AGRO_URL} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-sm text-emerald-300 underline underline-offset-4 hover:text-emerald-200">
            <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" />
            Acuerdo MAATE-MAATE-2024-0084-A, vigente desde el 20 de febrero de 2025
          </a>
          <p className="flex items-start gap-2 text-sm text-slate-400">
            <Check className="mt-0.5 h-4 w-4 shrink-0" />
            Pregunta el punto de acopio más cercano en el almacén donde compras los insumos o en tu municipio.
          </p>
        </div>
      </div>
    </div>
  );
}
