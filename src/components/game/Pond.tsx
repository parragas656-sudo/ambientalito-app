import { memo, ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import "./game.css";

const WAVE = "M 0 0 Q 25 -8 50 0 T 100 0 T 150 0 T 200 0 T 250 0 T 300 0 T 350 0 T 400 0 T 450 0 T 500 0 T 550 0 T 600 0 V 340 H 0 Z";

const Bottle = () => (
  <g stroke="#334155" strokeWidth={2} strokeLinejoin="round">
    <path d="M -22 -8 H 8 Q 14 -8 18 -4 H 26 V 4 H 18 Q 14 8 8 8 H -22 Q -26 0 -22 -8 Z" fill="#bae6fd" fillOpacity={0.85} />
    <rect x={-13} y={-8} width={14} height={16} fill="#3b82f6" />
    <rect x={26} y={-5} width={6} height={10} rx={1.5} fill="#ef4444" />
  </g>
);
const Can = () => (
  <g stroke="#334155" strokeWidth={2}>
    <rect x={-16} y={-10} width={32} height={20} rx={4} fill="#ef4444" />
    <path d="M -8 -10 Q -2 0 -8 10 M 6 -10 Q 12 0 6 10" fill="none" stroke="#fecaca" strokeWidth={3} />
    <ellipse cx={16} cy={0} rx={3.5} ry={10} fill="#cbd5e1" />
  </g>
);
const Bag = () => (
  <g stroke="#475569" strokeWidth={2} strokeLinejoin="round">
    <path d="M -18 12 Q -24 -8 -10 -12 L -12 -22 L -4 -13 L 5 -13 L 12 -22 L 12 -11 Q 24 -6 18 12 Q 0 18 -18 12 Z" fill="#e2e8f0" fillOpacity={0.9} />
    <path d="M -8 -4 Q -4 4 -9 10 M 6 -6 Q 4 2 9 8" fill="none" opacity={0.5} />
  </g>
);
const Carton = () => (
  <g stroke="#78350f" strokeWidth={2} strokeLinejoin="round">
    <path d="M -16 -8 L 4 -14 L 18 -6 L -2 2 Z" fill="#fcd9a5" /><path d="M -16 -8 L -2 2 V 16 L -16 6 Z" fill="#d99a53" /><path d="M -2 2 L 18 -6 V 8 L -2 16 Z" fill="#eab676" />
  </g>
);

const TRASH: { x: number; y: number; gone: number; s: number; art: ReactNode }[] = [
  { x: 60, y: 300, gone: 25, s: 1.15, art: <Bottle /> },
  { x: 345, y: 285, gone: 35, s: 1.1, art: <Can /> },
  { x: 40, y: 365, gone: 45, s: 1.2, art: <Bag /> },
  { x: 352, y: 355, gone: 55, s: 1.1, art: <Carton /> },
  { x: 120, y: 262, gone: 65, s: 0.75, art: <Can /> },
  { x: 285, y: 258, gone: 75, s: 0.7, art: <Bottle /> },
];

const LILIES = [
  { x: 48, y: 318, at: 40, s: 1, color: "#f9a8d4" },
  { x: 354, y: 306, at: 55, s: 1.1, color: "#fef08a" },
  { x: 330, y: 372, at: 70, s: 0.9, color: "#f9a8d4" },
  { x: 76, y: 378, at: 85, s: 1.05, color: "#e9d5ff" },
];

const Lily = ({ color }: { color: string }) => (
  <g strokeLinejoin="round">
    <path d="M -30 4 A 30 9 0 1 0 30 4 A 30 9 0 0 0 5 -4 L 0 3 L -7 -4 A 30 9 0 0 0 -30 4 Z" fill="#22c55e" stroke="#14532d" strokeWidth={2} />
    {[-58, 58, -30, 30, 0].map((a) => (
      <path key={a} transform={`rotate(${a})`} d="M 0 2 C -9 -7 -5 -20 0 -24 C 5 -20 9 -7 0 2 Z" fill={color} stroke="#831843" strokeOpacity={0.45} strokeWidth={1.4} />
    ))}
    <circle cy={-4} r={4} fill="#fbbf24" />
  </g>
);

/** Estanque ilustrado que pasa de contaminado a limpio según la pureza (0 a 100). */
function Pond({ purity }: { purity: number }) {
  const clean = Math.min(1, Math.max(0, (purity - 10) / 80));
  const fade = { transition: "opacity 1.4s ease" };
  return (
    <svg viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
      <defs>
        <linearGradient id="sky-dirty" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#57534e" /><stop offset="100%" stopColor="#a8a29e" /></linearGradient>
        <linearGradient id="sky-clean" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38bdf8" /><stop offset="70%" stopColor="#bae6fd" /><stop offset="100%" stopColor="#fef9c3" /></linearGradient>
        <linearGradient id="water-dirty" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6b6b3a" /><stop offset="100%" stopColor="#2f2f1f" /></linearGradient>
        <linearGradient id="water-clean" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#67e8f9" /><stop offset="45%" stopColor="#0ea5e9" /><stop offset="100%" stopColor="#1e40af" /></linearGradient>
        <radialGradient id="sun-glow"><stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" /><stop offset="100%" stopColor="#fef08a" stopOpacity="0" /></radialGradient>
      </defs>

      {/* Cielo */}
      <rect width={400} height={260} fill="url(#sky-dirty)" />
      <rect width={400} height={260} fill="url(#sky-clean)" style={{ ...fade, opacity: clean }} />
      <g style={{ opacity: clean, transform: `translateY(${(1 - clean) * 70}px)`, transition: "opacity 1.4s ease, transform 1.6s cubic-bezier(.3,1.3,.5,1)" }}>
        <circle cx={326} cy={112} r={74} fill="url(#sun-glow)" />
        <g className="g-anim g-spin">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 30} 326 112)`} d="M 322 72 L 326 54 L 330 72 Z" fill="#fbbf24" />
          ))}
        </g>
        <circle cx={326} cy={112} r={29} fill="#fde047" stroke="#f59e0b" strokeWidth={3} />
      </g>
      {[{ y: 96, d: 0, s: 1 }, { y: 138, d: -24, s: 0.7 }].map((c) => (
        <g key={c.y} className="g-cloud" style={{ animationDelay: `${c.d}s` }}>
          <path transform={`translate(0 ${c.y}) scale(${c.s})`} d="M 0 20 Q -16 20 -14 6 Q -12 -8 4 -4 Q 10 -24 32 -16 Q 48 -26 58 -6 Q 78 -8 76 8 Q 76 20 60 20 Z" style={{ fill: clean > 0.5 ? "#ffffff" : "#78716c", transition: "fill 1.4s ease" }} opacity={0.9} />
        </g>
      ))}

      {/* Colinas */}
      <path d="M 0 214 Q 60 158 130 200 Q 200 150 280 196 Q 340 166 400 204 V 260 H 0 Z" fill="#6b705c" />
      <path d="M 0 214 Q 60 158 130 200 Q 200 150 280 196 Q 340 166 400 204 V 260 H 0 Z" fill="#4ade80" style={{ ...fade, opacity: clean }} />
      <path d="M 0 232 Q 90 196 190 226 Q 300 198 400 230 V 262 H 0 Z" fill="#57534e" />
      <path d="M 0 232 Q 90 196 190 226 Q 300 198 400 230 V 262 H 0 Z" fill="#16a34a" style={{ ...fade, opacity: clean }} />

      {/* Agua */}
      <g transform="translate(0 246)">
        <g className="g-wave-slow"><path d={WAVE} fill="#4d4f2c" /><path d={WAVE} fill="#a5f3fc" style={{ ...fade, opacity: clean }} /></g>
      </g>
      <g transform="translate(0 254)">
        <g className="g-wave"><path d={WAVE} fill="url(#water-dirty)" /><path d={WAVE} fill="url(#water-clean)" style={{ ...fade, opacity: clean }} /></g>
      </g>
      <g stroke="#fff" strokeWidth={3} strokeLinecap="round" style={{ ...fade, opacity: 0.12 + clean * 0.4 }}>
        {[[70, 290], [250, 282], [180, 400], [300, 430], [60, 440]].map(([x, y], i) => (
          <path key={i} className="g-twinkle g-anim" style={{ animationDelay: `${i * 0.5}s` }} d={`M ${x} ${y} h 34 M ${x + 10} ${y + 7} h 18`} />
        ))}
      </g>

      {/* Juncos */}
      {[[14, 262, 1], [32, 268, 0.8], [384, 262, 1], [366, 270, 0.75]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className="g-sway g-anim-bottom" style={{ animationDelay: `${-i * 0.9}s` }}>
            <path d="M 0 22 Q -4 -20 2 -62" stroke={clean > 0.4 ? "#15803d" : "#5b5b33"} strokeWidth={4} fill="none" strokeLinecap="round" style={{ transition: "stroke 1.4s" }} />
            <path d="M 0 22 Q 14 -8 18 -34" stroke={clean > 0.4 ? "#22c55e" : "#6b6b3a"} strokeWidth={4} fill="none" strokeLinecap="round" style={{ transition: "stroke 1.4s" }} />
            <rect x={-3.5} y={-80} width={11} height={25} rx={5.5} fill="#92400e" />
          </g>
        </g>
      ))}

      {/* Burbujas turbias */}
      <g style={{ ...fade, opacity: 1 - clean }}>
        {[90, 160, 250, 320].map((x, i) => (
          <circle key={x} className="g-rise g-anim" style={{ animationDelay: `${i * 1.2}s` }} cx={x} cy={420} r={7 - (i % 2) * 2} fill="#a3a35c" fillOpacity={0.4} stroke="#d9d98a" strokeWidth={1.5} />
        ))}
      </g>

      <AnimatePresence>
        {TRASH.filter((t) => purity < t.gone).map((t) => (
          <motion.g key={`${t.x}-${t.y}`} initial={{ x: t.x, y: t.y + 40, opacity: 0, scale: t.s }} animate={{ x: t.x, y: t.y, opacity: 1, scale: t.s }} exit={{ y: t.y + 70, opacity: 0, rotate: 60, scale: t.s * 0.4 }} transition={{ duration: 0.9, ease: "easeInOut" }}>
            <g className="g-bob g-anim" style={{ animationDelay: `${-t.x / 60}s` }}>{t.art}</g>
            <ellipse cy={14} rx={24} ry={4} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={2} />
          </motion.g>
        ))}
        {LILIES.filter((l) => purity >= l.at).map((l) => (
          <motion.g key={`l-${l.x}`} initial={{ x: l.x, y: l.y, scale: 0 }} animate={{ x: l.x, y: l.y, scale: l.s }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 140, damping: 9, delay: 0.35 }}>
            <g className="g-float"><Lily color={l.color} /></g>
          </motion.g>
        ))}
      </AnimatePresence>

      {/* Vida que regresa */}
      {purity >= 60 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} transform="translate(90 190)">
          <g className="g-flutter">
            <path className="g-flap" style={{ transformOrigin: "100% 50%" }} d="M 0 0 C -20 -22 -26 2 -5 4 C -20 10 -10 20 0 6 Z" fill="#fb923c" stroke="#7c2d12" strokeWidth={1.8} />
            <path className="g-flap" style={{ transformOrigin: "0% 50%" }} d="M 0 0 C 20 -22 26 2 5 4 C 20 10 10 20 0 6 Z" fill="#fb923c" stroke="#7c2d12" strokeWidth={1.8} />
            <path d="M 0 -4 V 10" stroke="#431407" strokeWidth={3} strokeLinecap="round" />
          </g>
        </motion.g>
      )}
      {purity >= 75 && (
        <g transform="translate(262 272)">
          <g className="g-fish">
            <path d="M -16 0 Q 0 -13 17 0 Q 0 13 -16 0 Z M -14 0 L -27 -9 L -24 0 L -27 9 Z" fill="#fb923c" stroke="#9a3412" strokeWidth={2} strokeLinejoin="round" />
            <path d="M 3 -8 Q 7 0 3 8" stroke="#fff" strokeWidth={3} fill="none" /><circle cx={10} cy={-2} r={2} fill="#1c1917" />
          </g>
        </g>
      )}
    </svg>
  );
}

export default memo(Pond);
