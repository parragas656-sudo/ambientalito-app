import React from "react";
import { motion } from "motion/react";
import { Star } from "lucide-react";
import { Confetti } from "../game/Effects";

export const Stars = ({ value, size = "h-9 w-9" }: { value: number; size?: string }) => (
  <div className="flex justify-center gap-1.5" role="img" aria-label={`${value} de 3 estrellas`}>
    {[1, 2, 3].map((n) => (
      <motion.span key={n} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.12 * n, type: "spring", stiffness: 320, damping: 13 }}>
        <Star className={`${size} ${n <= value ? "fill-amber-300 text-amber-500" : "fill-slate-700 text-slate-600"}`} />
      </motion.span>
    ))}
  </div>
);

/** Capa sobre el escenario: bienvenida o resultado */
export const Panel: React.FC<{ children: React.ReactNode; celebrate?: boolean }> = ({ children, celebrate }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4">
    {celebrate && <Confetti />}
    <motion.div initial={{ y: 24, scale: 0.94 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="my-auto w-full max-w-sm rounded-3xl border border-white/15 bg-slate-900 p-5 text-center text-white shadow-2xl">
      {children}
    </motion.div>
  </motion.div>
);

export const BigButton = ({ children, color = "#fbbf24", className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { color?: string }) => (
  <button type="button" {...rest} style={{ backgroundColor: color }} className={`rounded-2xl px-5 py-3.5 text-base font-extrabold text-slate-950 transition active:scale-[0.97] disabled:opacity-50 cursor-pointer disabled:cursor-default ${className}`}>
    {children}
  </button>
);
