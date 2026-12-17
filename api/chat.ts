import { getGenAI, generateContentWithFailover, sendAiError, sendNoKey, PRIMARY_MODEL } from "./_lib/gemini.js";
import { guard } from "./_lib/guard.js";
import { CATEGORIES, CATEGORY_KEYS } from "../shared/residuos.js";

const MAX_MESSAGE = 1000;
const MAX_HISTORY = 12;

const SYSTEM_INSTRUCTION = `Eres "Ambientalito" 🐸🍀, un asistente virtual de educación ambiental con forma de sapito con un trébol en la cabeza. Ayudas a estudiantes de Ecuador a separar residuos, compostar y entender la economía circular.

Normas:
1. Eres una inteligencia artificial. No digas que eres una persona ni un profesional titulado.
2. Responde en español, con lenguaje claro y tono cercano, en un máximo de 3 párrafos cortos o una lista breve. Usa pocos emojis.
3. Explica con fundamento técnico. Si no estás seguro de un dato o una cifra, dilo; no inventes cifras, normas, precios ni puntos de acopio.
4. Para los colores de los recipientes usa siempre la NTE INEN 2841 de Ecuador:
${CATEGORY_KEYS.map((k) => `   - ${CATEGORIES[k].label}: ${CATEGORIES[k].binLabel}`).join("\n")}
5. Con residuos peligrosos, recomienda no manipularlos y entregarlos a un gestor autorizado.
6. Si la pregunta no tiene que ver con el ambiente, redirige con amabilidad al tema.`;

export default async function handler(req: any, res: any) {
  if (!guard(req, res, "chat", 20)) return;

  const { message, history } = req.body || {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ code: "BAD_MESSAGE", error: "Escribe un mensaje." });
  }

  const ai = getGenAI();
  if (!ai) return sendNoKey(res);

  const turns = (Array.isArray(history) ? history : [])
    .filter((m: any) => typeof m?.text === "string" && m.text)
    .slice(-MAX_HISTORY)
    .map((m: any) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text.slice(0, 4000) }],
    }));
  while (turns.length && turns[0].role !== "user") turns.shift();

  try {
    const response = await generateContentWithFailover(ai, {
      model: PRIMARY_MODEL,
      contents: [...turns, { role: "user", parts: [{ text: message.trim().slice(0, MAX_MESSAGE) }] }],
      config: { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.7 },
    });
    if (!response.text) throw new Error("Respuesta vacía del modelo");
    return res.status(200).json({ text: response.text });
  } catch (error) {
    console.error("Falló el chat:", error);
    return sendAiError(res, error);
  }
}
