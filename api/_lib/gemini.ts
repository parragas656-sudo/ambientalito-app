import { GoogleGenAI, ThinkingLevel } from "@google/genai";

let aiClient: GoogleGenAI | null = null;
export function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return aiClient;
}

const errorText = (error: any) => (error?.message || String(error)).toLowerCase();

export function isQuotaError(error: any) {
  const s = errorText(error);
  return error?.status === 429 || s.includes("quota") || s.includes("resource_exhausted") || s.includes("free_tier") || s.includes("billing") || s.includes("429");
}

// Flash-Lite responde en pocos segundos; el modelo grande tardó más de 28 s en las pruebas (dic 2026).
const PRIMARY_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODEL = "gemini-3.6-flash";

// Vercel corta la función a los 60 s: cada modelo tiene un tiempo máximo para poder responder siempre.
const PRIMARY_TIMEOUT_MS = 18_000;
const FALLBACK_TIMEOUT_MS = 36_000;

/** Usa el modelo principal y, si falla o tarda demasiado, prueba una vez con el de respaldo. */
export async function generateContentWithFailover(
  ai: GoogleGenAI,
  parameters: { contents: any; config?: any }
) {
  const call = (model: string, timeoutMs: number) =>
    ai.models.generateContent({
      ...parameters,
      model,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        ...parameters.config,
        abortSignal: AbortSignal.timeout(timeoutMs),
      },
    });

  const started = Date.now();
  try {
    return await call(PRIMARY_MODEL, PRIMARY_TIMEOUT_MS);
  } catch (error: any) {
    console.warn(`${PRIMARY_MODEL} falló a los ${Date.now() - started} ms; se usa ${FALLBACK_MODEL}:`, error?.message || error);
    return await call(FALLBACK_MODEL, FALLBACK_TIMEOUT_MS);
  }
}

/** Traduce cualquier fallo a una respuesta honesta: nunca se inventan resultados. */
export function sendAiError(res: any, error: any) {
  if (isQuotaError(error)) {
    return res.status(429).json({
      code: "QUOTA",
      error: "Se alcanzó el límite de uso de la IA por ahora. Intenta de nuevo más tarde.",
    });
  }
  return res.status(503).json({
    code: "AI_UNAVAILABLE",
    error: "La IA no respondió en este momento. Intenta de nuevo en unos minutos.",
  });
}

export function sendNoKey(res: any) {
  return res.status(503).json({
    code: "NO_API_KEY",
    error: "El servicio de IA no está configurado. Avisa al administrador de la app.",
  });
}
