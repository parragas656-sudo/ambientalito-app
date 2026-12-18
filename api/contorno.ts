import { Type } from "@google/genai";
import { getGenAI, outlineImage, sendAiError, sendNoKey } from "./_lib/gemini.js";
import { guard } from "./_lib/guard.js";

const MAX_IMAGE_CHARS = 4_000_000;
const MAX_ITEMS = 12;

/** Silueta aproximada de cada residuo. El celular la ajusta después al filo real (src/lib/contorno). */
export default async function handler(req: any, res: any) {
  if (!guard(req, res, "contorno", 10)) return;

  const image = req.body?.image;
  if (typeof image !== "string" || !image || image.length > MAX_IMAGE_CHARS) return res.status(400).json({ code: "BAD_IMAGE", error: "Imagen no válida." });
  const match = image.match(/^data:(image\/(?:jpeg|png|webp|heic|heif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return res.status(400).json({ code: "BAD_IMAGE", error: "Imagen no válida." });

  const items = (Array.isArray(req.body?.items) ? req.body.items : []).slice(0, MAX_ITEMS)
    .map((i: any) => ({
      name: String(i?.name ?? "objeto").replace(/[^\p{L}\p{N} ,.()-]/gu, "").slice(0, 60) || "objeto",
      box: Array.isArray(i?.box) && i.box.length === 4 ? i.box.map((n: unknown) => Math.round(Math.min(1000, Math.max(0, Number(n) || 0)))) : null,
    }));
  if (!items.length || items.some((i: any) => !i.box)) return res.status(400).json({ code: "BAD_ITEMS", error: "Faltan los objetos." });

  const ai = getGenAI();
  if (!ai) return sendNoKey(res);

  const prompt = `Traza la silueta exterior de cada objeto de esta lista, como si lo recortaras con tijeras por su borde visible.

Objetos (recuadro [ymin, xmin, ymax, xmax] en escala de 0 a 1000):
${items.map((i: any, k: number) => `${k}. ${i.name}: [${i.box.join(", ")}]`).join("\n")}

Para cada objeto devuelve "index" y "points": entre 24 y 60 puntos [y, x] en escala de 0 a 1000, en orden siguiendo el borde.
- Pon los puntos justo sobre el filo del objeto: más puntos en curvas, esquinas, cuello, tapa y asas; menos en tramos rectos.
- Incluye el objeto completo (tapa, etiqueta y asas). No incluyas su sombra, su reflejo ni el fondo.
- Si otro objeto lo tapa, sigue el borde de la parte que sí se ve.
- No devuelvas un rectángulo, salvo que el objeto sea rectangular y esté de frente.`;

  try {
    const text = await outlineImage(ai, { inlineData: { mimeType: match[1], data: match[2] } }, prompt, {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: { index: { type: Type.INTEGER }, points: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.INTEGER } } } },
          required: ["index", "points"],
        },
      },
    });
    const outlines: (number[][] | null)[] = items.map(() => null);
    for (const o of JSON.parse(text.trim())) {
      const points = (Array.isArray(o?.points) ? o.points : []).slice(0, 120)
        .filter((p: any) => Array.isArray(p) && p.length === 2 && p.every((n: unknown) => Number.isFinite(n) && (n as number) >= 0 && (n as number) <= 1000));
      if (Number.isInteger(o?.index) && o.index >= 0 && o.index < items.length && points.length >= 4) outlines[o.index] = points;
    }
    return res.status(200).json({ outlines });
  } catch (error) {
    console.error("Falló el contorno:", error);
    return sendAiError(res, error);
  }
}
