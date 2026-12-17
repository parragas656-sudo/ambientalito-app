import { motion } from "motion/react";
import "./game.css";

export type BinMood = "idle" | "open" | "gulp" | "reject";

export interface BinPalette {
  body: string;
  shade: string;
  light: string;
}

export const BIN_PALETTES: Record<string, BinPalette> = {
  plastic: { body: "#2563eb", shade: "#1e40af", light: "#60a5fa" },
  glass_metal: { body: "#f1f5f9", shade: "#cbd5e1", light: "#ffffff" },
  paper: { body: "#6b7280", shade: "#4b5563", light: "#9ca3af" },
  organic: { body: "#16a34a", shade: "#166534", light: "#4ade80" },
};

const INK = "#0f172a";

const BODY: Record<BinMood, any> = {
  idle: { x: 0, rotate: 0, scaleX: 1, scaleY: 1, transition: { type: "spring", stiffness: 260, damping: 14 } },
  open: { x: 0, rotate: 0, scaleX: 0.96, scaleY: 1.05, transition: { type: "spring", stiffness: 300, damping: 12 } },
  gulp: { x: 0, rotate: 0, scaleX: [1, 1.16, 0.93, 1.04, 1], scaleY: [1, 0.82, 1.09, 0.97, 1], transition: { duration: 0.6 } },
  reject: { x: [0, -7, 7, -6, 6, -3, 0], rotate: [0, -4, 4, -3, 3, 0, 0], scaleX: 1, scaleY: 1, transition: { duration: 0.5 } },
};

/** Tacho con carita y tapa que se abre. Área de dibujo: 100 x 120. */
export default function BinArt({ palette, icon, mood }: { palette: BinPalette; icon: string; mood: BinMood }) {
  const open = mood === "open";
  return (
    <motion.g animate={mood} variants={BODY} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
      <ellipse cx={50} cy={115} rx={36} ry={5} fill={INK} opacity={0.18} />
      {/* Interior */}
      <ellipse cx={50} cy={34} rx={35} ry={8} fill="#1e293b" stroke={INK} strokeWidth={3.5} />
      {/* Cuerpo */}
      <path d="M 15 34 Q 50 46 85 34 L 78 106 Q 77 113 70 113 H 30 Q 23 113 22 106 Z" fill={palette.body} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M 70 39 Q 78 37.5 83 36 L 76.5 105 Q 76 111 70 111 H 63 Z" fill={palette.shade} opacity={0.75} />
      <path d="M 22 44 L 27 100" stroke={palette.light} strokeWidth={5} strokeLinecap="round" opacity={0.8} />
      {/* Carita */}
      {mood === "gulp" ? (
        <path d="M 35 58 q 5 -7 10 0 M 55 58 q 5 -7 10 0" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      ) : mood === "reject" ? (
        <path d="M 35 54 l 9 5 l -9 5 M 65 54 l -9 5 l 9 5" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <>
          <circle cx={40} cy={58} r={6} fill="#fff" stroke={INK} strokeWidth={2.2} /><circle cx={60} cy={58} r={6} fill="#fff" stroke={INK} strokeWidth={2.2} />
          <circle cx={40.5} cy={open ? 55.5 : 58.5} r={3} fill={INK} /><circle cx={60.5} cy={open ? 55.5 : 58.5} r={3} fill={INK} />
        </>
      )}
      <path d={mood === "reject" ? "M 44 73 Q 50 68 56 73" : "M 44 69 Q 50 75 56 69"} stroke={INK} strokeWidth={2.8} fill="none" strokeLinecap="round" />
      <circle cx={50} cy={93} r={13} fill="#fff" stroke={INK} strokeWidth={2.2} />
      <text x={50} y={98.5} fontSize={15} textAnchor="middle">{icon}</text>
      {/* Tapa con bisagra a la izquierda */}
      <motion.g
        initial={false}
        animate={{ rotate: open ? -52 : 0, y: open ? -4 : 0 }}
        transition={{ type: "spring", stiffness: 320, damping: open ? 11 : 16 }}
        style={{ originX: 0.04, originY: 0.8 }}
      >
        <path d="M 41 19 Q 41 11 50 11 Q 59 11 59 19" fill="none" stroke={INK} strokeWidth={4} />
        <path d="M 11 33 Q 12 19 50 19 Q 88 19 89 33 Q 50 43 11 33 Z" fill={palette.shade} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M 22 28 Q 32 23 48 23" stroke={palette.light} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      </motion.g>
    </motion.g>
  );
}
