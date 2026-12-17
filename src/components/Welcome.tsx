import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ChevronRight, GraduationCap, House } from "lucide-react";
import { SapoLogo } from "./SapoLogo";
import { PROFILES } from "../lib/profile";
import type { ProfileId } from "../../shared/perfiles";

const SPLASH_MS = 2200;
const CAREERS: ProfileId[] = ["agronomia", "ambiental", "agroecologia"];

/** Hojas que suben detrás del logo: [izquierda %, tamaño px, retraso s, duración s] */
const LEAVES = [
  [8, 22, 0, 7], [22, 14, 1.6, 9], [36, 18, 0.7, 8], [58, 16, 2.1, 8.5], [72, 24, 0.3, 7.5], [88, 15, 1.2, 9.5],
];

const Leaf = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 20C3 9 10 3 21 3c0 11-6 18-17 17Z" fill="#34d399" />
    <path d="M4 20 15 9" stroke="#065f46" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

interface Props {
  /** Con perfil guardado solo se ve el logo; sin perfil, sigue la elección */
  needsProfile: boolean;
  /** Cuando se abre para cambiar el perfil, se salta el logo */
  skipSplash?: boolean;
  onSelect: (id: ProfileId) => void;
  onDone: () => void;
}

export default function Welcome({ needsProfile, skipSplash = false, onSelect, onDone }: Props) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState<"logo" | "start" | "career">(skipSplash ? "start" : "logo");

  const leaveLogo = () => (needsProfile ? setStep("start") : onDone());

  useEffect(() => {
    if (step !== "logo") return;
    const timer = setTimeout(leaveLogo, SPLASH_MS);
    return () => clearTimeout(timer);
  }, [step]);

  const choose = (id: ProfileId) => {
    onSelect(id);
    onDone();
  };

  const screen = {
    initial: { opacity: 0, y: reduced ? 0 : 18 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: reduced ? 0 : -18 },
    transition: { duration: 0.3 },
  };

  const option =
    "w-full flex items-center gap-4 rounded-2xl border border-emerald-300/20 bg-emerald-950/70 p-4 text-left transition hover:border-emerald-300/60 hover:bg-emerald-900/70 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300";

  return (
    <motion.div
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      role="dialog"
      aria-modal="true"
      aria-label="Inicio de Ambientalito"
      className="fixed inset-0 z-[110] overflow-y-auto bg-[radial-gradient(circle_at_50%_30%,#065f46_0%,#022c22_55%,#020617_100%)] text-white"
      onClick={step === "logo" ? leaveLogo : undefined}
    >
      {!reduced && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          {LEAVES.map(([left, size, delay, duration]) => (
            <motion.span
              key={left}
              className="absolute"
              style={{ left: `${left}%`, bottom: -30 }}
              animate={{ y: ["0vh", "-115vh"], x: [0, 18, -14, 10], rotate: [0, 90, 200, 320], opacity: [0, 0.5, 0.5, 0] }}
              transition={{ duration, delay, repeat: Infinity, ease: "linear" }}
            >
              <Leaf size={size} />
            </motion.span>
          ))}
        </div>
      )}

      <div className="relative mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-5 py-10">
        <AnimatePresence mode="wait">
          {step === "logo" && (
            <motion.div key="logo" exit={screen.exit} transition={screen.transition} className="flex flex-col items-center text-center">
              <motion.div
                initial={reduced ? false : { scale: 0.3, y: -120, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 210, damping: 13 }}
              >
                <motion.div
                  animate={reduced ? undefined : { scaleY: [1, 0.94, 1.03, 1], scaleX: [1, 1.04, 0.98, 1] }}
                  transition={{ delay: 0.55, duration: 0.5 }}
                  style={{ originY: 1 }}
                >
                  <SapoLogo className="h-44 w-44" />
                </motion.div>
              </motion.div>
              <motion.h1
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className="mt-3 font-display text-5xl font-extrabold tracking-tight"
              >
                Ambientalito
              </motion.h1>
              <motion.p
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.85, duration: 0.4 }}
                className="mt-2 text-base text-emerald-200"
              >
                Cada residuo en su lugar
              </motion.p>
            </motion.div>
          )}

          {step === "start" && (
            <motion.div key="start" {...screen} className="w-full">
              <SapoLogo className="mx-auto h-24 w-24" />
              <h2 className="mt-3 text-center font-display text-3xl font-extrabold tracking-tight">¿Cómo quieres iniciar?</h2>
              <p className="mt-2 text-center text-sm text-emerald-100/80">La app se adapta a lo que elijas.</p>
              <div className="mt-7 space-y-3">
                <button type="button" className={option} onClick={() => setStep("career")}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-emerald-950">
                    <GraduationCap className="h-7 w-7" />
                  </span>
                  <span className="flex-1">
                    <span className="block font-display text-lg font-bold">Estudiante</span>
                    <span className="block text-sm text-emerald-100/75">Elige tu carrera de la FIAG</span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-emerald-300" />
                </button>
                <button type="button" className={option} onClick={() => choose("invitado")}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-300 text-amber-950">
                    <House className="h-7 w-7" />
                  </span>
                  <span className="flex-1">
                    <span className="block font-display text-lg font-bold">Invitado</span>
                    <span className="block text-sm text-emerald-100/75">Para usarla en casa</span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-emerald-300" />
                </button>
              </div>
              <p className="mt-6 text-center text-xs text-emerald-100/60">Sin cuentas ni contraseñas. Puedes cambiarlo después.</p>
            </motion.div>
          )}

          {step === "career" && (
            <motion.div key="career" {...screen} className="w-full">
              <button
                type="button"
                onClick={() => setStep("start")}
                className="mb-4 inline-flex items-center gap-1.5 rounded-lg py-2 pr-3 text-sm font-semibold text-emerald-200 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Volver
              </button>
              <h2 className="font-display text-3xl font-extrabold tracking-tight">¿Qué estudias?</h2>
              <p className="mt-2 text-sm text-emerald-100/80">Carreras de la Facultad de Ingenierías Agroambientales</p>
              <div className="mt-6 space-y-3">
                {CAREERS.map((id) => (
                  <button key={id} type="button" className={option} onClick={() => choose(id)}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-2xl" aria-hidden="true">{PROFILES[id].icon}</span>
                    <span className="flex-1">
                      <span className="block font-display text-lg font-bold">{PROFILES[id].name}</span>
                      <span className="block text-sm leading-snug text-emerald-100/75">{PROFILES[id].focus}</span>
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
