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

function isOverloadError(error: any) {
  const s = errorText(error);
  return error?.status === 503 || s.includes('"code":503') || s.includes("unavailable") || s.includes("overloaded") || s.includes("high demand");
}

export function isQuotaError(error: any) {
  const s = errorText(error);
  return error?.status === 429 || s.includes("quota") || s.includes("resource_exhausted") || s.includes("free_tier") || s.includes("billing") || s.includes("429");
}

const PRECISE_MODEL = "gemini-3.8-flash";
const FAST_MODEL = "gemini-3.5-flash-lite";

interface Attempt {
  model: string;
  level: ThinkingLevel;
  timeoutMs: number;
  /** Esperas (ms) antes de insistir con el mismo modelo si Google responde que está saturado */
  retryDelays?: number[];
}

// Vercel permite hasta 300 s por función (ver maxDuration en vercel.json).
const PLANS: Record<"precise" | "fast", Attempt[]> = {
  // Escáner: primero la exactitud, aunque tarde.
  precise: [
    { model: PRECISE_MODEL, level: ThinkingLevel.MEDIUM, timeoutMs: 120_000, retryDelays: [3_000, 8_000, 15_000, 25_000] },
    { model: FAST_MODEL, level: ThinkingLevel.HIGH, timeoutMs: 60_000 },
  ],
  // Chat: respuesta rápida, sin gastar la cuota del modelo preciso.
  fast: [
    { model: FAST_MODEL, level: ThinkingLevel.LOW, timeoutMs: 30_000 },
    { model: PRECISE_MODEL, level: ThinkingLevel.LOW, timeoutMs: 60_000 },
  ],
};

/** Prueba los modelos del plan en orden. Indica si tuvo que usar el de respaldo. */
export async function generateWithPlan(
  ai: GoogleGenAI,
  plan: "precise" | "fast",
  parameters: { contents: any; config?: any }
) {
  let lastError: unknown;
  for (const [index, { model, level, timeoutMs, retryDelays = [] }] of PLANS[plan].entries()) {
    // El tiempo máximo es por modelo e incluye los reintentos
    const deadline = Date.now() + timeoutMs;
    for (let attempt = 0; ; attempt++) {
      const started = Date.now();
      try {
        const response = await ai.models.generateContent({
          ...parameters,
          model,
          config: {
            ...parameters.config,
            thinkingConfig: { thinkingLevel: level },
            abortSignal: AbortSignal.timeout(Math.max(1_000, deadline - started)),
          },
        });
        if (!response.text) throw new Error("Respuesta vacía del modelo");
        console.log(`${model} respondió en ${Date.now() - started} ms (intento ${attempt + 1})`);
        return { text: response.text, usedFallback: index > 0 };
      } catch (error: any) {
        lastError = error;
        console.warn(`${model} falló a los ${Date.now() - started} ms (intento ${attempt + 1}):`, error?.message || error);
        const delay = retryDelays[attempt];
        if (!isOverloadError(error) || delay === undefined || Date.now() + delay + 10_000 > deadline) break;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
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
