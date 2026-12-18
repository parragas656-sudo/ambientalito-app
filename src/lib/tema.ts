export type Tema = "normal" | "oscuro" | "claro";
const KEY = "eco_tema";
/** Color de la barra del celular en cada tema */
const BAR: Record<Tema, string> = { normal: "#020617", oscuro: "#0a0a0a", claro: "#eef3f1" };

export function loadTema(): Tema {
  try { const t = localStorage.getItem(KEY); return t === "oscuro" || t === "claro" ? t : "normal"; } catch { return "normal"; }
}
export function applyTema(tema: Tema, save = true) {
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR[tema]);
  if (save) try { localStorage.setItem(KEY, tema); } catch { /* sin almacenamiento: dura lo que la sesión */ }
}
