import { useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, MotionValue } from "motion/react";

export interface Flight {
  id: number;
  icon: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  correct: boolean;
}

/** Tiempo que tarda el residuo en llegar al tacho */
export const FLIGHT_MS = 620;
const BOUNCE_MS = 520;

const CHIP = "fixed left-0 top-0 w-16 h-16 -ml-8 -mt-8 flex items-center justify-center text-5xl pointer-events-none select-none z-[90] drop-shadow-[0_8px_6px_rgba(0,0,0,0.35)]";

/** Residuo que vuela en arco; si el tacho es incorrecto, rebota y vuelve. */
export function FlyingItem({ flight }: { flight: Flight }) {
  const { from, to, correct } = flight;
  const peak = Math.min(from.y, to.y) - 90;
  const total = (correct ? FLIGHT_MS : FLIGHT_MS + BOUNCE_MS) / 1000;
  const hit = FLIGHT_MS / (FLIGHT_MS + BOUNCE_MS);
  return createPortal(
    <motion.div
      className={CHIP}
      initial={{ x: from.x, y: from.y, scale: 1, rotate: 0 }}
      animate={
        correct
          ? { x: to.x, y: [from.y, peak, to.y], scale: [1, 1.25, 0.35], rotate: 340, opacity: [1, 1, 0.9] }
          : { x: [from.x, to.x, from.x], y: [from.y, peak, to.y, to.y - 80, from.y], scale: [1, 1.2, 0.7, 1, 0.8], rotate: [0, 340, 40], opacity: [1, 1, 1, 1, 0] }
      }
      transition={{
        duration: total,
        x: correct ? { duration: total, ease: "linear" } : { duration: total, ease: "linear", times: [0, hit, 1] },
        y: correct ? { duration: total, times: [0, 0.42, 1], ease: ["easeOut", "easeIn"] } : { duration: total, times: [0, hit * 0.42, hit, hit + (1 - hit) * 0.45, 1], ease: ["easeOut", "easeIn", "easeOut", "easeIn"] },
      }}
    >
      {flight.icon}
    </motion.div>,
    document.body
  );
}

/** Residuo que sigue al dedo */
export function DragGhost({ icon, x, y, tilt }: { icon: string; x: MotionValue<number>; y: MotionValue<number>; tilt: MotionValue<number> }) {
  return createPortal(
    <motion.div className={CHIP} style={{ x, y, rotate: tilt }} initial={{ scale: 0.7 }} animate={{ scale: 1.3 }} transition={{ type: "spring", stiffness: 400, damping: 14 }}>
      {icon}
    </motion.div>,
    document.body
  );
}

const COLORS = ["#f43f5e", "#fbbf24", "#22c55e", "#38bdf8", "#a78bfa", "#fb923c"];

/** Confeti de papel con caída natural. Se coloca dentro de un contenedor `relative`. */
export function Confetti({ count = 34, spread = 170 }: { count?: number; spread?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const power = spread * (0.5 + Math.random() * 0.6);
        return {
          i,
          x: Math.cos(angle) * power,
          up: Math.sin(angle) * power,
          fall: 130 + Math.random() * 130,
          spin: (Math.random() - 0.5) * 900,
          size: 6 + Math.random() * 7,
          round: i % 4 === 0,
          duration: 1.3 + Math.random() * 0.7,
        };
      }),
    [count, spread]
  );
  return (
    <div className="absolute inset-0 pointer-events-none z-40" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.i}
          className="absolute left-1/2 top-1/2"
          style={{ width: p.size, height: p.round ? p.size : p.size * 0.55, borderRadius: p.round ? "50%" : 2, background: COLORS[p.i % COLORS.length] }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: [0, p.x * 0.85, p.x], y: [0, p.up, p.up + p.fall], rotate: p.spin, rotateX: p.spin * 1.4, opacity: [1, 1, 0], scale: 1 }}
          transition={{ duration: p.duration, times: [0, 0.35, 1], ease: ["easeOut", "easeIn"] }}
        />
      ))}
    </div>
  );
}
