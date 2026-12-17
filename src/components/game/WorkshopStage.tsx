import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionValue, useSpring, useTransform } from "motion/react";
import BinArt, { BIN_PALETTES } from "./BinArt";
import { Confetti } from "./Effects";
import "./game.css";

export type WorkshopAction = "uncap" | "rinse" | "crush" | "cap" | "fold_lid" | "sort" | "skip";

const INK = "#1e293b";
const CX = 150;
const BASE = 262;

interface Spec {
  h: number;
  half: number;
  /** [altura 0-1, ancho 0-1] de abajo hacia arriba */
  profile: [number, number][];
  label: [number, number];
  face: number;
  labelColor: string;
  labelText: string;
  dirt: string;
  fill: string;
  stroke: string;
  translucent: boolean;
}

const SPECS: Record<string, Spec> = {
  pet_bottle: {
    h: 150, half: 33, label: [0.1, 0.33], face: 0.5, labelColor: "#2563eb", labelText: "Pepito", dirt: "#78350f", fill: "#bae6fd", stroke: "#0369a1", translucent: true,
    profile: [[0, 0.8], [0.03, 0.95], [0.08, 1], [0.34, 1], [0.37, 0.95], [0.4, 1], [0.64, 1], [0.76, 0.86], [0.86, 0.5], [0.9, 0.36], [1, 0.36]],
  },
  glass_beer: {
    h: 118, half: 43, label: [0.1, 0.36], face: 0.56, labelColor: "#fff7ed", labelText: "Lupita", dirt: "#9f1239", fill: "#d1fae5", stroke: "#0f766e", translucent: true,
    profile: [[0, 0.82], [0.04, 0.96], [0.1, 1], [0.74, 1], [0.84, 0.9], [0.88, 0.8], [1, 0.8]],
  },
  tin_can: {
    h: 98, half: 42, label: [0.14, 0.4], face: 0.64, labelColor: "#0e7490", labelText: "Manolo", dirt: "#b45309", fill: "#e2e8f0", stroke: "#475569", translucent: false,
    profile: [[0, 0.96], [0.04, 1], [0.08, 0.96], [0.92, 0.96], [0.96, 1], [1, 1]],
  },
};

const heightAt = (s: Spec, c: number) => s.h * (1 - 0.5 * c);
const topY = (s: Spec, c: number) => BASE - heightAt(s, c);

function halfWidth(s: Spec, t: number, c: number) {
  const p = s.profile;
  let i = 1;
  while (i < p.length - 1 && p[i][0] < t) i++;
  const [t0, w0] = p[i - 1];
  const [t1, w1] = p[i];
  const k = t1 === t0 ? 1 : Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  const smooth = k * k * (3 - 2 * k);
  const width = (w0 + (w1 - w0) * smooth) * s.half * (1 + 0.24 * c);
  // Pliegues al aplastar: más marcados en el cuerpo que en el cuello
  const fold = t > 0.04 && t < 0.8 ? Math.abs(((t * 7) % 2) - 1) * 13 * c : 0;
  return width - fold;
}

/** Contorno (o franja entre t0 y t1) del envase, con c = cuánto está aplastado */
function shape(s: Spec, c: number, t0 = 0, t1 = 1, inset = 0) {
  const steps = Math.max(6, Math.round(44 * (t1 - t0)));
  const h = heightAt(s, c);
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    const w = Math.max(3, halfWidth(s, t, c) - inset);
    const y = (BASE - h * t).toFixed(1);
    right.push(`${(CX + w).toFixed(1)} ${y}`);
    left.unshift(`${(CX - w).toFixed(1)} ${y}`);
  }
  return `M ${right.join(" L ")} L ${left.join(" L ")} Z`;
}

const DIRT_SPOTS = [
  { x: -16, t: 0.24, r: 15, gone: 45 },
  { x: 18, t: 0.42, r: 12, gone: 60 },
  { x: -10, t: 0.66, r: 11, gone: 75 },
  { x: 14, t: 0.14, r: 14, gone: 88 },
  { x: -22, t: 0.46, r: 8, gone: 98 },
];

type Mood = "dirty" | "washing" | "squeezed" | "scared" | "clean" | "happy";

function Face({ mood, wide = 1 }: { mood: Mood; wide?: number }) {
  const ex = 13 * wide;
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none" stroke={INK} strokeWidth={3}>
      {mood === "washing" || mood === "happy" ? (
        <path d={`M ${-ex - 5} 1 q 5 -8 10 0 M ${ex - 5} 1 q 5 -8 10 0`} />
      ) : mood === "squeezed" ? (
        <path d={`M ${-ex - 5} -5 l 9 5 l -9 5 M ${ex + 5} -5 l -9 5 l 9 5`} />
      ) : (
        <>
          <g fill="#fff" strokeWidth={2.2}><circle cx={-ex} cy={0} r={6.5} /><circle cx={ex} cy={0} r={6.5} /></g>
          <g fill={INK} stroke="none">
            <circle cx={-ex} cy={mood === "dirty" ? 1.8 : 0} r={mood === "scared" ? 2.2 : 3.4} /><circle cx={ex} cy={mood === "dirty" ? 1.8 : 0} r={mood === "scared" ? 2.2 : 3.4} />
          </g>
          <g fill="#fff" stroke="none"><circle cx={-ex - 1.2} cy={-1.4} r={1.2} /><circle cx={ex - 1.2} cy={-1.4} r={1.2} /></g>
          {(mood === "dirty" || mood === "scared") && <path strokeWidth={2.4} d={`M ${-ex - 6} -9 l 9 -4 M ${ex + 6} -9 l -9 -4`} />}
        </>
      )}
      {mood === "dirty" ? (
        <path d="M -6 15 Q 0 9 6 15" />
      ) : mood === "scared" ? (
        <ellipse cx={0} cy={13} rx={3.5} ry={4.5} fill="#7f1d1d" strokeWidth={2.2} />
      ) : mood === "squeezed" ? (
        <path d="M -7 13 l 4 -3 l 3.5 3 l 3.5 -3 l 4 3" strokeWidth={2.4} />
      ) : mood === "happy" ? (
        <path d="M -8 9 Q 0 11 8 9 Q 6 19 0 19 Q -6 19 -8 9 Z" fill="#be123c" strokeWidth={2.2} />
      ) : (
        <path d="M -6 10 Q 0 16 6 10" />
      )}
      {mood !== "dirty" && mood !== "scared" && (
        <g fill="#fb7185" stroke="none" opacity={0.75}><ellipse cx={-ex - 7} cy={9} rx={4.5} ry={2.8} /><ellipse cx={ex + 7} cy={9} rx={4.5} ry={2.8} /></g>
      )}
    </g>
  );
}

const Star = ({ x, y, s, delay }: { x: number; y: number; s: number; delay: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className="g-twinkle g-anim" style={{ animationDelay: `${delay}s` }} d="M 0 -12 Q 2 -2 12 0 Q 2 2 0 12 Q -2 2 -12 0 Q -2 -2 0 -12 Z" fill="#fef08a" stroke="#f59e0b" strokeWidth={1.2} />
  </g>
);

function Kitchen() {
  return (
    <g>
      <defs>
        <linearGradient id="ws-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a7f3d0" /><stop offset="100%" stopColor="#ecfdf5" /></linearGradient>
        <linearGradient id="ws-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e0a96d" /><stop offset="100%" stopColor="#a86a34" /></linearGradient>
        <linearGradient id="ws-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#94a3b8" /><stop offset="45%" stopColor="#f8fafc" /><stop offset="100%" stopColor="#64748b" /></linearGradient>
        <linearGradient id="ws-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38bdf8" /><stop offset="100%" stopColor="#e0f2fe" /></linearGradient>
        <pattern id="ws-tiles" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M 34 0 H 0 V 34" fill="none" stroke="#fff" strokeWidth="2.5" opacity="0.75" /></pattern>
        <clipPath id="ws-window"><rect x={16} y={42} width={78} height={84} rx={8} /></clipPath>
      </defs>
      <rect width={300} height={340} fill="url(#ws-wall)" />
      <rect y={136} width={300} height={130} fill="url(#ws-tiles)" />
      {/* Ventana */}
      <g clipPath="url(#ws-window)">
        <rect x={16} y={42} width={78} height={84} fill="url(#ws-sky)" />
        <circle cx={76} cy={60} r={10} fill="#fde047" />
        <g transform="scale(0.5)"><path className="g-cloud" d="M 0 136 q -12 -2 -8 -13 q 4 -10 16 -5 q 8 -12 22 -4 q 14 -2 13 11 q 0 11 -12 11 Z" fill="#fff" /></g>
        <path d="M 16 116 Q 40 90 66 108 Q 82 96 94 106 V 126 H 16 Z" fill="#4ade80" />
      </g>
      <path d="M 16 50 q 0 -8 8 -8 h 62 q 8 0 8 8 v 68 q 0 8 -8 8 h -62 q -8 0 -8 -8 Z M 55 42 V 126 M 16 84 H 94" fill="none" stroke="#fff" strokeWidth={6} />
      <rect x={10} y={124} width={90} height={8} rx={3} fill="#fff" stroke="#cbd5e1" />
      <g transform="translate(34 124)">
        <g className="g-sway g-anim-bottom"><path d="M 0 -12 Q -15 -22 -12 -34 Q 0 -30 0 -12 Q 0 -32 13 -36 Q 16 -22 0 -12 Z" fill="#16a34a" stroke="#14532d" strokeWidth={1.5} /></g>
        <path d="M -9 -12 H 9 L 6 0 H -6 Z" fill="#f97316" stroke="#9a3412" strokeWidth={1.5} />
      </g>
      {/* Mesón y fregadero */}
      <rect y={254} width={300} height={86} fill="url(#ws-wood)" />
      <rect y={254} width={300} height={7} fill="#f3cfa0" />
      <path d="M 0 292 Q 70 286 150 293 T 300 290 M 0 318 Q 90 324 170 316 T 300 320" stroke="#8a5426" strokeWidth={2} fill="none" opacity={0.45} />
    </g>
  );
}

interface StageProps {
  itemId: string;
  action: WorkshopAction;
  clean: number;
  capped: boolean;
  crushed: boolean;
  crushClicks: number;
  folded: boolean;
  rinsing: boolean;
  /** El paso actual ya se completó */
  stepDone: boolean;
  onAction: () => void;
  onRinse: (active: boolean) => void;
}

export default function WorkshopStage(props: StageProps) {
  // La clave reinicia la escena solo al cambiar de envase
  return <Scene key={props.itemId} {...props} />;
}

function Scene({ itemId, action, clean, capped, crushed, crushClicks, folded, rinsing, stepDone, onAction, onRinse }: StageProps) {
  const spec = SPECS[itemId] || SPECS.pet_bottle;
  const isCan = itemId === "tin_can";
  const isJar = itemId === "glass_beer";
  const target = crushed ? 1 : crushClicks * 0.15;

  const crush: MotionValue<number> = useSpring(target, { stiffness: 420, damping: 13 });
  useEffect(() => { crush.set(target); }, [target, crush]);
  const body = useTransform(crush, (c) => shape(spec, c));
  const label = useTransform(crush, (c) => shape(spec, c, spec.label[0], spec.label[1], -0.5));
  const gleam = useTransform(crush, (c) => {
    const h = heightAt(spec, c);
    const x = CX - spec.half * (0.7 + 0.1 * c);
    return `M ${x} ${BASE - h * 0.42} Q ${x - 2} ${BASE - h * 0.55} ${x} ${BASE - h * 0.68}`;
  });
  const faceY = useTransform(crush, (c) => BASE - heightAt(spec, c) * spec.face);
  const labelY = useTransform(crush, (c) => BASE - heightAt(spec, c) * ((spec.label[0] + spec.label[1]) / 2) + 4);
  const labelOpacity = useTransform(crush, (c) => Math.max(0, 1 - c * 2));
  const mouthY = useTransform(crush, (c) => topY(spec, c));
  const mouthRx = useTransform(crush, (c) => halfWidth(spec, 1, c));

  const sorting = action === "sort";
  const sorted = sorting && stepDone;
  const washing = action === "rinse" && !stepDone;
  const impactY = topY(spec, target) + 2;
  const mood: Mood = sorting || (stepDone && clean >= 100) ? "happy" : action === "skip" && !stepDone ? "scared" : rinsing ? "washing" : crushClicks > 0 && !crushed ? "squeezed" : clean >= 100 ? "clean" : "dirty";

  const capHalf = isJar ? spec.half * 0.86 : spec.half * 0.42;
  const capTop = topY(spec, crushed ? 1 : 0);
  const capColor = isJar ? ["#fbbf24", "#d97706"] : ["#3b82f6", "#1d4ed8"];
  const capArt = (
    <>
            <path d={`M ${-capHalf} 5 V -9 Q ${-capHalf} -13 ${-capHalf + 4} -13 H ${capHalf - 4} Q ${capHalf} -13 ${capHalf} -9 V 5 Q 0 10 ${-capHalf} 5 Z`} fill={capColor[0]} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d={Array.from({ length: 5 }, (_, i) => `M ${(-0.66 + i * 0.33) * capHalf} -7 V 4`).join(" ")} stroke={capColor[1]} strokeWidth={2.5} strokeLinecap="round" />
    </>
  );
  const firstRender = useRef(true);
  useEffect(() => { firstRender.current = false; }, []);

  const hint = stepDone
    ? null
    : action === "uncap" ? { x: CX, y: capTop - 6 }
    : action === "cap" ? { x: 52, y: 262 }
    : action === "rinse" ? (rinsing ? null : { x: 236, y: 112 })
    : action === "crush" ? { x: CX + spec.half, y: topY(spec, target) + heightAt(spec, target) * 0.5 }
    : action === "fold_lid" ? { x: CX - 6, y: capTop - 24 }
    : sorting ? { x: 226, y: 196 }
    : null;

  const rinseHandlers = washing
    ? {
        onPointerDown: (e: React.PointerEvent) => { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); onRinse(true); },
        onPointerUp: () => onRinse(false),
        onPointerCancel: () => onRinse(false),
      }
    : {};
  const tappable = !stepDone && !washing && action !== "skip";

  return (
    <div className="relative w-full">
      <svg viewBox="0 0 300 340" className="block w-full h-auto select-none" style={{ touchAction: washing ? "none" : "manipulation" }} role="img" aria-label={`Taller: ${spec.labelText}, limpieza ${clean}%`}>
        <defs>
          <clipPath id="ws-body"><motion.path d={body} /></clipPath>
          <linearGradient id="ws-vol" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0f172a" stopOpacity="0.2" /><stop offset="28%" stopColor="#fff" stopOpacity="0.4" /><stop offset="60%" stopColor="#fff" stopOpacity="0" /><stop offset="100%" stopColor="#0f172a" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="ws-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#fff" stopOpacity="0" /><stop offset="50%" stopColor="#fff" stopOpacity="0.9" /><stop offset="100%" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <Kitchen />

        {/* Fregadero: se llena un poco al lavar */}
        <ellipse cx={CX} cy={268} rx={88} ry={17} fill="url(#ws-steel)" stroke="#475569" strokeWidth={3} />
        <ellipse cx={CX} cy={269} rx={77} ry={12} fill="#64748b" />
        <motion.ellipse cx={CX} cy={270} rx={74} ry={10.5} fill="#67e8f9" initial={false} animate={{ opacity: action === "rinse" && (rinsing || clean > 35) ? 0.9 : 0 }} transition={{ duration: 0.6 }} />

        {/* Grifo */}
        <g>
          <path d="M 236 258 V 96 Q 236 44 193 44 Q 150 44 150 74" fill="none" stroke={INK} strokeWidth={21} />
          <path d="M 236 258 V 96 Q 236 44 193 44 Q 150 44 150 74" fill="none" stroke="#cbd5e1" strokeWidth={15} />
          <path d="M 232 256 V 96 Q 232 48 193 48 Q 154 48 154 74" fill="none" stroke="#fff" strokeWidth={3.5} opacity={0.9} />
          <rect x={137} y={70} width={26} height={10} rx={3} fill="#94a3b8" stroke={INK} strokeWidth={3} />
          <rect x={220} y={250} width={32} height={10} rx={4} fill="#94a3b8" stroke={INK} strokeWidth={3} />
          <motion.g initial={false} animate={{ rotate: rinsing ? 90 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 13 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <rect x={212} y={105} width={48} height={14} rx={7} fill="#ef4444" stroke={INK} strokeWidth={3} />
            <rect x={229} y={88} width={14} height={48} rx={7} fill="#ef4444" stroke={INK} strokeWidth={3} />
            <circle cx={236} cy={112} r={9} fill="#fecaca" stroke={INK} strokeWidth={3} />
          </motion.g>
        </g>

        {/* Olor cuando está sucio */}
        {clean < 60 && !rinsing && (
          <g stroke="#65a30d" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7}>
            {[-1, 1].map((d) => (
              <path key={d} className="g-rise" style={{ animationDelay: `${d * 1.1 + 1.2}s` }} d={`M ${CX + d * (spec.half + 16)} 214 q 6 -8 0 -16 t 0 -16`} />
            ))}
          </g>
        )}

        {/* Envase */}
        <motion.g
          initial={{ y: -240, rotate: -12, x: 0, scale: 1 }}
          animate={
            sorted
              ? { x: [-52, 12, 74], y: [0, -118, -70], rotate: [0, 120, 260], scale: [1, 0.85, 0.12], opacity: [1, 1, 0] }
              : { x: sorting ? -52 : 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
          }
          transition={sorted ? { duration: 0.85, times: [0, 0.5, 1], ease: ["easeOut", "easeIn"], opacity: { duration: 0.1, delay: 0.8 } } : { type: "spring", stiffness: 170, damping: 15 }}
        >
          <motion.g
            key={`golpe-${crushClicks}-${crushed}`}
            animate={crushClicks > 0 || crushed ? { x: [0, -5, 5, -3, 3, 0] } : action === "skip" && !stepDone ? { x: [0, -2, 2, -2, 2, 0] } : {}}
            transition={{ duration: 0.3, repeat: action === "skip" && !stepDone ? Infinity : 0 }}
            onClick={tappable && (action === "crush" || action === "uncap" || action === "fold_lid") ? onAction : undefined}
            {...rinseHandlers}
            style={{ cursor: stepDone ? "default" : "pointer" }}
          >
            <ellipse cx={CX} cy={BASE + 3} rx={spec.half * 1.15} ry={6} fill="#0f172a" opacity={0.25} />
            <motion.path d={body} fill={spec.fill} fillOpacity={spec.translucent ? 0.78 : 1} />

            <g clipPath="url(#ws-body)">
              {/* Restos en el fondo y manchas que resbalan al lavar */}
              {clean < 100 && <motion.rect x={CX - 70} width={140} height={60} fill={spec.dirt} initial={false} animate={{ y: BASE - 34 + clean * 0.5, opacity: clean >= 95 ? 0 : 0.65 }} transition={{ duration: 0.3 }} />}
              {DIRT_SPOTS.map((d, i) => (
                <motion.g key={i} initial={false} animate={{ opacity: clean < d.gone ? 0.82 : 0, y: clean < d.gone ? Math.max(0, clean - d.gone + 40) * 0.25 : 34 }} transition={{ duration: 0.45 }}>
                  <path transform={`translate(${CX + d.x * (spec.half / 33)} ${BASE - spec.h * d.t}) scale(${d.r / 14})`} d="M -14 0 Q -15 -12 -3 -11 Q 8 -16 13 -5 Q 18 6 8 9 Q 8 19 4 19 Q 0 19 0 10 Q -12 12 -14 0 Z" fill={spec.dirt} />
                </motion.g>
              ))}
              {/* Agua corriendo por el envase */}
              <AnimatePresence>
                {rinsing && (
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} fill="none" strokeLinecap="round">
                    {[-0.7, -0.3, 0.2, 0.65].map((k, i) => (
                      <path key={k} className="g-flow" d={`M ${CX + k * spec.half * 0.6} ${impactY} Q ${CX + k * spec.half * 1.2} ${impactY + 40} ${CX + k * spec.half} ${BASE}`} stroke={i % 2 ? "#e0f2fe" : "#38bdf8"} strokeWidth={7} strokeDasharray="22 14" opacity={0.75} />
                    ))}
                  </motion.g>
                )}
              </AnimatePresence>
              <motion.path d={body} fill="url(#ws-vol)" />
            </g>

            <motion.path d={label} fill={spec.labelColor} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
            <motion.text x={CX} y={labelY} fontSize={13} fontWeight={900} textAnchor="middle" fill={isJar ? "#be123c" : "#fff"} style={{ fontFamily: "var(--font-display)", opacity: labelOpacity }}>{spec.labelText}</motion.text>
            <motion.path d={body} fill="none" stroke={spec.stroke} strokeWidth={4} strokeLinejoin="round" />
            <motion.path d={gleam} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={clean >= 60 ? 0.9 : 0.35} />
            <motion.ellipse cx={CX} cy={mouthY} rx={mouthRx} ry={isCan ? 8 : isJar ? 6.5 : 3.5} fill={isCan ? "#334155" : "#f0f9ff"} stroke={spec.stroke} strokeWidth={3} />
            <motion.g style={{ x: CX, y: faceY }}><Face mood={mood} wide={isCan || isJar ? 1.15 : 1} /></motion.g>

            {!isCan && capped && sorting && <g transform={`translate(${CX} ${capTop})`}>{capArt}</g>}

            {/* Tapa filosa de la lata */}
            {isCan && (
              <motion.g style={{ x: CX + spec.half * 0.96, y: mouthY }}>
                <motion.g initial={false} animate={folded ? { rotate: [58, 70, 0], scale: [1, 1, 0.82], y: [0, 0, 3] } : { rotate: 58, scale: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeInOut" }} style={{ originX: 1, originY: 0.5 }}>
                  <ellipse cx={-38} cy={0} rx={38} ry={7.5} fill="url(#ws-steel)" stroke={INK} strokeWidth={2.5} strokeDasharray={folded ? undefined : "5 2.5"} />
                  <ellipse cx={-38} cy={0} rx={24} ry={4} fill="none" stroke="#64748b" strokeWidth={1.5} />
                </motion.g>
              </motion.g>
            )}

            {/* Brillo al quedar limpio */}
            <g clipPath="url(#ws-body)">
              {clean >= 100 && !sorting && (
                <motion.g initial={{ x: -130 }} animate={{ x: 150 }} transition={{ duration: 0.9, ease: "easeInOut", delay: 0.1, repeat: Infinity, repeatDelay: 2.8 }}>
                  <rect x={CX - 20} y={80} width={34} height={200} transform={`rotate(18 ${CX} 180)`} fill="url(#ws-sheen)" />
                </motion.g>
              )}
            </g>
            {clean >= 100 && !sorting && (
              <>
                <Star x={CX - spec.half - 12} y={impactY + 30} s={1} delay={0} /><Star x={CX + spec.half + 14} y={impactY + 52} s={0.8} delay={0.8} /><Star x={CX + spec.half + 4} y={impactY + 4} s={1.15} delay={1.5} />
              </>
            )}
          </motion.g>
        </motion.g>

        {/* Tapa rosca */}
        {!isCan && !(capped && sorting) && (
          <motion.g
            initial={{ x: capped ? CX : 52, y: -120, rotate: 0, scaleX: 1 }}
            animate={
              sorted && isJar && !capped
                ? { x: [52, 150, 226], y: [262, 70, 160], rotate: [-14, 200, 380], scaleX: 1, opacity: [1, 1, 0] }
                : capped
                    ? firstRender.current || action === "uncap"
                      ? { x: CX, y: capTop, rotate: 0, scaleX: 1, opacity: 1 }
                      : { x: CX, y: [null, capTop - 46, capTop - 14, capTop] as any, rotate: 0, scaleX: [1, 1, 0.5, 1, 0.5, 1], opacity: 1 }
                    : { x: [null, CX, CX, 52] as any, y: [null, capTop - 20, capTop - 46, 262], rotate: [0, 0, 0, -14], scaleX: [1, 0.5, 1, 0.5, 1], opacity: 1 }
            }
            transition={sorted ? { duration: 0.8, delay: 0.18 } : sorting || firstRender.current ? { type: "spring", stiffness: 170, damping: 15 } : { duration: 0.8, ease: "easeInOut" }}
            onClick={tappable && (action === "uncap" || action === "cap") ? onAction : undefined}
            style={{ cursor: tappable ? "pointer" : "default" }}
          >
            {capArt}
          </motion.g>
        )}

        {/* Chorro, salpicaduras y espuma */}
        <AnimatePresence>
          {rinsing && (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} style={{ pointerEvents: "none" }}>
              <path d={`M ${CX} 80 V ${impactY}`} stroke="#38bdf8" strokeWidth={15} strokeLinecap="round" opacity={0.85} />
              <path className="g-flow" d={`M ${CX - 3} 82 V ${impactY}`} stroke="#e0f2fe" strokeWidth={5} strokeDasharray="20 16" strokeLinecap="round" />
              {[[-34, -24], [-22, -38], [20, -38], [36, -22], [-44, -6], [44, -8]].map(([dx, dy], i) => (
                <circle key={i} className="g-splash" cx={CX} cy={impactY} r={4.5} fill="#7dd3fc" stroke="#0284c7" strokeWidth={1} style={{ ["--dx" as any]: `${dx}px`, ["--dy" as any]: `${dy}px`, animationDelay: `${i * 0.08}s` }} />
              ))}
            </motion.g>
          )}
        </AnimatePresence>
        {action === "rinse" && (rinsing || clean > 40) && !stepDone && (
          <g style={{ pointerEvents: "none" }}>
            {[[-58, 264, 9], [-42, 270, 12], [-20, 274, 9], [12, 274, 12], [36, 270, 10], [56, 265, 8]].map(([x, y, r], i) => (
              <motion.circle key={i} cx={CX + x} cy={y} r={r} fill="#fff" fillOpacity={0.9} stroke="#bae6fd" strokeWidth={1.5} initial={{ scale: 0 }} animate={{ scale: rinsing ? [1, 1.18, 1] : 1 }} transition={{ duration: 0.5, repeat: rinsing ? Infinity : 0, delay: i * 0.06 }} style={{ transformBox: "fill-box", transformOrigin: "center" }} />
            ))}
            {[-30, 4, 32].map((x, i) => <circle key={x} className="g-rise g-anim" style={{ animationDelay: `${i * 0.7}s`, animationDuration: "2.4s" }} cx={CX + x} cy={236} r={6 - i} fill="#e0f2fe" fillOpacity={0.7} stroke="#7dd3fc" strokeWidth={1.5} />)}
          </g>
        )}

        {/* Golpe al aplastar */}
        {action === "crush" && crushClicks > 0 && (
          <motion.g key={`crac-${crushClicks}-${crushed}`} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.55, delay: 0.1 }} style={{ pointerEvents: "none" }}>
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2 + 0.3;
              const y = (BASE + impactY) / 2;
              return <motion.line key={i} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.16 }} x1={CX + Math.cos(a) * 58} y1={y + Math.sin(a) * 52} x2={CX + Math.cos(a) * 80} y2={y + Math.sin(a) * 72} stroke="#f59e0b" strokeWidth={5} strokeLinecap="round" />;
            })}
            <motion.text x={CX + (crushClicks % 2 ? 62 : -62)} textAnchor="middle" initial={{ y: 170, scale: 0.4 }} animate={{ y: 140, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 12 }} fontSize={22} fontWeight={900} fill="#f97316" stroke="#fff" strokeWidth={5} paintOrder="stroke">¡CRAC!</motion.text>
          </motion.g>
        )}

        {/* El vidrio no se aplasta */}
        {action === "skip" && (
          <motion.g initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <circle cx={56} cy={194} r={31} fill="#fff" stroke="#dc2626" strokeWidth={7} />
            <g transform="translate(57 198) rotate(32)" stroke={INK} strokeWidth={2.5} strokeLinejoin="round"><rect x={-4} y={-10} width={8} height={34} rx={3} fill="#d97706" /><rect x={-17} y={-22} width={34} height={15} rx={3} fill="#94a3b8" /></g>
            <path d="M 34 172 L 78 216" stroke="#dc2626" strokeWidth={7} />
          </motion.g>
        )}

        {/* Tacho para depositar */}
        <AnimatePresence>
          {sorting && (
            <motion.g initial={{ x: 320, y: 138 }} animate={{ x: 168, y: 138 }} exit={{ x: 320 }} transition={{ type: "spring", stiffness: 130, damping: 15 }} onClick={tappable ? onAction : undefined} style={{ cursor: "pointer" }}>
              <g transform="scale(1.18)"><SortBin itemId={itemId} done={sorted} /></g>
            </motion.g>
          )}
        </AnimatePresence>

        {/* Pista de dónde tocar */}
        {hint && (
          <g style={{ pointerEvents: "none" }} transform={`translate(${hint.x} ${hint.y})`}>
            <circle className="g-pulse-ring" r={27} fill="none" stroke="#f59e0b" strokeWidth={5} />
            <g className="g-tap"><text x={6} y={42} fontSize={32} textAnchor="middle">👆</text></g>
          </g>
        )}
      </svg>
      {sorted && <DelayedConfetti />}
    </div>
  );
}

function SortBin({ itemId, done }: { itemId: string; done: boolean }) {
  const glassMetal = itemId !== "pet_bottle";
  return (
    <BinArt
      palette={BIN_PALETTES[glassMetal ? "glass_metal" : "plastic"]}
      icon={itemId === "tin_can" ? "🥫" : glassMetal ? "🫙" : "🥤"}
      mood={useLater(done, 950) ? "gulp" : "open"}
    />
  );
}

function DelayedConfetti() {
  return useLater(true, 950) ? <div className="absolute left-[75%] top-[48%]"><Confetti count={30} spread={130} /></div> : null;
}

/** Devuelve true `ms` después de que `active` pase a true */
function useLater(active: boolean, ms: number) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!active) { setReady(false); return; }
    const t = setTimeout(() => setReady(true), ms);
    return () => clearTimeout(t);
  }, [active, ms]);
  return ready;
}
