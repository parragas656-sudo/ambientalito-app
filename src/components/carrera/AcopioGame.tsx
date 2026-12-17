import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArtIn, ArtKind } from "./Art";
import { BigButton, Panel, Stars } from "./GameUi";
import { play, saveBest } from "./sfx";

type Choice = "recibir" | "devolver" | "comun";

interface Piece {
  kind: "jug" | "funda" | "common";
  name: string;
  residue?: boolean;
  holes?: boolean;
  cap?: boolean;
  label?: string;
  art?: ArtKind;
  answer: Choice;
  why: string;
}

const SHIFT = 10;
const LABELS = ["#fb923c", "#a78bfa", "#2dd4bf", "#f472b6"];
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

const jug = (residue: boolean, holes: boolean, cap: boolean): Piece => ({
  kind: "jug", residue, holes, cap, name: any(["Envase de herbicida", "Envase de insecticida", "Envase de fungicida"]), label: any(LABELS),
  answer: residue || !holes || cap ? "devolver" : "recibir",
  why: residue ? "Tiene restos de producto: falta el triple lavado."
    : !holes ? "Está limpio, pero sin perforar: alguien podría reutilizarlo."
    : cap ? "La tapa se lava y se entrega en una funda aparte."
    : "Lavado, perforado y sin tapa: listo para el acopio.",
});

const COMMON: Piece[] = [
  { kind: "common", art: "pet", name: "Botella de agua", answer: "comun", why: "No es de uso agrícola: limpia, va al tacho azul." },
  { kind: "common", art: "box", name: "Caja de cartón limpia", answer: "comun", why: "Es cartón común: seco y doblado, va al tacho gris." },
  { kind: "common", art: "can", name: "Lata de atún", answer: "comun", why: "Es metal común: limpia, va al tacho blanco." },
  { kind: "common", art: "glass", name: "Frasco de mermelada", answer: "comun", why: "Es vidrio común: limpio, va al tacho blanco." },
];

const newShift = (): Piece[] => {
  const bags: Piece[] = [
    { kind: "funda", residue: false, name: "Fundas de banano", answer: "recibir", why: "Están secas y sin restos: se reciben en el acopio." },
    { kind: "funda", residue: true, name: "Fundas de banano", answer: "devolver", why: "Traen hojas y tierra: hay que sacudirlas primero." },
  ];
  const commons = [...COMMON].sort(() => Math.random() - 0.5).slice(0, 2);
  const jugs = [jug(false, true, false), jug(false, true, false), jug(true, false, true), jug(true, true, false), jug(false, false, false), jug(false, true, true)];
  return [...bags, ...commons, ...jugs].sort(() => Math.random() - 0.5).slice(0, SHIFT);
};

const INK = "#0f172a";

function BigPiece({ p }: { p: Piece }) {
  if (p.kind === "common") return <ArtIn kind={p.art!} size={150} />;
  if (p.kind === "funda")
    return (
      <g>
        <ArtIn kind="funda" size={158} />
        {p.residue && (
          <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
            <path d="M-34 8q20-22 44-6-22 20-44 6Z" fill="#a16207" /><path d="M2 42q18-18 38-2-20 16-38 2Z" fill="#65a30d" /><g fill="#5b3716"><circle cx="-18" cy="46" r="7" /><circle cx="-34" cy="34" r="5" /><circle cx="22" cy="-20" r="6" /></g>
          </g>
        )}
      </g>
    );
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-34-44h68l20 26v84a12 12 0 0 1-12 12h-84a12 12 0 0 1-12-12v-84Z" fill={p.residue ? "#ece3c0" : "#f8fafc"} stroke={INK} strokeWidth="5" />
      {p.residue && <path d="M-51.5 50q26-8 52 0t51 0v15a10 10 0 0 1-10 10h-83a10 10 0 0 1-10-10Z" fill="#84a03b" />}
      <path d="M30-38 48-16v80" fill="none" stroke="#0f172a" strokeWidth="8" opacity=".07" />
      <rect x="-19" y="-68" width="38" height="25" rx="5" fill={p.residue ? "#ece3c0" : "#f8fafc"} stroke={INK} strokeWidth="5" />
      {!p.cap && <ellipse cy="-68" rx="17" ry="5" fill="#334155" stroke={INK} strokeWidth="4" />}
      {p.cap && <g><rect x="-24" y="-90" width="48" height="24" rx="6" fill="#dc2626" stroke={INK} strokeWidth="5" /><path d="M-12-84v12M0-84v12M12-84v12" stroke="#7f1d1d" strokeWidth="3.5" /></g>}
      <rect x="-38" y="-10" width="76" height="46" rx="6" fill={p.label} stroke={INK} strokeWidth="3.5" /><path d="M0-4 15 22h-30Z" fill="#fde047" stroke={INK} strokeWidth="3" /><path d="M0 4v8M0 17v.5" stroke={INK} strokeWidth="3.5" /><path d="M-24 30h48" stroke="#fff" strokeWidth="3.5" opacity=".85" />
      {p.residue && <g fill="#84a03b" stroke={INK} strokeWidth="3"><path d="M-30-40q7 16 0 20-9-4 0-20Z" /><path d="M42-22q8 18 0 23-10-5 0-23Z" /></g>}
      {p.holes && <g fill={INK}>{[[-40, 62], [-14, 66], [14, 66], [40, 62], [-46, 44], [46, 44]].map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r="5.5" />)}</g>}
      {!p.residue && <path d="M-42-12v52" stroke="#fff" strokeWidth="6" />}
    </g>
  );
}

const CHOICES: { id: Choice; label: string; color: string }[] = [
  { id: "recibir", label: "Recibir", color: "#4ade80" },
  { id: "devolver", label: "Falta prepararlo", color: "#fbbf24" },
  { id: "comun", label: "Reciclaje común", color: "#60a5fa" },
];

export default function AcopioGame() {
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<Choice | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const piece = pieces[index];
  const ok = !!piece && picked === piece.answer;
  const stars = score >= SHIFT - 1 ? 3 : score >= 7 ? 2 : score >= 5 ? 1 : 0;

  const start = () => { setPieces(newShift()); setIndex(0); setScore(0); setPicked(null); setPhase("play"); play("pick"); };
  const next = () => {
    clearTimeout(timer.current);
    setPicked(null);
    if (index + 1 < SHIFT) setIndex(index + 1);
    else setPhase("end");
  };
  useEffect(() => { if (phase === "end") { saveBest("acopio", stars); play(stars ? "win" : "bad"); } }, [phase]);

  const choose = (c: Choice) => {
    if (picked || !piece) return;
    setPicked(c);
    play(c === piece.answer ? "good" : "bad");
    if (c === piece.answer) setScore((s) => s + 1);
  };

  return (
    <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-slate-900">
      <div className="flex items-center justify-between px-4 py-3 text-sm font-bold text-white">
        <span>Entrega {Math.min(index + 1, SHIFT)} de {SHIFT}</span><span>{score} {score === 1 ? "acierto" : "aciertos"}</span>
      </div>
      <svg viewBox="0 0 360 290" className="block w-full select-none" role="img" aria-label={piece ? piece.name : "Centro de acopio"}>
        <rect width="360" height="290" fill="#fed7aa" />
        {[...Array(7)].map((_, i) => <path key={i} d={`M${i * 60 - 10} 0v210`} stroke="#fdba74" strokeWidth="3" />)}
        <path d="M0 0h360v34H0Z" fill="#9a3412" /><text x="180" y="24" textAnchor="middle" fontSize="17" fontWeight="800" fill="#fff" letterSpacing="1">Centro de acopio</text>
        {/* Cinta */}
        <rect y="226" width="360" height="64" fill="#334155" /><rect y="218" width="360" height="22" rx="4" fill="#0f172a" />
        <g className="g-wave" style={{ animationPlayState: picked ? "running" : "paused", animationDuration: "3s" }}>{[...Array(12)].map((_, i) => <rect key={i} x={i * 50 - 10} y="223" width="28" height="5" rx="2.5" fill="#475569" />)}</g>
        {[40, 130, 220, 310].map((c) => <g key={c}><circle cx={c} cy="262" r="14" fill="#64748b" stroke={INK} strokeWidth="4" /><circle cx={c} cy="262" r="4" fill={INK} /></g>)}
        <AnimatePresence mode="popLayout">
          {piece && phase !== "intro" && (
            <motion.g
              key={index} initial={{ x: -110, y: 138 }} animate={{ x: 180, y: 138 }}
              exit={{ x: 480, transition: { duration: 0.35, ease: "easeIn" } }} transition={{ type: "spring", stiffness: 130, damping: 17 }}
            >
              <ellipse cy="82" rx="62" ry="7" fill="#020617" opacity=".35" />
              <BigPiece p={piece} />
              {picked && (
                <motion.g initial={{ scale: 2.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: "spring", stiffness: 420, damping: 18 }}>
                  <rect x="-88" y="-20" width="176" height="42" rx="8" fill={ok ? "#dcfce7" : "#fee2e2"} stroke={ok ? "#15803d" : "#b91c1c"} strokeWidth="5" /><text y="9" textAnchor="middle" fontSize="22" fontWeight="900" fill={ok ? "#15803d" : "#b91c1c"}>{ok ? "¡CORRECTO!" : "REVISA"}</text>
                </motion.g>
              )}
            </motion.g>
          )}
        </AnimatePresence>
      </svg>

      <div className="min-h-[190px] p-4">
        {piece && <p className="font-display text-lg font-bold text-white">{piece.name}</p>}
        {picked && piece ? (
          <div role="status">
            <p className={`mt-1 text-sm leading-relaxed ${ok ? "text-emerald-200" : "text-red-200"}`}>{piece.why}</p>
            {!ok && <p className="mt-1 text-sm text-slate-300">Respuesta: <strong className="text-white">{CHOICES.find((c) => c.id === piece.answer)!.label}</strong></p>}
            <BigButton className="mt-3 w-full" onClick={next} autoFocus>{index + 1 < SHIFT ? "Siguiente" : "Ver resultado"}</BigButton>
          </div>
        ) : (
          <div className="mt-2 grid gap-2">
            {CHOICES.map((c) => <BigButton key={c.id} color={c.color} onClick={() => choose(c.id)} disabled={phase !== "play"}>{c.label}</BigButton>)}
          </div>
        )}
      </div>

      <AnimatePresence>
        {phase === "intro" && (
          <Panel key="i">
            <svg viewBox="-70 -100 140 190" className="mx-auto h-36"><BigPiece p={{ kind: "jug", name: "", holes: true, label: "#fb923c", answer: "recibir", why: "" }} /></svg>
            <h3 className="mt-2 font-display text-2xl font-extrabold">Inspector de acopio</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">Trabajas en el centro de acopio. Mira bien cada entrega: ¿está lavada, perforada y sin tapa?</p>
            <BigButton className="mt-4 w-full" onClick={start}>Abrir el centro</BigButton>
          </Panel>
        )}
        {phase === "end" && (
          <Panel key="e" celebrate={stars >= 2}>
            <Stars value={stars} />
            <h3 className="mt-3 font-display text-2xl font-extrabold">{score} de {SHIFT} entregas bien revisadas</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">Recuerda los tres requisitos: lavado, perforado y con la tapa aparte.</p>
            <BigButton className="mt-4 w-full" onClick={start}>Otro turno</BigButton>
          </Panel>
        )}
      </AnimatePresence>
    </div>
  );
}
