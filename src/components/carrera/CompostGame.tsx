import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Art, ArtIn, ArtKind } from "./Art";
import { BigButton, Panel, Stars } from "./GameUi";
import { play, saveBest } from "./sfx";

// Simulación educativa: las proporciones son reales, pero el tiempo va mucho más rápido.
const DT = 0.2; // segundos por paso
const DAYS_PER_SECOND = 1.6;
const GREEN = { c: 40, n: 2.4 }, BROWN = { c: 48, n: 0.8 };

interface Pile { green: number; brown: number; water: number; air: number; temp: number; progress: number; time: number }

const FRESH: Pile = { green: 3.6, brown: 1.6, water: 60, air: 70, temp: 26, progress: 0, time: 0 };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ratioOf = (p: Pile) => (p.green * GREEN.c + p.brown * BROWN.c) / Math.max(0.1, p.green * GREEN.n + p.brown * BROWN.n);
/** 1 dentro del rango ideal y baja hasta 0 en los extremos */
const fit = (v: number, lo: number, a: number, b: number, hi: number) => (v < a ? clamp((v - lo) / (a - lo), 0, 1) : v > b ? clamp((hi - v) / (hi - b), 0, 1) : 1);

const quality = (p: Pile) => fit(ratioOf(p), 14, 25, 35, 58) * fit(p.water, 25, 45, 62, 82) * fit(p.air, 5, 45, 100, 101);

function step(p: Pile, plastics: number): Pile {
  const q = quality(p);
  return {
    green: Math.max(0.6, p.green - (0.02 + q * 0.055) * DT),
    brown: Math.max(0.6, p.brown - (0.006 + q * 0.016) * DT),
    water: clamp(p.water - 0.95 * DT, 0, 100),
    air: clamp(p.air - (2.6 + q * 2.2) * DT, 0, 100),
    temp: p.temp + ((27 + 38 * q) - p.temp) * 0.22 * DT * 2,
    progress: clamp(p.progress + (0.12 + q * 1.95) * (plastics ? 0.45 : 1) * DT, 0, 100),
    time: p.time + DT,
  };
}

function advice(p: Pile, plastics: number): { text: string; bad: boolean } {
  const r = ratioOf(p);
  if (plastics) return { text: "¡Hay plástico en la pila! Tócalo para sacarlo.", bad: true };
  if (p.air < 38) return { text: "Huele mal: falta aire. Voltea la pila.", bad: true };
  if (p.water > 68) return { text: "Está muy mojada. Agrega material seco.", bad: true };
  if (p.water < 42) return { text: "Está seca. Agrega un poco de agua.", bad: true };
  if (r < 23) return { text: "Demasiado material verde. Agrega hojas secas.", bad: true };
  if (r > 38) return { text: "Demasiado material seco. Agrega restos verdes.", bad: true };
  return { text: "¡Va muy bien! Los microbios están trabajando.", bad: false };
}

const Meter = ({ label, value, from, to, text }: { label: string; value: number; from: number; to: number; text: string }) => {
  const good = value >= from && value <= to;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-1 text-xs font-bold"><span className="text-slate-300">{label}</span><span className={good ? "text-emerald-300" : "text-amber-300"}>{text}</span></div>
      <div className="relative mt-1 h-3 rounded-full bg-slate-700">
        <div className="absolute inset-y-0 rounded-full bg-emerald-500/70" style={{ left: `${from}%`, width: `${to - from}%` }} />
        <div className="absolute -top-1 h-5 w-1.5 -translate-x-1/2 rounded-full border border-slate-900 bg-white transition-[left] duration-200" style={{ left: `${clamp(value, 1, 99)}%` }} />
      </div>
    </div>
  );
};

export default function CompostGame() {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [pile, setPile] = useState<Pile>(FRESH);
  const [plastics, setPlastics] = useState<{ id: number; x: number; y: number }[]>([]);
  const [removed, setRemoved] = useState(0);
  const [drops, setDrops] = useState<{ id: number; kind: ArtKind | "water" }[]>([]);
  const [turns, setTurns] = useState(0);
  const plasticCount = useRef(0);
  plasticCount.current = plastics.length;

  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => { if (!document.hidden) setPile((p) => step(p, plasticCount.current)); }, DT * 1000);
    const trash = setInterval(() => {
      if (document.hidden || plasticCount.current >= 2) return;
      setPlastics((all) => [...all, { id: Date.now(), x: 110 + Math.random() * 140, y: 150 + Math.random() * 60 }]);
    }, 13000);
    return () => { clearInterval(t); clearInterval(trash); };
  }, [phase]);

  const days = Math.round(pile.time * DAYS_PER_SECOND);
  const stars = days <= 100 ? 3 : days <= 135 ? 2 : 1;
  useEffect(() => {
    if (phase === "play" && pile.progress >= 100) { setPhase("end"); saveBest("compost", stars); play("win"); }
  }, [pile.progress, phase]);

  const start = () => { setPile(FRESH); setPlastics([]); setRemoved(0); setTurns(0); setPhase("play"); play("pick"); };
  const drop = (kind: ArtKind | "water") => {
    const id = Date.now() + Math.random();
    setDrops((d) => [...d.slice(-3), { id, kind }]);
    setTimeout(() => setDrops((d) => d.filter((x) => x.id !== id)), 900);
  };
  const mass = pile.green + pile.brown;
  const full = mass > 11;

  const act = {
    green: () => { if (full) return; play("pick"); drop("scraps"); setPile((p) => ({ ...p, green: p.green + 0.9, water: clamp(p.water + 3, 0, 100) })); },
    brown: () => { if (full) return; play("flip"); drop("leaves"); setPile((p) => ({ ...p, brown: p.brown + 0.9, water: clamp(p.water - 4, 0, 100) })); },
    water: () => { play("water"); drop("water"); setPile((p) => ({ ...p, water: clamp(p.water + 9, 0, 100) })); },
    turn: () => { play("turn"); setTurns((t) => t + 1); setPile((p) => ({ ...p, air: 100, water: clamp(p.water - 2, 0, 100), temp: p.temp - 3 })); },
  };

  const r = ratioOf(pile);
  const hint = advice(pile, plastics.length);
  const top = 222 - clamp(mass, 2, 12) * 11;
  const done = pile.progress / 100;
  const soil = `rgb(${Math.round(146 - 92 * done)} ${Math.round(94 - 62 * done)} ${Math.round(42 - 26 * done)})`;

  return (
    <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-slate-900">
      <div className="px-4 pt-3">
        <div className="flex justify-between text-sm font-bold text-white"><span>Día {days}</span><span>Compost {Math.floor(pile.progress)} %</span></div>
        <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-700" role="progressbar" aria-label="Avance del compost" aria-valuenow={Math.floor(pile.progress)} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-lime-400 transition-[width] duration-200" style={{ width: `${pile.progress}%` }} /></div>
        <p className={`flex min-h-[48px] items-center text-sm font-semibold leading-snug ${hint.bad ? "text-amber-200" : "text-emerald-300"}`}>{phase === "play" ? hint.text : ""}</p>
      </div>

      <svg viewBox="0 0 360 260" className="block w-full select-none" role="group" aria-label="Compostera">
        <rect width="360" height="260" fill="#bae6fd" /><circle cx="306" cy="46" r="24" fill="#fde047" stroke="#f59e0b" strokeWidth="4" />
        <path d="M0 150q60-46 130-18t120-16 110 12v132H0Z" fill="#86efac" /><path d="M0 186q90-26 180-8t180-8v90H0Z" fill="#4ade80" />
        <rect y="226" width="360" height="34" fill="#65a30d" />
        {/* Vapor */}
        {!reduced && pile.temp > 42 && [0, 1, 2].map((i) => <path key={i} className="g-rise" style={{ animationDelay: `${i * 1.3}s` }} d={`M${130 + i * 48} ${top}q-9-10 0-20t0-18`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />)}
        {/* Fondo del cajón */}
        <path d="M74 96h212v136H74Z" fill="#451a03" /><path d="M74 96h212v136H74Z" fill="none" stroke="#0f172a" strokeWidth="4" />
        {/* Pila */}
        <motion.g key={turns} initial={turns ? { rotate: 0 } : false} animate={turns ? { rotate: [0, -5, 5, -3, 0], y: [0, -10, 0] } : {}} transition={{ duration: 0.55 }}>
          <motion.path initial={false} animate={{ d: `M78 232V${top + 14}q26-18 52-4t52-4 52 4 48-2V232Z` }} transition={{ duration: 0.35 }} fill={soil} stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
          {[...Array(12)].map((_, i) => {
            const y = top + 26 + ((i * i * 0.37 + i * 0.21) % 1) * Math.max(10, 196 - top);
            const isGreen = i / 12 < pile.green / mass;
            return <motion.path key={i} initial={false} animate={{ opacity: 1 - done * 0.85, x: 96 + ((i * 59) % 168), y }} transition={{ duration: 0.4 }} d="M-9 0q9-11 18 0-9 9-18 0Z" fill={isGreen ? "#4ade80" : "#d9a441"} stroke="#0f172a" strokeWidth="1.8" />;
          })}
          {/* Lombrices cuando todo va bien */}
          {!hint.bad && phase === "play" && [0, 1].map((i) => <path key={i} className="g-bob" style={{ animationDelay: `${i * -1.4}s` }} d={`M${140 + i * 70} ${206 - i * 12}q6-12 12 0t12 0`} fill="none" stroke="#fb7185" strokeWidth="6" strokeLinecap="round" />)}
        </motion.g>
        {/* Moscas y mal olor */}
        {phase === "play" && pile.air < 38 && <g className="g-float" fill="none" stroke="#65a30d" strokeWidth="5" strokeLinecap="round"><path d={`M120 ${top - 8}q-10-9 0-18t0-16M240 ${top - 8}q10-9 0-18t0-16`} /></g>}
        {/* Tablas delanteras */}
        {[112, 154, 196].map((yy) => <g key={yy} opacity={yy < 150 ? 0.5 : 0.32}><rect x="66" y={yy} width="228" height="13" rx="4" fill="#b45309" stroke="#0f172a" strokeWidth="3" /></g>)}
        <rect x="62" y="88" width="16" height="148" rx="4" fill="#92400e" stroke="#0f172a" strokeWidth="3.5" /><rect x="282" y="88" width="16" height="148" rx="4" fill="#92400e" stroke="#0f172a" strokeWidth="3.5" />
        {pile.water > 70 && phase === "play" && <path d="M100 238q20-8 42 0t44 0 40 0q-60 14-126 0Z" fill="#38bdf8" opacity=".85" />}
        {/* Termómetro */}
        <g transform="translate(34 92)"><rect x="-9" y="0" width="18" height="104" rx="9" fill="#fff" stroke="#0f172a" strokeWidth="3.5" /><rect x="-3.5" y={96 - clamp((pile.temp - 20) / 50, 0, 1) * 86} width="7" height={14 + clamp((pile.temp - 20) / 50, 0, 1) * 86} rx="3.5" fill="#ef4444" /><circle cy="112" r="14" fill="#ef4444" stroke="#0f172a" strokeWidth="3.5" /><text y="144" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0f172a">{Math.round(pile.temp)} °C</text></g>
        {/* Lo que cae */}
        <AnimatePresence>
          {drops.map((d) => d.kind === "water"
            ? <motion.g key={d.id} initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>{[0, 1, 2, 3, 4].map((i) => <motion.path key={i} d="M0-8q8 9 0 13-8-4 0-13Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" initial={{ x: 120 + i * 30, y: 10 }} animate={{ y: top + 6 }} transition={{ duration: 0.45, delay: i * 0.06, ease: "easeIn" }} />)}</motion.g>
            : <motion.g key={d.id} initial={{ x: 180, y: 0, rotate: 0 }} animate={{ y: top + 2, rotate: 160, scale: [1, 1, 0.5] }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: "easeIn" }}><ArtIn kind={d.kind as ArtKind} size={54} /></motion.g>)}
        </AnimatePresence>
        {/* Plásticos */}
        <AnimatePresence>
          {plastics.map((p) => (
            <motion.g key={p.id} role="button" tabIndex={0} aria-label="Sacar plástico" className="cursor-pointer" initial={{ x: p.x, y: p.y, scale: 0 }} animate={{ x: p.x, y: p.y, scale: [0, 1.25, 1] }} exit={{ y: p.y - 150, opacity: 0, rotate: 120 }} transition={{ duration: 0.4 }}
              onClick={() => { play("good"); setRemoved((n) => n + 1); setPlastics((all) => all.filter((x) => x.id !== p.id)); }}
              onKeyDown={(e: React.KeyboardEvent) => { if (e.key === "Enter") { setRemoved((n) => n + 1); setPlastics((all) => all.filter((x) => x.id !== p.id)); } }}>
              <circle r="27" fill="#fff" opacity=".55" className="g-pulse-ring" /><circle r="25" fill="#fdf4ff" stroke="#c026d3" strokeWidth="3" /><ArtIn kind="plastic" size={36} />
            </motion.g>
          ))}
        </AnimatePresence>
      </svg>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-3 gap-3">
          <Meter label="Mezcla" value={clamp((r - 10) * 2, 0, 100)} from={30} to={50} text={r < 25 ? "Verde" : r > 35 ? "Seca" : "Bien"} />
          <Meter label="Humedad" value={pile.water} from={45} to={62} text={pile.water < 45 ? "Seca" : pile.water > 62 ? "Mojada" : "Bien"} />
          <Meter label="Aire" value={pile.air} from={45} to={100} text={pile.air < 45 ? "Falta" : "Bien"} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {([["green", "Verdes", "scraps"], ["brown", "Secos", "leaves"], ["water", "Agua", null], ["turn", "Voltear", null]] as const).map(([id, label, art]) => (
            <button key={id} type="button" disabled={phase !== "play" || (full && (id === "green" || id === "brown"))} onClick={act[id]}
              className="flex flex-col items-center gap-1 rounded-2xl border-2 border-white/15 bg-slate-800 px-1 py-2.5 text-sm font-bold text-white transition hover:border-lime-300 active:scale-95 disabled:opacity-40 cursor-pointer disabled:cursor-default">
              {art ? <Art kind={art} className="h-10 w-10" /> : id === "water"
                ? <svg viewBox="0 0 64 64" className="h-10 w-10" aria-hidden="true"><path d="M32 6q22 26 18 38a18 18 0 0 1-36 0Q10 32 32 6Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="3" /><path d="M23 42q1 8 9 9" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
                : <svg viewBox="0 0 64 64" className="h-10 w-10" aria-hidden="true"><path d="M44 8 24 38" stroke="#b45309" strokeWidth="7" strokeLinecap="round" /><path d="M14 34l18 12q-2 12-14 14Q6 54 14 34Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" /><path d="M42 50q12 0 14-14M56 36l-7 5M56 36l3 8" stroke="#bef264" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              {label}
            </button>
          ))}
        </div>
        {full && <p className="text-sm text-amber-200">La compostera está llena. Espera a que baje.</p>}
      </div>

      <AnimatePresence>
        {phase === "intro" && (
          <Panel key="i">
            <Art kind="pile" className="mx-auto h-28 w-28" />
            <h3 className="font-display text-2xl font-extrabold">Compostera viva</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">Mantén los tres medidores en la zona verde y saca los plásticos. Mientras mejor la cuides, menos días tarda.</p>
            <BigButton color="#bef264" className="mt-4 w-full" onClick={start}>Armar la pila</BigButton>
          </Panel>
        )}
        {phase === "end" && (
          <Panel key="e" celebrate>
            <Stars value={stars} />
            <h3 className="mt-3 font-display text-2xl font-extrabold">¡Compost listo en {days} días!</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">Volteaste {turns} {turns === 1 ? "vez" : "veces"} y sacaste {removed} {removed === 1 ? "plástico" : "plásticos"}. Esos van al tacho azul o al acopio agrícola.</p>
            <p className="mt-2 text-sm text-slate-400">En la vida real el tiempo cambia con el clima y los materiales.</p>
            <BigButton color="#bef264" className="mt-4 w-full" onClick={start}>Hacer otra pila</BigButton>
          </Panel>
        )}
      </AnimatePresence>
    </div>
  );
}
