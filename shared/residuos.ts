// Única fuente de datos sobre categorías, tachos y factores de CO2.
// La usan el servidor (api/) y la interfaz (src/): si algo cambia, se cambia solo aquí.
// Las normas y los enlaces oficiales están en shared/normas.ts.

export type RecyclingCategory =
  | "plastic"
  | "glass"
  | "metal"
  | "paper"
  | "organic"
  | "agro"
  | "hazardous"
  | "other";

export type BinColor = "azul" | "blanco" | "gris" | "verde" | "anaranjado" | "negro" | "rojo";

export interface CategoryInfo {
  label: string;
  bin: BinColor;
  /** Recipiente según la clasificación de la NTE INEN 2841:2014 */
  binLabel: string;
  binHex: string;
  /** Norma que respalda la indicación */
  standard: string;
}

export const BIN_STANDARD = "NTE INEN 2841:2014";
export const AGRO_STANDARD = "Acuerdo MAATE-MAATE-2024-0084-A";

export const CATEGORIES: Record<RecyclingCategory, CategoryInfo> = {
  plastic: { label: "Plástico", bin: "azul", binLabel: "Tacho azul (plástico y envases multicapa)", binHex: "#2563eb", standard: BIN_STANDARD },
  glass: { label: "Vidrio", bin: "blanco", binLabel: "Tacho blanco (vidrio y metales)", binHex: "#f8fafc", standard: BIN_STANDARD },
  metal: { label: "Metales", bin: "blanco", binLabel: "Tacho blanco (vidrio y metales)", binHex: "#f8fafc", standard: BIN_STANDARD },
  paper: { label: "Papel y cartón", bin: "gris", binLabel: "Tacho gris (papel y cartón)", binHex: "#9ca3af", standard: BIN_STANDARD },
  organic: { label: "Orgánico", bin: "verde", binLabel: "Tacho verde (orgánicos)", binHex: "#16a34a", standard: BIN_STANDARD },
  agro: { label: "Agrícola especial", bin: "anaranjado", binLabel: "Residuo especial (anaranjado): llévalo a un centro de acopio agrícola, no al tacho común", binHex: "#f97316", standard: AGRO_STANDARD },
  hazardous: { label: "Peligroso", bin: "rojo", binLabel: "Recipiente rojo (peligrosos): entrégalo a un gestor autorizado", binHex: "#dc2626", standard: BIN_STANDARD },
  other: { label: "No reciclable", bin: "negro", binLabel: "Tacho negro (no reciclables)", binHex: "#171717", standard: BIN_STANDARD },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as RecyclingCategory[];

/** Categorías con manejo propio: nunca van al tacho común ni acreditan CO2 evitado */
export const isSpecialHandling = (c: RecyclingCategory) => c === "hazardous" || c === "agro";
export const canBeRecyclable = (c: RecyclingCategory) => c !== "other" && !isSpecialHandling(c);

export function normalizeCategory(value: unknown): RecyclingCategory {
  return CATEGORY_KEYS.includes(value as RecyclingCategory) ? (value as RecyclingCategory) : "other";
}

// ---------------------------------------------------------------------------
// Factores de emisión: EPA, Waste Reduction Model (WARM) v16, diciembre de 2023.
// Valores netos en toneladas métricas de CO2e por tonelada corta de material.
// CO2 evitado = emisión en relleno sanitario − emisión al reciclar (o compostar).
// ---------------------------------------------------------------------------
export type MaterialType =
  | "pet" | "hdpe" | "plastic_other" | "multilayer"
  | "aluminum" | "steel" | "metal_other"
  | "glass" | "cardboard" | "paper"
  | "food" | "plant"
  | "none";

interface MaterialInfo {
  label: string;
  category: RecyclingCategory;
  epaName?: string;
  /** Emisión neta al reciclar o compostar */
  recovered?: number;
  /** Emisión neta en relleno sanitario */
  landfilled?: number;
  note?: string;
}

const KG_PER_SHORT_TON = 907.18474;

export const MATERIALS: Record<MaterialType, MaterialInfo> = {
  pet: { label: "Plástico PET", category: "plastic", epaName: "PET", recovered: -1.04, landfilled: 0.02 },
  hdpe: { label: "Plástico HDPE (PEAD)", category: "plastic", epaName: "HDPE", recovered: -0.76, landfilled: 0.02 },
  plastic_other: { label: "Otros plásticos", category: "plastic", epaName: "Mixed Plastics", recovered: -0.93, landfilled: 0.02 },
  multilayer: { label: "Envase multicapa", category: "plastic", note: "WARM no tiene un factor para este envase; no se calcula." },
  aluminum: { label: "Lata de aluminio", category: "metal", epaName: "Aluminum Cans", recovered: -9.13, landfilled: 0.02 },
  steel: { label: "Lata de acero u hojalata", category: "metal", epaName: "Steel Cans", recovered: -1.83, landfilled: 0.02 },
  metal_other: { label: "Metales mezclados", category: "metal", epaName: "Mixed Metals", recovered: -4.39, landfilled: 0.02 },
  glass: { label: "Vidrio", category: "glass", epaName: "Glass", recovered: -0.28, landfilled: 0.02 },
  cardboard: { label: "Cartón corrugado", category: "paper", epaName: "Corrugated Containers", recovered: -3.14, landfilled: 0.18 },
  paper: { label: "Papel mezclado", category: "paper", epaName: "Mixed Paper (general)", recovered: -3.55, landfilled: 0.07 },
  food: { label: "Restos de comida (compostaje)", category: "organic", epaName: "Food Waste", recovered: -0.15, landfilled: 0.5 },
  plant: { label: "Restos de plantas y cosecha (compostaje)", category: "organic", epaName: "Yard Trimmings", recovered: -0.11, landfilled: -0.2, note: "En WARM, compostarlos no evita más CO₂ que el relleno, porque este retiene parte del carbono. Su beneficio está en el suelo." },
  none: { label: "Sin factor aplicable", category: "other" },
};

export const MATERIAL_KEYS = Object.keys(MATERIALS) as MaterialType[];

/** kg de CO2e evitados por kg de material (0 si no hay beneficio o no hay factor) */
export function co2Factor(material: MaterialType): number {
  const { recovered, landfilled } = MATERIALS[material];
  if (recovered === undefined || landfilled === undefined) return 0;
  return Math.max(0, ((landfilled - recovered) * 1000) / KG_PER_SHORT_TON);
}

const DEFAULT_MATERIAL: Record<RecyclingCategory, MaterialType> = {
  plastic: "plastic_other", glass: "glass", metal: "metal_other", paper: "paper",
  organic: "food", agro: "none", hazardous: "none", other: "none",
};

const MATERIAL_HINTS: [RegExp, MaterialType][] = [
  [/tetra|multicapa/i, "multilayer"],
  [/\bpet\b|refresco|gaseosa|botella de (agua|pl[aá]stico)/i, "pet"],
  [/hdpe|pead|champ[uú]|detergente|gal[oó]n/i, "hdpe"],
  [/aluminio|lata de (refresco|cerveza|gaseosa)/i, "aluminum"],
  [/acero|hojalata|at[uú]n|conserva|hierro/i, "steel"],
  [/cart[oó]n/i, "cardboard"],
  [/hojas? secas?|ramas?|cosecha|poda|mazorca|rastrojo|hojarasca|pasto/i, "plant"],
];

/** Elige el material: el que indicó la IA si corresponde a la categoría, o el que sugiere el nombre */
export function resolveMaterial(category: RecyclingCategory, proposed?: unknown, name = ""): MaterialType {
  if (MATERIAL_KEYS.includes(proposed as MaterialType) && MATERIALS[proposed as MaterialType].category === category) {
    return proposed as MaterialType;
  }
  const hint = MATERIAL_HINTS.find(([re, m]) => MATERIALS[m].category === category && re.test(name));
  return hint ? hint[1] : DEFAULT_MATERIAL[category];
}

// Equivalencias de la EPA (Greenhouse Gas Equivalencies Calculator, actualización de agosto de 2026):
// 3,93 × 10⁻⁴ t de CO2e por milla en auto a gasolina; 0,060 t de CO2 por árbol urbano en 10 años.
const GRAMS_PER_KM = 393 / 1.609344;
const TREE_GRAMS_PER_DAY = 60_000 / 3650;
export const KM_PER_KG_CO2 = 1000 / GRAMS_PER_KM;

const round = (n: number, decimals: number) => {
  const p = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * p) / p;
};

export const CO2_SOURCE = "EPA WARM v16";

export function computeImpact(category: RecyclingCategory, weightGrams: number, recyclable = true, material?: MaterialType) {
  const weight = Number.isFinite(weightGrams) && weightGrams > 0 ? weightGrams : 0;
  const materialType = resolveMaterial(category, material);
  const co2 = recyclable ? weight * co2Factor(materialType) : 0;
  return {
    materialType,
    co2Source: CO2_SOURCE,
    co2OffsetGrams: round(co2, 1),
    equivalentKm: round(co2 / GRAMS_PER_KM, 2),
    equivalentTrees: round(co2 / TREE_GRAMS_PER_DAY, 1),
    co2OffsetEstimate: co2 > 0 ? `Evita ~${round(co2, co2 < 10 ? 1 : 0)} g de CO2` : "Sin CO2 evitado calculable",
  };
}
