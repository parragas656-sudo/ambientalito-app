import { motion, MotionValue } from "motion/react";
import "./game.css";

export type FrogState = "normal" | "hungry" | "eating" | "sad_error" | "love" | "excited";

const INK = "#12351f";

const BODY_MOTION: Record<FrogState, any> = {
  normal: { y: 0, rotate: 0, scaleX: 1, scaleY: 1, transition: { type: "spring", stiffness: 220, damping: 14 } },
  hungry: { y: -6, rotate: 0, scaleX: 0.97, scaleY: 1.06, transition: { type: "spring", stiffness: 260, damping: 11 } },
  eating: { y: [0, 6, 0, 4, 0], scaleX: [1, 1.1, 0.97, 1.06, 1], scaleY: [1, 0.9, 1.04, 0.95, 1], rotate: 0, transition: { duration: 0.65 } },
  sad_error: { x: [0, -9, 9, -7, 7, -3, 0], y: 5, scaleX: 1.03, scaleY: 0.94, rotate: 0, transition: { duration: 0.55 } },
  love: { y: [0, -26, 0, -10, 0], scaleX: [1, 0.94, 1.08, 0.98, 1], scaleY: [1, 1.08, 0.9, 1.03, 1], rotate: 0, transition: { duration: 0.95, ease: "easeInOut" } },
  excited: { y: [0, -46, 0, -30, 0], rotate: [0, -7, 0, 7, 0], scaleX: [1, 0.92, 1.1, 0.95, 1], scaleY: [1, 1.1, 0.87, 1.06, 1], transition: { duration: 1.15, ease: "easeInOut" } },
};

function Eye({ cx, state, gazeX, gazeY }: { cx: number; state: FrogState; gazeX: MotionValue<number>; gazeY: MotionValue<number> }) {
  const happy = state === "eating";
  return (
    <g>
      <circle cx={cx} cy={54} r={28} fill="url(#frog-skin)" stroke={INK} strokeWidth={4} />
      {happy ? (
        <path d={`M ${cx - 14} 60 Q ${cx} 40 ${cx + 14} 60`} fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
      ) : (
        <>
          <circle cx={cx} cy={54} r={19.5} fill="#fff" stroke={INK} strokeWidth={3} />
          {state === "love" ? (
            <motion.path
              d={`M ${cx} 66 C ${cx - 22} 51 ${cx - 9} 38 ${cx} 48 C ${cx + 9} 38 ${cx + 22} 51 ${cx} 66 Z`}
              fill="#f43f5e"
              className="g-anim"
              animate={{ scale: [0.8, 1.12, 0.9, 1.08, 1] }}
              transition={{ duration: 0.9 }}
            />
          ) : state === "excited" ? (
            <motion.path
              d={`M ${cx} 39 l 4.6 9.6 10.4 1.4 -7.6 7.2 1.9 10.3 -9.3 -5 -9.3 5 1.9 -10.3 -7.6 -7.2 10.4 -1.4 Z`}
              fill="#fbbf24"
              stroke="#b45309"
              strokeWidth={1.5}
              className="g-anim"
              animate={{ rotate: [0, 72], scale: [0.8, 1.1, 1] }}
              transition={{ duration: 0.9 }}
            />
          ) : (
            <motion.g style={{ x: gazeX, y: gazeY }}>
              <circle cx={cx} cy={55} r={state === "hungry" ? 12.5 : 10.5} fill="#0f172a" />
              <circle cx={cx - 4} cy={50.5} r={4} fill="#fff" />
              <circle cx={cx + 4} cy={59} r={1.8} fill="#fff" opacity={0.8} />
            </motion.g>
          )}
          {state === "sad_error" && (
            <path d={cx < 110 ? `M ${cx - 22} 46 Q ${cx} 30 ${cx + 22} 36 L ${cx + 22} 28 L ${cx - 22} 28 Z` : `M ${cx + 22} 46 Q ${cx} 30 ${cx - 22} 36 L ${cx - 22} 28 L ${cx + 22} 28 Z`} fill="#22a14f" />
          )}
          {(state === "normal" || state === "hungry") && <circle cx={cx} cy={54} r={21} fill="#34c463" className="g-blink" />}
        </>
      )}
    </g>
  );
}

function Mouth({ state, over }: { state: FrogState; over: boolean }) {
  switch (state) {
    case "hungry":
      return (
        <motion.g animate={{ scaleY: over ? 1.35 : 1, scaleX: over ? 1.15 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="g-anim">
          <path d="M 74 100 Q 110 92 146 100 Q 150 140 110 142 Q 70 140 74 100 Z" fill="#7f1d1d" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 86 130 Q 110 112 134 130 Q 124 140 110 140 Q 96 140 86 130 Z" fill="#fb7185" />
        </motion.g>
      );
    case "eating":
      return (
        <g className="g-chew">
          <ellipse cx={110} cy={116} rx={24} ry={13} fill="#7f1d1d" stroke={INK} strokeWidth={4} />
          <ellipse cx={110} cy={123} rx={13} ry={5} fill="#fb7185" />
        </g>
      );
    case "sad_error":
      return <path d="M 88 122 Q 110 104 132 122" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    case "love":
    case "excited":
      return (
        <g>
          <path d="M 76 102 Q 110 112 144 102 Q 138 136 110 136 Q 82 136 76 102 Z" fill="#7f1d1d" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 92 128 Q 110 115 128 128 Q 120 135 110 135 Q 100 135 92 128 Z" fill="#fb7185" />
        </g>
      );
    default:
      return <path d="M 80 104 Q 110 126 140 104" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
  }
}

interface FrogProps {
  state: FrogState;
  /** El residuo está justo encima: abre más la boca */
  over?: boolean;
  crown?: boolean;
  gazeX: MotionValue<number>;
  gazeY: MotionValue<number>;
}

export default function Frog({ state, over = false, crown = false, gazeX, gazeY }: FrogProps) {
  return (
    <svg viewBox="0 -44 220 250" className="w-full h-full overflow-visible" role="img" aria-label="Ambientalito, la ranita">
      <defs>
        <radialGradient id="frog-skin" cx="38%" cy="22%" r="85%">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="45%" stopColor="#34c463" />
          <stop offset="100%" stopColor="#15803d" />
        </radialGradient>
        <linearGradient id="frog-belly" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f7fee7" />
          <stop offset="100%" stopColor="#bbf7d0" />
        </linearGradient>
        <linearGradient id="frog-pad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
      </defs>

      {/* Hoja de nenúfar */}
      <g className="g-float">
        <ellipse cx={110} cy={194} rx={112} ry={15} fill="#0f172a" opacity={0.22} />
        <path d="M 2 184 A 108 17 0 1 0 218 184 A 108 17 0 0 0 128 168 L 112 182 L 92 168 A 108 17 0 0 0 2 184 Z" fill="url(#frog-pad)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 112 183 L 30 180 M 112 183 L 60 195 M 112 183 L 164 195 M 112 183 L 192 180" stroke="#166534" strokeWidth={2} opacity={0.55} strokeLinecap="round" />
      </g>

      <motion.g animate={state} variants={BODY_MOTION} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <g className={state === "normal" ? "g-breathe" : undefined}>
          {/* Patas traseras */}
          <ellipse cx={44} cy={158} rx={30} ry={23} fill="#1f9d4b" stroke={INK} strokeWidth={4} />
          <ellipse cx={176} cy={158} rx={30} ry={23} fill="#1f9d4b" stroke={INK} strokeWidth={4} />
          {[38, 182].map((x) => (
            <path key={x} d={`M ${x - 24} 180 q 4 -10 12 -5 q 4 -10 12 -1 q 8 -9 12 1 q 9 -4 12 5 Z`} fill="#4ade80" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          ))}
          {/* Cuerpo */}
          <path d="M 52 132 C 44 172 72 184 110 184 C 148 184 176 172 168 132 Z" fill="url(#frog-skin)" stroke={INK} strokeWidth={4} />
          <ellipse cx={110} cy={160} rx={37} ry={21} fill="url(#frog-belly)" />
          {/* Cabeza */}
          <Eye cx={66} state={state} gazeX={gazeX} gazeY={gazeY} />
          <Eye cx={154} state={state} gazeX={gazeX} gazeY={gazeY} />
          <path d="M 30 104 C 30 70 66 66 110 66 C 154 66 190 70 190 104 C 190 138 152 148 110 148 C 68 148 30 138 30 104 Z" fill="url(#frog-skin)" stroke={INK} strokeWidth={4} />
          <path d="M 46 86 Q 70 72 104 72" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.35} />
          <g fill="#15803d" opacity={0.45}>
            <ellipse cx={98} cy={78} rx={5} ry={3.4} />
            <ellipse cx={118} cy={75} rx={3.6} ry={2.6} />
            <ellipse cx={129} cy={81} rx={4.4} ry={3} />
          </g>
          <circle cx={104} cy={91} r={2} fill={INK} />
          <circle cx={116} cy={91} r={2} fill={INK} />
          <motion.g animate={{ scale: state === "eating" ? 1.45 : state === "love" || state === "excited" ? 1.2 : 1, opacity: state === "sad_error" ? 0.25 : 0.75 }}>
            <ellipse cx={52} cy={110} rx={12} ry={8} fill="#fb7185" />
            <ellipse cx={168} cy={110} rx={12} ry={8} fill="#fb7185" />
          </motion.g>
          <g id="frog-mouth"><Mouth state={state} over={over} /></g>
          {/* Manos */}
          {[76, 144].map((x, i) => (
            <motion.path
              key={x}
              d={`M ${x - 13} 176 q -2 -20 12 -24 q 15 3 14 24 q -6 7 -13 3 q -8 4 -13 -3 Z`}
              fill="#4ade80"
              stroke={INK}
              strokeWidth={3.5}
              strokeLinejoin="round"
              animate={state === "love" || state === "excited" ? { y: -34, rotate: i ? 22 : -22 } : { y: 0, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 10 }}
              className="g-anim-bottom"
            />
          ))}
          {state === "sad_error" && (
            <g fill="#38bdf8" stroke="#0369a1" strokeWidth={1.5}>
              <path className="g-tear" d="M 52 80 q -7 11 0 14 q 7 -3 0 -14 Z" />
              <path className="g-tear" style={{ animationDelay: "0.45s" }} d="M 168 80 q -7 11 0 14 q 7 -3 0 -14 Z" />
            </g>
          )}
          {/* Trébol o corona */}
          {crown ? (
            <motion.g initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 180, damping: 9 }}>
              <path d="M 78 64 L 74 30 L 94 46 L 110 22 L 126 46 L 146 30 L 142 64 Q 110 74 78 64 Z" fill="#fbbf24" stroke="#92400e" strokeWidth={4} strokeLinejoin="round" />
              <circle cx={110} cy={54} r={5} fill="#f43f5e" /><circle cx={91} cy={55} r={3.6} fill="#38bdf8" /><circle cx={129} cy={55} r={3.6} fill="#38bdf8" />
            </motion.g>
          ) : (
            <g className="g-sway" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
              <path d="M 110 68 Q 104 46 110 26" stroke="#15803d" strokeWidth={5} fill="none" strokeLinecap="round" />
              {[45, 135, 225, 315].map((a) => (
                <path key={a} transform={`translate(110 16) rotate(${a})`} d="M 0 0 C -16 -6 -13 -24 0 -17 C 13 -24 16 -6 0 0 Z" fill="#22c55e" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
              ))}
              <circle cx={110} cy={16} r={2.6} fill="#bbf7d0" />
            </g>
          )}
        </g>
      </motion.g>

      {/* Corazones al acertar o acariciarla */}
      {(state === "love" || state === "excited") && [0, 1, 2, 3, 4].map((i) => (
        <motion.path
          key={i}
          d="M 0 8 C -15 -3 -6 -13 0 -5 C 6 -13 15 -3 0 8 Z"
          fill={i % 2 ? "#fb7185" : "#f43f5e"}
          initial={{ x: 110, y: 60, opacity: 0, scale: 0.3 }}
          animate={{ x: 110 + (i - 2) * 44, y: [60, -20 - (i % 2) * 22], opacity: [0, 1, 0], scale: [0.4, 1.35, 1], rotate: (i - 2) * 14 }}
          transition={{ duration: 1.25, delay: 0.1 + i * 0.07, ease: "easeOut" }}
        />
      ))}
    </svg>
  );
}
