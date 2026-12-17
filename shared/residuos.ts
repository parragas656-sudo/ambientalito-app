// Única fuente de datos sobre categorías, tachos y factores de CO2.
// La usan el servidor (api/) y la interfaz (src/): si algo cambia, se cambia solo aquí.

export type RecyclingCategory =
  | "plastic"
  | "glass"
  | "metal"
  | "paper"
  | "organic"
  | "hazardous"
  | "other";

export type BinColor = "azul" | "blanco" | "gris" | "verde" | "negro" | "rojo";

export interface CategoryInfo {
  label: string;
  bin: BinColor;
  /** Nombre del tacho según la clasificación específica de la NTE INEN 2841:2014 */
  binLabel: string;
  binHex: string;
  /** kg de CO2 evitados por kg de material recuperado (valor referencial) */
  co2Factor: number;
}

export const BIN_STANDARD = "NTE INEN 2841:2014";

export const CATEGORIES: Record<RecyclingCategory, CategoryInfo> = {
  plastic: { label: "Plástico", bin: "azul", binLabel: "Tacho azul (plástico y envases multicapa)", binHex: "#2563eb", co2Factor: 1.5 },
  glass: { label: "Vidrio", bin: "blanco", binLabel: "Tacho blanco (vidrio y metales)", binHex: "#f8fafc", co2Factor: 0.3 },
  metal: { label: "Metales", bin: "blanco", binLabel: "Tacho blanco (vidrio y metales)", binHex: "#f8fafc", co2Factor: 9.0 },
  paper: { label: "Papel y cartón", bin: "gris", binLabel: "Tacho gris (papel y cartón)", binHex: "#9ca3af", co2Factor: 0.9 },
  organic: { label: "Orgánico", bin: "verde", binLabel: "Tacho verde (orgánicos)", binHex: "#16a34a", co2Factor: 0.2 },
  // Sin valorización demostrada no se acredita CO2 evitado.
  hazardous: { label: "Peligroso", bin: "rojo", binLabel: "Recipiente rojo (peligrosos): entrégalo a un gestor autorizado", binHex: "#dc2626", co2Factor: 0 },
  other: { label: "No reciclable", bin: "negro", binLabel: "Tacho negro (no reciclables)", binHex: "#171717", co2Factor: 0 },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as RecyclingCategory[];

export function normalizeCategory(value: unknown): RecyclingCategory {
  return CATEGORY_KEYS.includes(value as RecyclingCategory) ? (value as RecyclingCategory) : "other";
}

/** Equivalencias: 1 kg de CO2 ≈ 5 km en auto; un árbol maduro absorbe ≈ 60 g de CO2 al día. */
export const KM_PER_KG_CO2 = 5;
export const TREE_GRAMS_PER_DAY = 60;

const round = (n: number, decimals: number) => {
  const p = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * p) / p;
};

export function computeImpact(category: RecyclingCategory, weightGrams: number, recyclable = true) {
  const weight = Number.isFinite(weightGrams) && weightGrams > 0 ? weightGrams : 0;
  const co2 = recyclable ? weight * CATEGORIES[category].co2Factor : 0;
  return {
    co2OffsetGrams: round(co2, 1),
    equivalentKm: round((co2 / 1000) * KM_PER_KG_CO2, 2),
    equivalentTrees: round(co2 / TREE_GRAMS_PER_DAY, 2),
    co2OffsetEstimate: co2 > 0 ? `Evita ~${round(co2, co2 < 10 ? 1 : 0)} g de CO2` : "Sin CO2 evitado",
  };
}
