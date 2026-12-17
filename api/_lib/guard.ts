// Protección básica de la cuota de Gemini.
// El contador vive en la memoria de cada instancia: frena abusos comunes, pero no es un límite global exacto.

const hits = new Map<string, number[]>();
const WINDOW_MS = 60_000;

function firstHeader(value: unknown): string {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" ? v.split(",")[0].trim() : "";
}

function clientIp(req: any) {
  return firstHeader(req.headers["x-real-ip"]) || firstHeader(req.headers["x-forwarded-for"]) || req.socket?.remoteAddress || "desconocida";
}

function isSameOrigin(req: any) {
  const origin = firstHeader(req.headers.origin);
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host;
    return [req.headers["x-forwarded-host"], req.headers.host].map(firstHeader).includes(originHost);
  } catch {
    return false;
  }
}

/** Devuelve true si la petición puede continuar; si no, ya respondió con el error. */
export function guard(req: any, res: any, name: string, maxPerMinute: number): boolean {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ code: "METHOD", error: "Método no permitido." });
    return false;
  }
  if (!isSameOrigin(req)) {
    res.status(403).json({ code: "ORIGIN", error: "Esta función solo se puede usar desde la app." });
    return false;
  }
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const key = `${name}:${clientIp(req)}`;
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= maxPerMinute) {
    res.setHeader("Retry-After", "60");
    res.status(429).json({ code: "RATE_LIMIT", error: "Vas muy rápido. Espera un minuto e intenta de nuevo." });
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
