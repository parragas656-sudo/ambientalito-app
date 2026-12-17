import { ScanHistoryItem } from "../types";
import { CO2_SOURCE, computeImpact, resolveMaterial } from "../../shared/residuos";

export const HISTORY_KEY = "eco_residuos_history";

// Versiones anteriores guardaban resultados de demostración como si fueran reales.
// Se reconocen por su nombre y confianza fijos, y se descartan al cargar el historial.
const OLD_DEMO_RESULTS = new Set([
  "Botella de PET de Refresco|96",
  "Botella de Vidrio de Cerveza|94",
  "Lata de Aluminio de Refresco|98",
  "Caja de Cartón de Embalaje|92",
  "Corazón de Manzana (Residuo Orgánico)|95",
  "Botella Plástica PET (Refresco 1L)|96",
  "Lata de Aluminio de Soda|98",
  "Caja de Cartón para Envíos|94",
  "Frasco de Vidrio de Mermelada|95",
]);

const isFake = (item: ScanHistoryItem) =>
  item.id?.startsWith("sim-") ||
  item.classifications.every((c) => OLD_DEMO_RESULTS.has(`${c.spanishMaterialName}|${c.confidence}`));

// Recalcula el CO2 de registros guardados con factores anteriores
const withCurrentFactors = (item: ScanHistoryItem): ScanHistoryItem => ({
  ...item,
  classifications: item.classifications.map((c) =>
    c.co2Source === CO2_SOURCE
      ? c
      : { ...c, ...computeImpact(c.recyclingCategory, c.weightGrams ?? 0, c.recyclable, resolveMaterial(c.recyclingCategory, c.materialType, `${c.spanishMaterialName} ${c.material}`)) }
  ),
});

export function loadHistory(): ScanHistoryItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter((i) => Array.isArray(i?.classifications) && i.classifications.length > 0);
    const clean = valid.filter((i) => !isFake(i)).map(withCurrentFactors);
    if (JSON.stringify(clean) !== JSON.stringify(parsed)) localStorage.setItem(HISTORY_KEY, JSON.stringify(clean));
    return clean;
  } catch (err) {
    console.error("No se pudo leer el historial:", err);
    return [];
  }
}
