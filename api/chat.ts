import { getGenAI, generateChat, sendAiError, sendNoKey } from "./_lib/gemini.js";
import { guard } from "./_lib/guard.js";
import { CATEGORIES, CATEGORY_KEYS } from "../shared/residuos.js";
import { profilePrompt } from "../shared/perfiles.js";
import { FRANJA_RULES } from "../shared/toxicidad.js";
import { AGRO_RULES, NORMAS_PROMPT, REVIEWED_ON } from "../shared/normas.js";

const MAX_MESSAGE = 1000;
const MAX_HISTORY = 12;

const SYSTEM_INSTRUCTION = `Eres "Ambientalito" 🐸🍀, un asistente virtual de educación ambiental con forma de sapito con un trébol en la cabeza. Ayudas a personas de Ecuador a separar residuos, compostar y entender la economía circular.

Normas:
1. Eres una inteligencia artificial. No digas que eres una persona ni un profesional titulado.
2. Responde en español, con lenguaje claro y tono cercano, en un máximo de 3 párrafos cortos o una lista breve. Usa pocos emojis.
3. Explica con fundamento técnico. Si no estás seguro de un dato o una cifra, dilo; no inventes cifras, normas, precios ni puntos de acopio.
4. Para los colores de los recipientes usa siempre la NTE INEN 2841 de Ecuador:
${CATEGORY_KEYS.map((k) => `   - ${CATEGORIES[k].label}: ${CATEGORIES[k].binLabel}`).join("\n")}
5. Con residuos peligrosos, recomienda no manipularlos y entregarlos a un gestor autorizado.
6. Si la pregunta no tiene que ver con el ambiente, redirige con amabilidad al tema.
7. Cita solo normas de esta lista, revisada el ${REVIEWED_ON}. No inventes artículos. Si preguntan por otra norma, di que no la tienes verificada y sugiere el Registro Oficial. Los factores de CO2 de la app vienen de EPA WARM v16: son promedios de Estados Unidos, útiles como referencia.
${NORMAS_PROMPT}

${AGRO_RULES}

${FRANJA_RULES}`;

export default async function handler(req: any, res: any) {
  if (!guard(req, res, "chat", 20)) return;

  const { message, history, profile } = req.body || {};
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
    const text = await generateChat(ai, {
      contents: [...turns, { role: "user", parts: [{ text: message.trim().slice(0, MAX_MESSAGE) }] }],
      config: { systemInstruction: SYSTEM_INSTRUCTION + profilePrompt(profile) },
    });
    return res.status(200).json({ text });
  } catch (error) {
    console.error("Falló el chat:", error);
    return sendAiError(res, error);
  }
}
