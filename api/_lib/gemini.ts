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

const PRECISE_MODEL = "gemini-3.8-flash";
const FAST_MODEL = "gemini-3.5-flash-lite";

function isOverloadError(error: any) {
  const s = errorText(error);
  return error?.status === 503 || s.includes("unavailable") || s.includes("overloaded") || s.includes("high demand");
}

// Google responde "saturado" por momentos: se insiste con estas esperas mientras quede tiempo
const RETRY_DELAYS_MS = [1_500, 4_000, 8_000, 12_000, 15_000];

/** Llama a un modelo. `timeoutMs` es el tiempo total, reintentos incluidos. */
async function generate(ai: GoogleGenAI, model: string, level: ThinkingLevel, timeoutMs: number, parameters: { contents: any; config?: any }) {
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
      return response.text;
    } catch (error: any) {
      console.warn(`${model} falló a los ${Date.now() - started} ms (intento ${attempt + 1}):`, error?.message || error);
      const delay = RETRY_DELAYS_MS[attempt];
      if (!isOverloadError(error) || delay === undefined || Date.now() + delay + 5_000 > deadline) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

/** Chat: el modelo rápido y, si falla, el grande. */
export async function generateChat(ai: GoogleGenAI, parameters: { contents: any; config?: any }) {
  try {
    return await generate(ai, FAST_MODEL, ThinkingLevel.LOW, 25_000, parameters);
  } catch {
    return await generate(ai, PRECISE_MODEL, ThinkingLevel.LOW, 30_000, parameters);
  }
}

/**
 * Escáner: prioriza la exactitud sobre la velocidad.
 * - El modelo grande tiene 45 s para responder; si lo logra, se usa su respuesta.
 * - En paralelo, el modelo rápido analiza la foto y luego la vuelve a revisar corrigiéndose.
 *   (Con la cuota gratuita, el modelo grande suele estar saturado: en las pruebas de dic 2026 no respondió en 150 s.)
 */
export async function scanImage(ai: GoogleGenAI, imagePart: any, prompt: string, config: any) {
  const ask = (model: string, level: ThinkingLevel, timeoutMs: number, text: string) =>
    generate(ai, model, level, timeoutMs, { contents: { parts: [imagePart, { text }] }, config });

  const precise = ask(PRECISE_MODEL, ThinkingLevel.MEDIUM, 45_000, prompt).catch(() => null);
  const reviewed = (async () => {
    const first = await ask(FAST_MODEL, ThinkingLevel.HIGH, 60_000, prompt);
    try {
      const second = await ask(FAST_MODEL, ThinkingLevel.HIGH, 40_000, `${prompt}

SEGUNDA REVISIÓN. Otra persona analizó esta misma foto y propuso este resultado:
${first}

No asumas que es correcto. Vuelve a mirar la foto desde cero y verifica cada objeto: si existe, si de verdad es un residuo, su material, su categoría y si falta alguno. Corrige lo que esté mal y entrega el resultado final completo con el mismo formato.`);
      return { text: second, previous: first };
    } catch {
      return { text: first, previous: null };
    }
  })();
  // Evita un rechazo sin atender mientras se espera al modelo grande
  reviewed.catch(() => undefined);

  const best = await precise;
  return best ? { text: best, previous: null, precise: true } : { ...(await reviewed), precise: false };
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
