import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Camera, Check, ChevronRight, RotateCcw, X } from "lucide-react";
import type { ProfileId } from "../../shared/perfiles";
import { CAREERS, Question } from "../lib/carreras";
import { PROFILES, TabId } from "../lib/profile";
import { SapoLogo } from "./SapoLogo";
import { Art } from "./carrera/Art";
import { CAREER_GAMES } from "./carrera/Juegos";

interface Props {
  profile: ProfileId;
  onOpen: (tab: TabId, game?: string) => void;
  onChangeProfile: () => void;
}

const LETTERS = ["A", "B", "C"];

function Quiz({ questions, accent }: { questions: Question[]; accent: string }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const question = questions[index];

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === question.answer) setScore(score + 1);
  };
  const next = () => { setPicked(null); setIndex(index + 1); };
  const restart = () => { setPicked(null); setIndex(0); setScore(0); };

  if (!question) {
    return (
      <div className="flex items-center gap-4">
        <SapoLogo className="h-20 w-20 shrink-0" />
        <div>
          <p className="font-display text-xl font-bold text-white">{score} de {questions.length} respuestas correctas</p>
          <p className="mt-0.5 text-sm text-slate-300">{score === questions.length ? "¡Dominas el tema!" : "Repasa la ruta de arriba e inténtalo otra vez."}</p>
          <button type="button" onClick={restart} className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10 cursor-pointer">
            <RotateCcw className="h-4 w-4" /> Repetir
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-slate-400">Pregunta {index + 1} de {questions.length}</p>
      <p className="mt-1 font-display text-lg font-bold leading-snug text-white">{question.q}</p>
      <div className="mt-3 space-y-2">
        {question.options.map((option, i) => {
          const right = picked !== null && i === question.answer;
          const wrong = picked === i && i !== question.answer;
          return (
            <button key={option} type="button" onClick={() => pick(i)} disabled={picked !== null}
              className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm font-semibold transition ${
                right ? "border-emerald-400 bg-emerald-500/20 text-white" : wrong ? "border-red-400 bg-red-500/20 text-white" : picked !== null ? "border-white/10 text-slate-400" : "border-white/15 bg-white/5 text-white hover:bg-white/10 cursor-pointer"
              }`}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs">
                {right ? <Check className="h-4 w-4" /> : wrong ? <X className="h-4 w-4" /> : LETTERS[i]}
              </span>
              {option}
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {picked !== null && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className="mt-3">
            <p className="text-sm leading-relaxed text-slate-200"><strong className="text-white">{picked === question.answer ? "¡Correcto!" : "No exactamente."}</strong> {question.why}</p>
            <button type="button" onClick={next} className="mt-3 w-full rounded-xl px-4 py-3 text-sm font-bold text-slate-950 cursor-pointer" style={{ backgroundColor: accent }}>
              {index + 1 < questions.length ? "Siguiente" : "Ver resultado"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Inicio({ profile, onOpen, onChangeProfile }: Props) {
  const reduced = useReducedMotion();
  const career = CAREERS[profile];
  const info = PROFILES[profile];
  const games = profile === "agronomia" || profile === "agroecologia" ? CAREER_GAMES[profile] : [];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl p-6 md:p-8" style={{ background: career.hero }}>
        <span className="pointer-events-none absolute -bottom-6 -right-3 select-none text-[9rem] leading-none opacity-25" aria-hidden="true">{info.icon}</span>
        <div className="relative max-w-xl">
          <p className="text-sm font-semibold text-white/85">
            {profile === "invitado" ? "Para tu casa" : info.name}
            <button type="button" onClick={onChangeProfile} className="ml-2 py-1 underline underline-offset-4 cursor-pointer">Cambiar</button>
          </p>
          <h2 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-white md:text-4xl">{career.title}</h2>
          <p className="mt-2 text-base leading-relaxed text-white/90">{career.idea}</p>
          <button type="button" onClick={() => onOpen("scanner")} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-slate-100 active:scale-[0.98] cursor-pointer">
            <Camera className="h-5 w-5" /> Escanear un residuo
          </button>
        </div>
      </section>

      {games.length > 0 && (
        <section aria-labelledby="juegos-carrera">
          <h3 id="juegos-carrera" className="font-display text-xl font-bold text-white">Juega y practica</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {games.map((g) => (
              <button key={g.id} type="button" onClick={() => onOpen("game", g.id)} className="flex flex-col items-center gap-2 rounded-3xl border border-white/10 bg-slate-900/70 p-4 text-center transition hover:border-white/30 active:scale-[0.98] cursor-pointer sm:flex-row sm:text-left">
                <Art kind={g.art} className="h-20 w-20 shrink-0" />
                <span><span className="block font-display text-lg font-bold leading-tight text-white">{g.name}</span><span className="mt-1 block text-sm leading-snug text-slate-300">{g.text}</span></span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section aria-labelledby="ruta">
          <h3 id="ruta" className="font-display text-xl font-bold text-white">Tu ruta, hasta la disposición final</h3>
          <ol className="mt-4">
            {career.route.map((step, i) => (
              <motion.li key={step.title} initial={reduced ? false : { opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }} className="relative flex gap-4 pb-6 last:pb-0">
                {i < career.route.length - 1 && <span className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5 bg-white/15" aria-hidden="true" />}
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-base font-extrabold text-slate-950" style={{ backgroundColor: career.accent }}>{i + 1}</span>
                <div className="pt-1">
                  <p className="font-display text-lg font-bold leading-tight text-white">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{step.text}</p>
                  {step.link && (
                    <button type="button" onClick={() => onOpen(step.link!.tab)} className="mt-1 inline-flex items-center gap-1 py-1.5 text-sm font-bold underline-offset-4 hover:underline cursor-pointer" style={{ color: career.accent }}>
                      {step.link.label} <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </motion.li>
            ))}
          </ol>
        </section>

        <div className="space-y-8">
          <section aria-labelledby="residuos-clave">
            <h3 id="residuos-clave" className="font-display text-xl font-bold text-white">{profile === "invitado" ? "Los más comunes en casa" : "Residuos clave de tu carrera"}</h3>
            <ul className="mt-3 divide-y divide-white/10 rounded-3xl border border-white/10 bg-slate-900/70">
              {career.wastes.map((w) => (
                <li key={w.name} className="flex gap-3.5 p-4">
                  <span className="text-2xl leading-none" aria-hidden="true">{w.icon}</span>
                  <div>
                    <p className="font-semibold text-white">{w.name}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-300">{w.use}</p>
                    <p className="mt-1.5 flex items-start gap-2 text-sm font-semibold text-slate-100">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: w.color }} aria-hidden="true" />{w.final}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5" aria-label="Reto rápido">
            <h3 className="mb-3 font-display text-xl font-bold text-white">Reto rápido</h3>
            <Quiz key={profile} questions={career.quiz} accent={career.accent} />
          </section>
        </div>
      </div>
    </div>
  );
}
