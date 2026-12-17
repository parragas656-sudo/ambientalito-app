import React from "react";

const INK = "#0f172a";
const L = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export type ArtKind =
  | "jugClean" | "jugDirty" | "funda" | "corbatin" | "leaves" | "stalk" | "pet" | "can" | "box" | "battery"
  | "glass" | "nursery" | "manure" | "husk" | "scraps" | "pile" | "mulch" | "biol" | "worms"
  | "drone" | "binBlue" | "binWhite" | "binGray" | "acopio" | "plastic";

const Bin = ({ body, shade }: { body: string; shade: string }) => (
  <>
    <path d="M16 22h32l-3 33a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4Z" fill={body} {...L} />
    <path d="M40 24h6l-3 31a3 3 0 0 1-3 2h-4Z" fill={shade} />
    <rect x="12" y="14" width="40" height="8" rx="3" fill={shade} {...L} /><path d="M27 14q0-6 5-6t5 6" fill="none" {...L} />
    <path d="M27 36l5-7 5 7M27 48h10M24 44l-2-5M40 44l2-5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
  </>
);

const SHAPES: Record<ArtKind, React.ReactNode> = {
  jugClean: (
    <>
      <path d="M22 20h20l6 8v26a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V28Z" fill="#f1f5f9" {...L} /><rect x="26" y="11" width="12" height="9" rx="2" fill="#f1f5f9" {...L} />
      <rect x="21" y="32" width="22" height="11" rx="2" fill="#fb923c" /><g fill={INK}><circle cx="22" cy="51" r="2.2" /><circle cx="32" cy="52" r="2.2" /><circle cx="42" cy="51" r="2.2" /><circle cx="44" cy="30" r="2" /></g>
      <path d="m46 6 1.6 4.2L52 12l-4.4 1.8L46 18l-1.6-4.2L40 12l4.4-1.8Z" fill="#7dd3fc" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
    </>
  ),
  jugDirty: (
    <>
      <path d="M22 20h20l6 8v26a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V28Z" fill="#e2d9b8" {...L} /><path d="M17.4 46h29.2v8a3 3 0 0 1-3 3H20.4a3 3 0 0 1-3-3Z" fill="#84a03b" />
      <rect x="26" y="13" width="12" height="7" fill="#e2d9b8" {...L} /><rect x="24" y="6" width="16" height="8" rx="2" fill="#dc2626" {...L} />
      <rect x="21" y="29" width="22" height="13" rx="2" fill="#fde047" stroke={INK} strokeWidth="1.6" /><path d="M32 31l5 9H27Z" fill={INK} /><path d="M32 34v3" stroke="#fde047" strokeWidth="1.6" />
      <path d="M45 22q5 7 0 9-5-2 0-9Z" fill="#84a03b" stroke={INK} strokeWidth="1.8" />
    </>
  ),
  funda: (
    <>
      <path d="M22 12q10 5 20 0l5 34q1 10-4 11-5-4-11 0-6-4-11 0-5-1-4-11Z" fill="#60a5fa" fillOpacity=".9" {...L} /><path d="M25 8h14l3 5H22Z" fill="#93c5fd" {...L} />
      <path d="M27 20l-2 26M38 22l2 22M32 18v30" stroke="#dbeafe" strokeWidth="2.4" strokeLinecap="round" /><g fill={INK} opacity=".5"><circle cx="29" cy="28" r="1.5" /><circle cx="36" cy="34" r="1.5" /><circle cx="29" cy="42" r="1.5" /></g>
    </>
  ),
  corbatin: (
    <>
      <path d="M12 40q-2-18 14-18t14 12-12 10-6-12 14-12 18 14" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" /><path d="M12 40q-2-18 14-18t14 12-12 10-6-12 14-12 18 14" fill="none" stroke="#f472b6" strokeWidth="5.5" strokeLinecap="round" />
    </>
  ),
  leaves: (
    <>
      <path d="M8 50q6-20 24-22 20 2 24 22-24 10-48 0Z" fill="#a16207" {...L} />
      <path d="M14 42q4-14 18-12-2 14-18 12ZM32 34q8-14 20-6-6 14-20 6ZM24 50q8-12 20-4-8 12-20 4Z" fill="#d9a441" {...L} /><path d="M16 41l12-8M35 33l12-4M27 49l13-3" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  stalk: (
    <>
      <path d="M24 8q14 2 12 18t4 28q-8 6-16 0 2-14-2-26t2-20Z" fill="#84cc16" {...L} /><path d="M27 18h8M26 28h10M27 38h10M28 47h10" stroke="#3f6212" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  pet: (
    <>
      <path d="M27 12h10v6q8 5 8 14v22a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V32q0-9 8-14Z" fill="#bae6fd" {...L} /><rect x="26" y="6" width="12" height="7" rx="2" fill="#2563eb" {...L} />
      <rect x="19" y="34" width="26" height="11" fill="#38bdf8" /><path d="M24 25v26" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
    </>
  ),
  can: (
    <>
      <path d="M17 16v34q15 9 30 0V16Z" fill="#cbd5e1" {...L} /><path d="M17 26q15 8 30 0v14q-15 8-30 0Z" fill="#ef4444" /><ellipse cx="32" cy="16" rx="15" ry="5.5" fill="#f1f5f9" {...L} /><path d="M23 22v30" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
    </>
  ),
  box: (
    <>
      <path d="M10 26l22-8 22 8v24l-22 9-22-9Z" fill="#c98a4b" {...L} /><path d="M10 26l22 8 22-8M32 34v25" fill="none" {...L} /><path d="M10 26 4 18l22-8 6 8M54 26l6-8-22-8-6 8" fill="#e0a76a" {...L} />
    </>
  ),
  battery: (
    <>
      <rect x="20" y="14" width="24" height="44" rx="4" fill="#1f2937" {...L} /><rect x="27" y="7" width="10" height="7" rx="2" fill="#cbd5e1" {...L} /><rect x="21.5" y="36" width="21" height="20" rx="2" fill="#f59e0b" /><path d="M32 20v8M28 24h8M28 47h8" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  glass: (
    <>
      <path d="M20 20h24q3 4 3 9v24a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V29q0-5 3-9Z" fill="#a7f3d0" fillOpacity=".85" {...L} /><rect x="19" y="11" width="26" height="9" rx="2" fill="#facc15" {...L} /><path d="M24 28v22" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  nursery: (
    <>
      <path d="M18 28h28l-3 28H21Z" fill="#334155" {...L} /><path d="M18 28q14 6 28 0-14-7-28 0Z" fill="#78350f" {...L} /><path d="M32 27V14M32 18q-10 0-12-9 11-1 12 9ZM32 15q8 1 12-8-11-2-12 8Z" fill="#4ade80" {...L} /><path d="M26 38v12M33 39v12" stroke="#64748b" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  manure: (
    <>
      <path d="M8 52q0-9 10-10-1-9 9-10 0-9 8-14 1 8 6 12t3 9q12 1 12 13-24 8-48 0Z" fill="#7c4a21" {...L} /><path d="M20 44q12 5 24 0M27 33q7 3 13 0" fill="none" stroke="#4a2b12" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  husk: (
    <>
      <path d="M8 36q4-20 26-22 20 0 22 14-4 22-26 24Q10 52 8 36Z" fill="#b45309" {...L} /><path d="M14 36q6-14 22-15 12 0 14 8-5 14-21 16-14 1-15-9Z" fill="#fef3c7" {...L} /><path d="M20 36q6-8 17-9 8 0 8 4" fill="none" stroke="#d6b98c" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  scraps: (
    <>
      <path d="M8 42q16 18 48 0-2 16-24 16T8 42Z" fill="#fde047" {...L} /><path d="M14 40q-2-18 12-22 2 14-12 22Z" fill="#4ade80" {...L} /><circle cx="38" cy="32" r="11" fill="#ef4444" {...L} /><path d="M38 22q1-6 6-8" fill="none" {...L} /><path d="M33 30q2-4 5-4" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </>
  ),
  pile: (
    <>
      <path d="M6 54q6-32 26-34 20 2 26 34-26 8-52 0Z" fill="#5b3716" {...L} /><path d="M18 42l6-4M36 34l6 3M28 48h8M42 47l5-2" stroke="#86efac" strokeWidth="3" strokeLinecap="round" /><path d="M24 14q-4-4 0-8M33 13q-4-5 0-9M42 14q-4-4 0-8" fill="none" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  mulch: (
    <>
      <path d="M4 46h56v12H4Z" fill="#78350f" {...L} /><path d="M4 46q7-8 14-2 7-8 14-1 7-8 14 0 7-6 14 3Z" fill="#d9a441" {...L} /><path d="M32 42V22M32 32q-13 0-15-12 14-1 15 12ZM32 26q12 0 14-12-13-1-14 12Z" fill="#4ade80" {...L} />
    </>
  ),
  biol: (
    <>
      <path d="M16 14h32v42a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3Z" fill="#2563eb" {...L} /><path d="M16 26h32M16 44h32" {...L} /><ellipse cx="32" cy="14" rx="16" ry="5" fill="#60a5fa" {...L} /><path d="M38 12q0-8 10-7t8 12" fill="none" {...L} /><path d="M32 30q7 8 0 11-7-3 0-11Z" fill="#a3e635" stroke={INK} strokeWidth="1.8" />
    </>
  ),
  worms: (
    <>
      <path d="M8 36h48l-4 22H12Z" fill="#92400e" {...L} /><path d="M8 36q24-10 48 0-24 8-48 0Z" fill="#451a03" {...L} /><path d="M18 34q0-16 8-14t4 12M36 34q-2-18 6-16t4 14" fill="none" stroke={INK} strokeWidth="8.5" strokeLinecap="round" /><path d="M18 34q0-16 8-14t4 12M36 34q-2-18 6-16t4 14" fill="none" stroke="#fb7185" strokeWidth="4.5" strokeLinecap="round" />
    </>
  ),
  drone: (
    <>
      <path d="M15 18 49 44M49 18 15 44" stroke={INK} strokeWidth="8" strokeLinecap="round" /><path d="M15 18 49 44M49 18 15 44" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" />
      {[[14, 17], [50, 17], [14, 45], [50, 45]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="11" fill="#bae6fd" {...L} /><path d={`M${x - 8} ${y}h16`} stroke={INK} strokeWidth="3.4" strokeLinecap="round" /></g>)}
      <rect x="22" y="17" width="20" height="28" rx="8" fill="#f59e0b" {...L} /><rect x="26" y="22" width="12" height="9" rx="3" fill={INK} /><circle cx="32" cy="26.5" r="2.6" fill="#7dd3fc" /><path d="M28 38h8" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  binBlue: <Bin body="#3b82f6" shade="#1d4ed8" />,
  binWhite: <Bin body="#cbd5e1" shade="#f1f5f9" />,
  binGray: <Bin body="#6b7280" shade="#4b5563" />,
  acopio: (
    <>
      <path d="M8 30 32 12l24 18v28H8Z" fill="#fb923c" {...L} /><path d="M4 32 32 9l28 23" fill="none" {...L} strokeWidth={4} /><rect x="20" y="36" width="24" height="22" fill="#7c2d12" {...L} /><path d="M20 43h24M20 50h24" stroke="#fdba74" strokeWidth="2.4" />
    </>
  ),
  plastic: (
    <>
      <path d="M14 22q8-8 18-2t18-2q4 12-2 20t-2 16q-12 4-18-2t-14 0q4-10 0-16t0-14Z" fill="#f0abfc" fillOpacity=".95" {...L} /><path d="M24 28l4 8M38 28l-3 10M28 44h8" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
    </>
  ),
};

/** Dibujo suelto, para botones y tarjetas */
export const Art = ({ kind, className = "h-12 w-12" }: { kind: ArtKind; className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">{SHAPES[kind]}</svg>
);

/** Dibujo dentro de otra escena SVG, centrado en (0, 0) */
export const ArtIn = ({ kind, size }: { kind: ArtKind; size: number }) => (
  <g transform={`scale(${size / 64}) translate(-32 -32)`}>{SHAPES[kind]}</g>
);
