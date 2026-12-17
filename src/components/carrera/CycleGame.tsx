import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Art, ArtKind } from "./Art";
import { BigButton, Panel, Stars } from "./GameUi";
import { play, saveBest } from "./sfx";

const PAIRS: { from: [ArtKind, string]; to: [ArtKind, string]; fact: string }[] = [
  { from: ["husk", "Cáscara de cacao"], to: ["pile", "Compost"], fact: "Compostada, la cáscara de cacao deja de ser un foco de enfermedades y vuelve como abono." },
  { from: ["leaves", "Rastrojo"], to: ["mulch", "Cobertura"], fact: "El rastrojo sano cubre el suelo, guarda humedad y frena la erosión." },
  { from: ["manure", "Estiércol"], to: ["biol", "Biol"], fact: "En un biodigestor, el estiércol produce biogás y un abono líquido llamado biol." },
  { from: ["scraps", "Restos de cocina"], to: ["worms", "Lombrices"], fact: "Las lombrices convierten los restos crudos de cocina en humus." },
  { from: ["pet", "Botella plástica"], to: ["binBlue", "Tacho azul"], fact: "Vacía y enjuagada, la botella se recicla por el tacho azul." },
  { from: ["glass", "Frasco de vidrio"], to: ["binWhite", "Tacho blanco"], fact: "El vidrio y los metales van juntos en el tacho blanco." },
  { from: ["box", "Cartón seco"], to: ["binGray", "Tacho gris"], fact: "El cartón seco va al tacho gris. Picado también sirve como material seco del compost." },
  { from: ["nursery", "Funda de vivero"], to: ["acopio", "Acopio agrícola"], fact: "Es plástico de uso agrícola: se junta limpia y se lleva al acopio." },
];

interface Card { id: number; pair: number; art: ArtKind; label: string; origin: boolean }
const deal = (): Card[] =>
  PAIRS.flatMap((p, i) => [{ pair: i, art: p.from[0], label: p.from[1], origin: true }, { pair: i, art: p.to[0], label: p.to[1], origin: false }])
    .map((c) => [Math.random(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c], id) => ({ ...c, id }));

export default function CycleGame() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [cards, setCards] = useState<Card[]>(deal);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [fact, setFact] = useState("");

  const stars = tries <= 14 ? 3 : tries <= 20 ? 2 : 1;
  const start = () => { setCards(deal()); setOpen([]); setFound([]); setTries(0); setFact("Une cada residuo con su mejor destino."); setPhase("play"); play("pick"); };

  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open.map((id) => cards[id]);
    const match = a.pair === b.pair;
    const t = setTimeout(() => {
      if (match) { setFound((f) => [...f, a.pair]); setFact(PAIRS[a.pair].fact); play("good"); }
      else if (a.origin === b.origin) setFact(a.origin ? "Son dos residuos. Busca un destino." : "Son dos destinos. Busca un residuo.");
      else setFact(`${(a.origin ? a : b).label} tiene un destino mejor.`);
      setOpen([]);
    }, match ? 450 : 1000);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (phase !== "play" || found.length < PAIRS.length) return;
    const t = setTimeout(() => { setPhase("end"); saveBest("ciclo", stars); play("win"); }, 1600);
    return () => clearTimeout(t);
  }, [found]);

  const flip = (c: Card) => {
    if (phase !== "play" || open.length === 2 || open.includes(c.id) || found.includes(c.pair)) return;
    play("flip");
    if (open.length === 1) setTries((n) => n + 1);
    setOpen([...open, c.id]);
  };

  return (
    <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-emerald-950 p-4">
      <div className="flex justify-between text-sm font-bold text-white"><span>Parejas {found.length} de {PAIRS.length}</span><span>Intentos {tries}</span></div>
      <p role="status" className="flex min-h-[60px] items-center text-sm font-semibold leading-snug text-lime-100">{fact}</p>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((c) => {
          const got = found.includes(c.pair);
          const up = got || open.includes(c.id);
          return (
            <button key={c.id} type="button" onClick={() => flip(c)} aria-label={up ? c.label : `Carta ${c.id + 1}, boca abajo`} className="relative aspect-[3/4] cursor-pointer rounded-xl [perspective:600px] focus-visible:outline-3 focus-visible:outline-white">
              <motion.span className="absolute inset-0 block [transform-style:preserve-3d]" initial={false} animate={{ rotateY: up ? 180 : 0, scale: got ? [1, 1.1, 1] : 1 }} transition={{ duration: reduced ? 0 : 0.35 }}>
                <span className="absolute inset-0 flex items-center justify-center rounded-xl border-2 border-lime-300/50 bg-emerald-700 [backface-visibility:hidden]">
                  <svg viewBox="0 0 64 64" className="w-3/5" aria-hidden="true"><path d="M32 12a20 20 0 0 1 19 14M52 40a20 20 0 0 1-25 11M15 42a20 20 0 0 1 4-25" fill="none" stroke="#bef264" strokeWidth="6" strokeLinecap="round" /><path d="m44 26 8 2 3-9M33 55l-8-5 5-8M11 22l8-6 5 8" fill="none" stroke="#bef264" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span className={`absolute inset-0 flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-0.5 [backface-visibility:hidden] [transform:rotateY(180deg)] ${got ? "border-lime-300 bg-lime-100" : c.origin ? "border-amber-300 bg-amber-50" : "border-sky-300 bg-sky-50"}`}>
                  <Art kind={c.art} className="w-3/5" /><span className="text-center text-xs font-bold leading-[1.05] text-slate-900">{c.label}</span>
                </span>
              </motion.span>
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {phase === "intro" && (
          <Panel key="i">
            <div className="flex items-center justify-center gap-3"><Art kind="husk" className="h-20 w-20" /><span className="text-3xl font-black text-lime-300" aria-hidden="true">→</span><Art kind="pile" className="h-20 w-20" /></div>
            <h3 className="mt-2 font-display text-2xl font-extrabold">Cierra el ciclo</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">Voltea dos cartas y une cada residuo con su mejor destino: el suelo, un tacho o el acopio.</p>
            <BigButton color="#bef264" className="mt-4 w-full" onClick={start}>Repartir cartas</BigButton>
          </Panel>
        )}
        {phase === "end" && (
          <Panel key="e" celebrate>
            <Stars value={stars} />
            <h3 className="mt-3 font-display text-2xl font-extrabold">¡Cerraste el ciclo!</h3>
            <p className="mt-2 text-sm text-slate-200">Encontraste las {PAIRS.length} parejas en {tries} intentos.</p>
            <BigButton color="#bef264" className="mt-4 w-full" onClick={start}>Jugar otra vez</BigButton>
          </Panel>
        )}
      </AnimatePresence>
    </div>
  );
}
