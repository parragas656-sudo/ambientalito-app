import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, useVelocity } from "motion/react";
import { CloudRain } from "lucide-react";
import { Art, ArtIn, ArtKind } from "./Art";
import { BigButton, Panel, Stars } from "./GameUi";
import { play, saveBest } from "./sfx";

type Pad = "acopio" | "peligroso" | "compost" | "reciclable";

const PADS: { id: Pad; label: string; color: string; dark: string; art: ArtKind }[] = [
  { id: "acopio", label: "Acopio agrícola", color: "#fb923c", dark: "#9a3412", art: "acopio" },
  { id: "peligroso", label: "Peligrosos", color: "#f87171", dark: "#991b1b", art: "jugDirty" },
  { id: "compost", label: "Compost", color: "#4ade80", dark: "#166534", art: "pile" },
  { id: "reciclable", label: "Reciclables", color: "#60a5fa", dark: "#1e40af", art: "binBlue" },
];

const WASTES: { art: ArtKind; name: string; pad: Pad; why: string }[] = [
  { art: "jugClean", name: "Envase lavado y perforado", pad: "acopio", why: "Con triple lavado y huecos, va al acopio agrícola." },
  { art: "jugDirty", name: "Envase con restos de producto", pad: "peligroso", why: "Sin lavar es peligroso: lo retira un gestor autorizado." },
  { art: "funda", name: "Funda de banano", pad: "acopio", why: "Es plástico agrícola: va al acopio, nunca al fuego." },
  { art: "corbatin", name: "Corbatín plástico", pad: "acopio", why: "Es plástico agrícola y se junta para el acopio." },
  { art: "leaves", name: "Hojas secas", pad: "compost", why: "Son materia orgánica: vuelven al suelo como compost." },
  { art: "stalk", name: "Tallo de la cosecha", pad: "compost", why: "Picado, se convierte en abono." },
  { art: "pet", name: "Botella de agua", pad: "reciclable", why: "Limpia, va al tacho azul." },
  { art: "can", name: "Lata del almuerzo", pad: "reciclable", why: "Limpia, va al tacho blanco." },
  { art: "box", name: "Caja de cartón limpia", pad: "reciclable", why: "Seca y doblada, va al tacho gris." },
  { art: "battery", name: "Pila de la radio", pad: "peligroso", why: "Las pilas son residuos peligrosos." },
];

const LEVELS = [{ items: 7, seconds: 60 }, { items: 9, seconds: 65 }, { items: 11, seconds: 70 }];
const W = 360, H = 478;
const ROWS = [86, 176, 266], COLS = [45, 115, 185, 255, 325];
const SLOTS = ROWS.flatMap((y) => COLS.map((x) => ({ x: x - 5, y: y + 46 })));
const HOME = { x: 180, y: 344 };
const padX = (i: number) => 8 + i * 87;

interface Item { id: number; w: (typeof WASTES)[number]; x: number; y: number; state: "field" | "carried" | "done" | "lost" }

const shuffle = <T,>(a: T[]) => a.map((v) => [Math.random(), v] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

const Plant = React.memo(({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <ellipse cx="5" cy="9" rx="30" ry="28" fill="#020617" opacity=".22" />
    <g className="g-sway" style={{ transformOrigin: "0 0", animationDelay: `${(x + y) % 7 * -0.6}s` }}>
      {[0, 51, 103, 154, 206, 257, 309].map((a, i) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M0 0q11-9 33-2-11 13-33 2Z" fill={i % 2 ? "#22a04a" : "#35bf5c"} stroke="#14532d" strokeWidth="1.6" strokeLinejoin="round" /><path d="M3 0 28-1" stroke="#bbf7d0" strokeWidth="1.3" opacity=".7" />
        </g>
      ))}
      <circle r="5" fill="#fde047" stroke="#14532d" strokeWidth="1.6" />
    </g>
  </g>
));

const Drone = ({ spin }: { spin: boolean }) => (
  <g>
    <path d="M-19-15 19 15M19-15-19 15" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" /><path d="M-19-15 19 15M19-15-19 15" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
    {[[-20, -16], [20, -16], [-20, 16], [20, 16]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y})`}>
        <circle r="12.5" fill="#e0f2fe" opacity=".38" stroke="#0f172a" strokeWidth="1.6" />
        <g style={{ animation: spin ? `g-spin ${i % 2 ? 0.22 : 0.26}s linear infinite` : undefined }}><path d="M-11 0h22" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" /></g>
        <circle r="2.6" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
      </g>
    ))}
    <rect x="-11" y="-13" width="22" height="26" rx="8" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.8" /><rect x="-6" y="-8" width="12" height="8" rx="3" fill="#0f172a" /><circle cy="-4" r="2.3" fill="#7dd3fc" /><path d="M-4 6h8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
  </g>
);

export default function DroneGame() {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [level, setLevel] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [time, setTime] = useState(LEVELS[0].seconds);
  const [errors, setErrors] = useState<{ name: string; why: string }[]>([]);
  const [note, setNote] = useState<{ text: string; tone: "info" | "good" | "bad" }>({ text: "", tone: "info" });
  const [hit, setHit] = useState<{ pad: Pad; ok: boolean; id: number } | null>(null);

  const x = useMotionValue(HOME.x), y = useMotionValue(HOME.y);
  const lean = useTransform(useVelocity(x), [-600, 0, 600], [-16, 0, 16], { clamp: true });
  const shadowX = useTransform(x, (v) => v + 10), shadowY = useTransform(y, (v) => v + 26);
  const flight = useRef(0);

  const carried = items.find((i) => i.state === "carried");
  const left = items.filter((i) => i.state === "field" || i.state === "carried").length;
  const total = items.length;

  const start = (lv: number) => {
    const cfg = LEVELS[lv];
    const slots = shuffle(SLOTS).slice(0, cfg.items);
    // Siempre hay un envase lavado, uno sucio y algún reciclable
    const base = [WASTES[0], WASTES[1], WASTES[6 + Math.floor(Math.random() * 3)]];
    const pool = [...base, ...shuffle([...WASTES, ...WASTES].filter((w) => !base.includes(w)))].slice(0, cfg.items);
    setItems(shuffle(pool).map((w, i) => ({ id: i, w, ...slots[i], state: "field" })));
    setLevel(lv); setTime(cfg.seconds); setErrors([]); setHit(null);
    flight.current++;
    x.jump(HOME.x); y.jump(HOME.y);
    setNote({ text: "Toca un residuo para recogerlo.", tone: "info" });
    setPhase("play");
    play("pick");
  };

  // El reloj se detiene si la persona cambia de app
  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => { if (!document.hidden) setTime((s) => Math.max(0, s - 1)); }, 1000);
    return () => clearInterval(t);
  }, [phase, level]);

  useEffect(() => {
    if (phase !== "play" || total === 0) return;
    if (left === 0) { const t = setTimeout(() => finish(), 900); return () => clearTimeout(t); }
    if (time === 0) {
      flight.current++;
      setItems((all) => all.map((i) => (i.state === "field" || i.state === "carried" ? { ...i, state: "lost" } : i)));
      setNote({ text: "Llegó la lluvia y arrastró lo que quedaba al río.", tone: "bad" });
    }
  }, [time, left, phase, total]);

  const lost = items.filter((i) => i.state === "lost").length;
  const stars = lost === 0 && errors.length === 0 ? 3 : lost <= 1 && errors.length <= 2 ? 2 : lost < total / 2 ? 1 : 0;
  const finish = () => { setPhase("end"); };
  useEffect(() => {
    if (phase !== "end") return;
    saveBest("dron", stars);
    play(stars ? "win" : "bad");
  }, [phase]);

  const flyTo = (tx: number, ty: number, arrive: () => void) => {
    const id = ++flight.current;
    const d = Math.hypot(tx - x.get(), ty - y.get());
    const opts = { duration: Math.max(0.18, d / 430), ease: [0.35, 0, 0.25, 1] as [number, number, number, number] };
    animate(x, tx, opts);
    animate(y, ty, opts).then(() => { if (flight.current === id) arrive(); });
  };

  const tapItem = (item: Item) => {
    if (phase !== "play" || time === 0 || item.state !== "field") return;
    if (carried) { setNote({ text: `Primero suelta: ${carried.w.name.toLowerCase()}.`, tone: "info" }); play("tap"); return; }
    play("tap");
    flyTo(item.x, item.y - 16, () => {
      play("pick");
      setItems((all) => all.map((i) => (i.id === item.id ? { ...i, state: "carried" } : i)));
      setNote({ text: `${item.w.name}. ¿A qué punto va?`, tone: "info" });
    });
  };

  const tapPad = (pad: Pad, i: number) => {
    if (phase !== "play" || time === 0) return;
    if (!carried) { setNote({ text: "Primero recoge un residuo del cultivo.", tone: "info" }); play("tap"); return; }
    const cargo = carried;
    play("tap");
    flyTo(padX(i) + 41, 372, () => {
      const ok = cargo.w.pad === pad;
      setHit({ pad, ok, id: Date.now() });
      play(ok ? "good" : "bad");
      setItems((all) => all.map((it) => (it.id === cargo.id ? { ...it, state: ok ? "done" : "field" } : it)));
      setNote({ text: ok ? `¡Bien! ${cargo.w.why}` : `Ahí no. ${cargo.w.why}`, tone: ok ? "good" : "bad" });
      if (!ok) setErrors((e) => (e.some((z) => z.name === cargo.w.name) ? e : [...e, { name: cargo.w.name, why: cargo.w.why }]));
    });
  };

  const rain = phase !== "intro" && time <= 12;
  const key = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } };

  return (
    <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-slate-900">
      <div className="flex items-center gap-3 px-4 pt-3">
        <span className="text-sm font-bold text-white">Lote {level + 1}</span>
        <div className="flex flex-1 items-center gap-2" role="timer" aria-label={`Faltan ${time} segundos para la lluvia`}>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full transition-[width] duration-1000 ease-linear" style={{ width: `${(time / LEVELS[level].seconds) * 100}%`, backgroundColor: time <= 12 ? "#f87171" : "#38bdf8" }} /></div>
          <CloudRain className={`h-5 w-5 ${time <= 12 ? "text-red-300" : "text-sky-300"}`} />
        </div>
        <span className="font-mono text-sm font-bold text-white">{total - left - lost}/{total || LEVELS[level].items}</span>
      </div>
      <p role="status" className={`flex min-h-[52px] items-center px-4 text-sm font-semibold leading-snug ${note.tone === "good" ? "text-emerald-300" : note.tone === "bad" ? "text-red-300" : "text-slate-200"}`}>{note.text}</p>

      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full touch-manipulation select-none" role="group" aria-label="Cultivo de banano visto desde arriba">
        <rect width={W} height={H} fill="#6b4423" />
        {[...Array(17)].map((_, i) => <path key={i} d={`M0 ${54 + i * 18}q90-5 180 0t180 0`} stroke="#5a3719" strokeWidth="5" fill="none" opacity=".55" />)}
        {/* Río */}
        <path d="M0 0h360v34q-30 10-60 0t-60 0-60 0-60 0-60 0-60 0Z" fill="#0ea5e9" /><path d="M0 34q30 10 60 0t60 0 60 0 60 0 60 0 60 0v8q-30 10-60 0t-60 0-60 0-60 0-60 0-60 0Z" fill="#65a30d" />
        <g className="g-wave" opacity=".6"><path d="M-10 14q12-6 25 0t25 0M90 22q12-6 25 0t25 0M190 12q12-6 25 0t25 0M290 22q12-6 25 0t25 0M390 14q12-6 25 0t25 0M490 22q12-6 25 0t25 0" stroke="#e0f2fe" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
        {ROWS.map((py, r) => COLS.map((px, c) => <Plant key={`${r}-${c}`} x={px - 5} y={py} r={(r * 47 + c * 31) % 60} />))}

        {/* Puntos de entrega */}
        <rect y="366" width={W} height={H - 366} fill="#1e293b" />
        {PADS.map((p, i) => (
          <motion.g
            key={p.id} role="button" tabIndex={0} aria-label={`Entregar en ${p.label}`} className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-white"
            onClick={() => tapPad(p.id, i)} onKeyDown={key(() => tapPad(p.id, i))}
            animate={hit?.pad === p.id ? (hit.ok ? { y: [0, 6, 0] } : { x: [0, -6, 6, -4, 0] }) : { x: 0, y: 0 }} transition={{ duration: 0.35 }}
          >
            <rect x={padX(i)} y="376" width="82" height="94" rx="14" fill={p.dark} stroke={carried ? p.color : "#334155"} strokeWidth="3" />
            <circle cx={padX(i) + 41} cy="410" r="27" fill={p.color} opacity=".28" />
            <g transform={`translate(${padX(i) + 41} 410)`}><ArtIn kind={p.art} size={44} /></g>
            <text x={padX(i) + 41} y={p.id === "acopio" ? 449 : 456} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#fff">{p.id === "acopio" ? "Acopio" : p.label}</text>
            {p.id === "acopio" && <text x={padX(i) + 41} y="463" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fed7aa">agrícola</text>}
          </motion.g>
        ))}

        {/* Residuos en el cultivo */}
        {items.map((it) => (it.state === "field" || it.state === "lost") && (
          <motion.g
            key={it.id} role="button" tabIndex={it.state === "field" ? 0 : -1} aria-label={`Recoger ${it.w.name}`} className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
            initial={{ x: it.x, y: it.y, scale: 0 }}
            animate={it.state === "lost" ? { x: it.x + 30, y: 18, scale: 0.7, opacity: [1, 1, 0.5] } : { x: it.x, y: it.y, scale: 1 }}
            transition={it.state === "lost" ? { duration: 1.5, ease: "easeIn" } : { type: "spring", stiffness: 300, damping: 18, delay: phase === "play" && time === LEVELS[level].seconds ? it.id * 0.06 : 0 }}
            onAnimationComplete={() => { if (it.state === "lost" && it.id === items.filter((i) => i.state === "lost").at(-1)?.id) finish(); }}
            onClick={() => tapItem(it)} onKeyDown={key(() => tapItem(it))}
          >
            <circle r="24" fill="#fef9c3" opacity=".92" stroke="#0f172a" strokeWidth="2.4" /><ArtIn kind={it.w.art} size={36} />
          </motion.g>
        ))}

        {/* Dron */}
        <motion.g style={{ x: shadowX, y: shadowY }} className="pointer-events-none"><ellipse rx="26" ry="16" fill="#020617" opacity=".3" /></motion.g>
        <motion.g style={{ x, y, rotate: lean }} className="pointer-events-none">
          <AnimatePresence>
            {carried && (
              <motion.g key={carried.id} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.2, opacity: 0 }}>
                <path d="M0 8v20" stroke="#0f172a" strokeWidth="2.4" /><g transform="translate(0 36)"><circle r="19" fill="#fef9c3" stroke="#0f172a" strokeWidth="2.2" /><ArtIn kind={carried.w.art} size={29} /></g>
              </motion.g>
            )}
          </AnimatePresence>
          <Drone spin={!reduced && phase === "play"} />
        </motion.g>

        {/* Lluvia */}
        {rain && (
          <g className="pointer-events-none">
            <rect width={W} height="366" fill="#0f172a" opacity={0.12 + (12 - time) * 0.025} />
            {!reduced && [...Array(26)].map((_, i) => <line key={i} x1={(i * 53) % 360} x2={(i * 53) % 360 - 6} y1="-20" y2="0" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round"><animateTransform attributeName="transform" type="translate" from="0 -20" to="-90 400" dur={`${0.7 + (i % 5) * 0.12}s`} begin={`${-(i % 9) * 0.13}s`} repeatCount="indefinite" /></line>)}
          </g>
        )}
      </svg>

      <AnimatePresence>
        {phase === "intro" && (
          <Panel key="intro">
            <svg viewBox="-40 -34 80 68" className="mx-auto h-28 w-full"><g className="g-float"><Drone spin={!reduced} /></g></svg>
            <h3 className="mt-1 font-display text-2xl font-extrabold">Dron recolector</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">Viene la lluvia. Recoge los residuos del cultivo antes de que lleguen al río y entrega cada uno donde corresponde.</p>
            <p className="mt-2 text-sm font-semibold text-amber-200">Toca un residuo y luego el punto de entrega.</p>
            <BigButton className="mt-4 w-full" onClick={() => start(0)}>Despegar</BigButton>
          </Panel>
        )}
        {phase === "end" && (
          <Panel key="end" celebrate={stars >= 2}>
            <Stars value={stars} />
            <h3 className="mt-3 font-display text-2xl font-extrabold">{lost === 0 ? "¡Lote limpio!" : `${lost} ${lost === 1 ? "residuo llegó" : "residuos llegaron"} al río`}</h3>
            {errors.length > 0 ? (
              <ul className="mt-3 space-y-2 text-left text-sm">
                {errors.slice(0, 4).map((e) => <li key={e.name} className="rounded-xl bg-white/5 p-3"><strong className="block text-white">{e.name}</strong><span className="text-slate-300">{e.why}</span></li>)}
              </ul>
            ) : <p className="mt-2 text-sm text-slate-200">Entregaste todo sin equivocarte de punto.</p>}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => start(level)} className="flex-1 rounded-2xl border border-white/20 px-4 py-3.5 text-base font-bold hover:bg-white/10 cursor-pointer">Repetir</button>
              {stars > 0 && <BigButton className="flex-1" onClick={() => start((level + 1) % LEVELS.length)}>{level + 1 < LEVELS.length ? "Siguiente lote" : "Volver al lote 1"}</BigButton>}
            </div>
          </Panel>
        )}
      </AnimatePresence>
    </div>
  );
}
