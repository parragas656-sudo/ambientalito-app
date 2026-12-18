import type { MaterialType, RecyclingCategory } from "../shared/residuos";
import type { LecturaFranja, TipoPeligroso } from "../shared/toxicidad";

export interface ClassificationResult {
  material: string; // Ej: "PET Bottle", "Glass Bottle", "Aluminum Can", "Cardboard Box"
  spanishMaterialName: string; // Ej: "Botella de PET", "Lata de Aluminio"
  confidence: number; // 0 a 100
  recyclable: boolean;
  degradationTime: string; // Ej: "450 años"
  co2OffsetEstimate: string; // Ej: "Evita 120g de emisiones de CO2"
  instructions: string[]; // Instrucciones paso a paso en español
  benefits: string; // Beneficios ecológicos en español
  recyclingCategory: RecyclingCategory;
  materialType?: MaterialType;
  /** Envase de plaguicida o fertilizante: se ofrece la guía de triple lavado */
  isAgrochemical?: boolean;
  /** Fuente del factor de CO2 con que se calculó */
  co2Source?: string;
  summaryText: string; // Resumen totalizador de los residuos detectados en la imagen
  weightGrams?: number; // Peso estimado del objeto en gramos (ej: 40)
  co2OffsetGrams?: number; // CO2 evitado calculado en gramos (ej: 60)
  equivalentKm?: number; // Kilómetros en auto equivalentes
  equivalentTrees?: number; // Días de trabajo de un árbol
  ambientalitoAdvice?: string; // Mensaje entusiasta de Ambientalito con emojis 🌱🌍♻️
  /** Revisión de la persona: confirmó o corrigió lo que dijo la IA */
  review?: "confirmed" | "corrected";
  /** Categoría que propuso la IA, si la persona la corrigió */
  aiCategory?: RecyclingCategory;
  boundingBox?: number[]; // [ymin, xmin, ymax, xmax] coordinates normalized to 0-1000
  /** Silueta ajustada al filo: anillos [x, y, x, y, ...] en escala de 0 a 10000 */
  outline?: number[][];
  /** Franja de color de la etiqueta del agroquímico (grado de toxicidad) */
  toxicBand?: LecturaFranja;
  toxicBandBox?: number[];
  /** La franja la indicó la persona, o la foto no coincide con lo que leyó la IA */
  toxicBandBy?: "person" | "doubt";
  labelName?: string;
  labelActive?: string;
  hazardType?: TipoPeligroso;
}

export interface AnalysisResponse {
  detected: boolean;
  classifications: ClassificationResult[];
  /** Las revisiones de la IA no coincidieron: conviene verificar */
  needsReview?: boolean;
}

export interface ScanHistoryItem {
  id: string;
  timestamp: string;
  imageUrl: string;
  detected: boolean;
  classifications: ClassificationResult[];
  location?: {
    lat: number;
    lng: number;
  };
}

