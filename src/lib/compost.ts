/**
 * Cálculo de compost en kilos, con el método de Cornell (Richard y Trautmann):
 * C/N = Σ kg·(1−humedad)·%C ÷ Σ kg·(1−humedad)·%N, con %C = %N × C/N.
 *
 * n: % de nitrógeno en base seca; cn: relación C/N; water: % de humedad en base fresca.
 * Promedios del On-Farm Composting Handbook (NRAES-54, tabla A.1) y de Michigan State University.
 * Verduras: valores dentro del rango publicado. Café: C/N 20:1 (Cornell) y 1 % de N en peso fresco (UC ANR).
 */
export type Material = { id: string; name: string; green: boolean; n: number; cn: number; water: number };
export const MATERIALS: Material[] = [
  { id: "cocina", name: "Restos de verduras", green: true, n: 3, cn: 15, water: 87 },
  { id: "cafe", name: "Residuo de café", green: true, n: 2.2, cn: 20, water: 55 },
  { id: "pasto", name: "Pasto o hierba fresca", green: true, n: 3.4, cn: 17, water: 82 },
  { id: "vaca", name: "Estiércol de vaca", green: true, n: 2.4, cn: 19, water: 81 },
  { id: "gallina", name: "Gallinaza fresca", green: true, n: 8, cn: 6, water: 69 },
  { id: "pollo", name: "Cama de pollo", green: true, n: 2.7, cn: 14, water: 37 },
  { id: "hojas", name: "Hojas secas", green: false, n: 0.9, cn: 54, water: 38 },
  { id: "maiz", name: "Tallos secos de maíz", green: false, n: 0.7, cn: 67, water: 12 },
  { id: "paja", name: "Paja", green: false, n: 0.7, cn: 80, water: 12 },
];
export type Kilos = Record<string, number>;
export type Level = "Deficiente" | "Equilibrado" | "Excelente";

const dryN = (m: Material) => (1 - m.water / 100) * (m.n / 100);

export function analyze(kilos: Kilos) {
  let total = 0, water = 0, c = 0, n = 0;
  for (const m of MATERIALS) {
    const kg = kilos[m.id] || 0;
    total += kg; water += (kg * m.water) / 100; n += kg * dryN(m); c += kg * dryN(m) * m.cn;
  }
  const dry = total - water;
  const cn = n ? c / n : 0;
  const moisture = total ? (water / total) * 100 : 0;
  // Rangos de NC State Extension: preferido 25–35 y razonable 20–40; humedad preferida 50–60 %
  const level: Level = cn >= 25 && cn <= 35 ? "Excelente" : cn >= 20 && cn <= 40 ? "Equilibrado" : "Deficiente";
  return {
    total, cn, moisture, level, dryness: cn > 35 ? "seco" : "verde",
    addWater: moisture < 50 ? (dry * 55) / 45 - water : 0,
    excessWater: moisture > 60 ? water - (dry * 60) / 40 : 0,
  };
}

const nice = (kg: number) => (kg >= 10 ? Math.round(kg) : Math.max(0.5, Math.round(kg * 2) / 2));

/** Reparte el total entre los materiales elegidos: partes iguales dentro de cada grupo y C/N entre 27 y 33, lo más cerca posible de 55 % de humedad */
export function recipe(total: number, ids: string[]): Kilos {
  let greens = MATERIALS.filter((m) => m.green && ids.includes(m.id)), browns = MATERIALS.filter((m) => !m.green && ids.includes(m.id));
  if (!greens.length) greens = MATERIALS.filter((m) => m.id === "vaca");
  if (!browns.length) browns = MATERIALS.filter((m) => m.id === "hojas");
  const avg = (list: Material[], f: (m: Material) => number) => list.reduce((s, m) => s + f(m), 0) / list.length;
  const gN = avg(greens, dryN), gC = avg(greens, (m) => dryN(m) * m.cn), bN = avg(browns, dryN), bC = avg(browns, (m) => dryN(m) * m.cn);
  let best: Kilos = {}, gap = Infinity;
  for (let target = 27; target <= 33; target++) {
    const ratio = (target * gN - gC) / (bC - target * bN);
    const green = total / (1 + ratio), mix: Kilos = {};
    for (const m of greens) mix[m.id] = green / greens.length;
    for (const m of browns) mix[m.id] = (total - green) / browns.length;
    const d = Math.abs(analyze(mix).moisture - 55);
    if (d < gap) { gap = d; best = mix; }
  }
  const step = total >= 60 ? 1 : 0.1;
  const out: Kilos = Object.fromEntries(Object.entries(best).map(([id, kg]) => [id, Math.max(step, Math.round(kg / step) * step)]));
  // El redondeo se compensa en el material que más pesa, para que sume justo lo pedido
  const top = Object.keys(out).sort((x, y) => out[y] - out[x])[0];
  out[top] += total - Object.values(out).reduce((s, kg) => s + kg, 0);
  return Object.fromEntries(Object.entries(out).map(([id, kg]) => [id, Math.round(kg * 10) / 10]));
}

/** Qué material y cuántos kilos faltan para entrar en el rango excelente sin quitar nada */
export function missing(kilos: Kilos): { material: Material; kg: number } | null {
  const a = analyze(kilos);
  if (!a.total || a.level === "Excelente") return null;
  const needGreen = a.cn > 30;
  const material = MATERIALS.find((m) => m.green === needGreen && kilos[m.id] > 0) ?? MATERIALS.find((m) => m.id === (needGreen ? "vaca" : "hojas"))!;
  const target = needGreen ? 33 : 27;
  let c = 0, n = 0;
  for (const m of MATERIALS) { const kg = kilos[m.id] || 0; n += kg * dryN(m); c += kg * dryN(m) * m.cn; }
  return { material, kg: nice((target * n - c) / (dryN(material) * (material.cn - target))) };
}
