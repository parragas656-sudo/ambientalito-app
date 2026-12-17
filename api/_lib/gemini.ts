import { GoogleGenAI } from "@google/genai";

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

function isOverloadError(error: any) {
  const s = errorText(error);
  return error?.status === 503 || s.includes("503") || s.includes("unavailable") || s.includes("overloaded") || s.includes("high demand");
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2, delayMs = 1000): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!isOverloadError(error) || attempt >= maxRetries) throw error;
      await new Promise((r) => setTimeout(r, delayMs * 2 ** attempt));
    }
  }
}

export const PRIMARY_MODEL = "gemini-3.5-flash";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

/** Usa el modelo principal y, si está saturado o sin cuota, prueba con el de respaldo. */
export async function generateContentWithFailover(
  ai: GoogleGenAI,
  parameters: { model: string; contents: any; config?: any }
): Promise<any> {
  try {
    return await callWithRetry(() => ai.models.generateContent(parameters));
  } catch (primaryError) {
    if ((isOverloadError(primaryError) || isQuotaError(primaryError)) && parameters.model !== FALLBACK_MODEL) {
      return await callWithRetry(() => ai.models.generateContent({ ...parameters, model: FALLBACK_MODEL }), 1);
    }
    throw primaryError;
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
