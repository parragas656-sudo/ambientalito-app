import { Type } from "@google/genai";
import { getGenAI, scanImage, sendAiError, sendNoKey } from "./_lib/gemini.js";
import { guard } from "./_lib/guard.js";
import { CATEGORIES, CATEGORY_KEYS, MATERIALS, MATERIAL_KEYS, canBeRecyclable, computeImpact, normalizeCategory, resolveMaterial } from "../shared/residuos.js";
import { profilePrompt } from "../shared/perfiles.js";
import { AGRO_RULES } from "../shared/normas.js";
import { FRANJA_KEYS, FRANJA_PROMPT, TIPO_PELIGROSO_KEYS, esFranja, normalizarTipo } from "../shared/toxicidad.js";

const MAX_IMAGE_CHARS = 4_000_000; // Vercel corta las peticiones de más de 4,5 MB

const PROMPT = `Eres "Ambientalito", un asistente de educación ambiental para Ecuador que identifica residuos sólidos en fotos.

Analiza la imagen e identifica cada residuo sólido distinto que se vea con claridad, sea reciclable o no.

Antes de responder, revisa cada objeto con cuidado:
- Observa forma, transparencia, brillo, tapa, etiqueta, textos y símbolos de reciclaje para decidir el material.
- Compara al menos dos materiales posibles (por ejemplo, vidrio o PET; aluminio o hojalata; cartón o Tetra Pak) y elige el que mejor explique lo que se ve.
- Cuenta cada objeto una sola vez y comprueba que la categoría, el nombre y las instrucciones coincidan entre sí.

Reglas de honestidad:
- Describe solo lo que realmente se ve. No inventes objetos, marcas ni materiales.
- No son residuos el dinero, las personas, los animales, los muebles ni los objetos que claramente están en uso.
- Si no hay residuos, o la imagen no permite reconocerlos, responde detected=false y classifications=[].
- "confidence" (0 a 100) debe reflejar tu certeza real: usa valores bajos si la foto está borrosa, el objeto está tapado o el material es dudoso.

Para cada residuo:
0. spanishMaterialName: nombre corto del objeto, no solo del material. Por ejemplo "Envase de herbicida", "Botella de PET" o "Lata de atún", nunca "Plástico HDPE".
1. boundingBox: [ymin, xmin, ymax, xmax] en escala de 0 a 1000, pegado al objeto completo, con tapa y asas, sin su sombra.
2. recyclingCategory: ${CATEGORY_KEYS.join(", ")}. Usa "hazardous" para pilas, medicinas, aceites usados, focos fluorescentes, cortopunzantes, y para agroquímicos o sus envases cuando no se vea con claridad que están lavados y perforados. Usa "agro" solo para envases de agroquímicos o fertilizantes lavados y perforados, fundas o mangas de cultivo, corbatines, protectores y plástico de invernadero. Los restos de cosecha sin plástico (cáscaras de cacao, hojas, frutas, ramas) van en "organic". Usa "other" para lo no reciclable: papel higiénico, servilletas usadas, pañales, envases con restos de comida, cerámica. Los envases multicapa (Tetra Pak) van en "plastic".
   materialType: el que corresponda: ${MATERIAL_KEYS.filter((k) => k !== "none").map((k) => `${k} (${MATERIALS[k].label})`).join(", ")}; usa "none" si ninguno aplica.
   isAgrochemical: true solo si es un envase de plaguicida, herbicida, fungicida o fertilizante.
3. recyclable: false si está contaminado o no se puede aprovechar.
4. weightGrams: peso estimado. Referencias: botella PET vacía 20-50, lata de aluminio 15, botella de vidrio 200-400, caja de cartón 100-300, hoja de papel 5.
5. degradationTime: tiempo aproximado en español, por ejemplo "unos 450 años".
6. instructions: exactamente 3 pasos en español que empiecen así: "1. Acondiciona: ", "2. Separa: ", "3. Entrega: ". El paso 3 debe nombrar el recipiente o destino correcto (NTE INEN 2841 y norma agrícola):
${CATEGORY_KEYS.map((k) => `   - ${k}: ${CATEGORIES[k].binLabel}`).join("\n")}
7. summaryText y benefits: 1 o 2 frases claras en español, sin cifras que no puedas respaldar.
8. ambientalitoAdvice: un consejo breve, amable y motivador con algunos emojis.
9. ${FRANJA_PROMPT}
No calcules CO2: la app lo hace.

${AGRO_RULES}`;

const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
};

const MIN_CONFIDENCE = 75;

/** Las dos revisiones son fiables si ven las mismas categorías y con buena certeza */
function isReliable(first: string, second: string) {
  const items = (text: string) => JSON.parse(text).classifications || [];
  const categories = (list: any[]) => [...new Set(list.map((c) => c.recyclingCategory))].sort().join();
  const a = items(first);
  const b = items(second);
  // La franja de color decide el grado de toxicidad: también debe coincidir
  const bands = (list: any[]) => list.filter((c) => c.isAgrochemical).map((c) => c.toxicBand).sort().join();
  return categories(a) === categories(b) && bands(a) === bands(b) && b.every((c: any) => c.confidence >= MIN_CONFIDENCE);
}

export default async function handler(req: any, res: any) {
  if (!guard(req, res, "analyze", 10)) return;

  const image = req.body?.image;
  const focus = profilePrompt(req.body?.profile);
  if (typeof image !== "string" || !image) {
    return res.status(400).json({ code: "BAD_IMAGE", error: "No se recibió ninguna imagen." });
  }
  if (image.length > MAX_IMAGE_CHARS) {
    return res.status(413).json({ code: "TOO_BIG", error: "La imagen es muy pesada. Prueba con otra foto." });
  }
  const match = image.match(/^data:(image\/(?:jpeg|png|webp|heic|heif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return res.status(400).json({ code: "BAD_IMAGE", error: "El formato de la imagen no es válido. Usa JPG, PNG o WEBP." });
  }

  const ai = getGenAI();
  if (!ai) return sendNoKey(res);

  try {
    const { text, needsReview } = await scanImage(
      ai,
      { inlineData: { mimeType: match[1], data: match[2] } },
      PROMPT + (focus && `${focus} Este enfoque solo cambia ambientalitoAdvice y benefits. Nunca cambia la clasificación, el recipiente ni los pasos.`),
      {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detected: { type: Type.BOOLEAN },
            classifications: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  material: { type: Type.STRING },
                  spanishMaterialName: { type: Type.STRING },
                  confidence: { type: Type.INTEGER },
                  recyclable: { type: Type.BOOLEAN },
                  degradationTime: { type: Type.STRING },
                  instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  benefits: { type: Type.STRING },
                  recyclingCategory: { type: Type.STRING, enum: CATEGORY_KEYS },
                  materialType: { type: Type.STRING, enum: MATERIAL_KEYS },
                  isAgrochemical: { type: Type.BOOLEAN },
                  summaryText: { type: Type.STRING },
                  weightGrams: { type: Type.INTEGER },
                  ambientalitoAdvice: { type: Type.STRING },
                  boundingBox: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                  toxicBand: { type: Type.STRING, enum: FRANJA_KEYS },
                  toxicBandBox: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                  labelName: { type: Type.STRING },
                  labelActive: { type: Type.STRING },
                  hazardType: { type: Type.STRING, enum: TIPO_PELIGROSO_KEYS },
                },
                required: [
                  "material", "spanishMaterialName", "confidence", "recyclable", "degradationTime",
                  "instructions", "benefits", "recyclingCategory", "materialType", "isAgrochemical", "summaryText", "weightGrams",
                  "ambientalitoAdvice", "boundingBox", "toxicBand", "toxicBandBox", "labelName", "labelActive", "hazardType",
                ],
              },
            },
          },
          required: ["detected", "classifications"],
        },
      },
      isReliable
    );

    const parsed = JSON.parse(text.trim());
    const raw = parsed.detected && Array.isArray(parsed.classifications) ? parsed.classifications : [];
    const classifications = raw.map((item: any) => {
      const recyclingCategory = normalizeCategory(item.recyclingCategory);
      const recyclable = Boolean(item.recyclable) && canBeRecyclable(recyclingCategory);
      const weightGrams = Math.round(clamp(item.weightGrams, 0, 50_000, 0));
      const box = item.boundingBox;
      const agro = Boolean(item.isAgrochemical) && (recyclingCategory === "agro" || recyclingCategory === "hazardous");
      const toBox = (b: any) => (Array.isArray(b) && b.length === 4 ? b.map((n: unknown) => clamp(n, 0, 1000, 0)) : undefined);
      const read = (t: unknown) => (agro && typeof t === "string" ? t.trim().slice(0, 60) : "");
      return {
        ...item,
        recyclingCategory,
        recyclable,
        weightGrams,
        confidence: Math.round(clamp(item.confidence, 0, 100, 0)),
        boundingBox: toBox(box),
        isAgrochemical: agro,
        toxicBand: agro ? (esFranja(item.toxicBand) ? item.toxicBand : "no_visible") : undefined,
        toxicBandBox: agro && esFranja(item.toxicBand) ? toBox(item.toxicBandBox) : undefined,
        labelName: read(item.labelName),
        labelActive: read(item.labelActive),
        hazardType: recyclingCategory === "hazardous" && !agro ? normalizarTipo(item.hazardType) : undefined,
        ...computeImpact(recyclingCategory, weightGrams, recyclable, resolveMaterial(recyclingCategory, item.materialType, `${item.spanishMaterialName} ${item.material}`)),
      };
    });

    return res.status(200).json({ detected: classifications.length > 0, classifications, needsReview });
  } catch (error) {
    console.error("Falló el análisis de la imagen:", error);
    return sendAiError(res, error);
  }
}
