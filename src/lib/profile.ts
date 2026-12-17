import { ProfileId, isProfileId } from "../../shared/perfiles";

const KEY = "eco_perfil";

export type TabId = "bitacora" | "mezcla" | "denuncia" | "inicio" | "scanner" | "calculator" | "agro" | "upcycling" | "game" | "map" | "normas";

interface ProfileInfo {
  name: string;
  icon: string;
  /** Qué encuentra esta persona en la app */
  focus: string;
  /** Categoría con la que abre la calculadora */
  calculator: "plastic" | "organic" | "agro";
  chips: { label: string; text: string }[];
}

export const PROFILES: Record<ProfileId, ProfileInfo> = {
  agronomia: {
    name: "Agronomía",
    icon: "🌾",
    focus: "Envases de agroquímicos, plásticos de cultivo y restos de cosecha.",
    calculator: "agro",
    chips: [
      { label: "Triple lavado", text: "¿Cómo se hace el triple lavado de un envase de agroquímico?" },
      { label: "Fundas de banano", text: "¿Qué hago con las fundas plásticas de banano?" },
      { label: "Restos de cosecha", text: "¿Cómo aprovecho los restos de cosecha en el cultivo?" },
    ],
  },
  ambiental: {
    name: "Ingeniería Ambiental",
    icon: "🌎",
    focus: "Normativa vigente, factores de emisión y registro de residuos.",
    calculator: "plastic",
    chips: [
      { label: "Jerarquía de residuos", text: "Explícame la jerarquía de residuos del Código Orgánico del Ambiente" },
      { label: "Factores de la EPA", text: "¿Qué es el modelo WARM de la EPA y qué límites tiene en Ecuador?" },
      { label: "Residuos peligrosos", text: "¿Qué diferencia hay entre un residuo especial y uno peligroso?" },
    ],
  },
  agroecologia: {
    name: "Agroecología",
    icon: "🌱",
    focus: "Compostaje, restos de cosecha y cierre de ciclos en la finca.",
    calculator: "organic",
    chips: [
      { label: "Compost", text: "¿Cómo armo una pila de compost con restos de cosecha?" },
      { label: "Cáscaras de cacao", text: "¿Qué puedo hacer con las cáscaras de cacao?" },
      { label: "Cobertura del suelo", text: "¿Qué ventajas tiene dejar rastrojo como cobertura del suelo?" },
    ],
  },
  invitado: {
    name: "Casa",
    icon: "🏠",
    focus: "Separar bien la basura de todos los días.",
    calculator: "plastic",
    chips: [
      { label: "Botellas plásticas", text: "¿Cómo preparo una botella plástica para reciclar?" },
      { label: "Compost en casa", text: "¿Cómo hago compost en casa?" },
      { label: "Pilas y medicinas", text: "¿Qué hago con pilas y medicinas vencidas?" },
    ],
  },
};

export interface Tab { id: TabId; icon: string; label: string }

const TAB: Record<TabId, Tab> = {
  inicio: { id: "inicio", icon: "🏡", label: "Inicio" },
  scanner: { id: "scanner", icon: "📷", label: "Escáner" },
  calculator: { id: "calculator", icon: "⚖️", label: "Calcular" },
  agro: { id: "agro", icon: "🌾", label: "Agrícola" },
  upcycling: { id: "upcycling", icon: "💡", label: "Ideas" },
  game: { id: "game", icon: "🎮", label: "Juegos" },
  map: { id: "map", icon: "🗺️", label: "Mapa" },
  normas: { id: "normas", icon: "📘", label: "Normas" },
  bitacora: { id: "bitacora", icon: "📒", label: "Bitácora" },
  mezcla: { id: "mezcla", icon: "🪱", label: "Compost" },
  denuncia: { id: "denuncia", icon: "📣", label: "Denuncia" },
};

const BASE: TabId[] = ["inicio", "scanner", "calculator", "agro", "upcycling", "game", "map", "normas"];

/** Menú de cada perfil */
export const MENUS: Record<ProfileId, Tab[]> = {
  agronomia: (["inicio", "scanner", "bitacora", "agro", "game", "upcycling", "calculator", "map", "normas"] as TabId[]).map((t) => TAB[t]),
  ambiental: [...BASE, "denuncia" as TabId].map((t) => TAB[t]),
  agroecologia: (["inicio", "scanner", "mezcla", "agro", "game", "upcycling", "calculator", "map", "normas"] as TabId[]).map((t) => (t === "agro" ? { ...TAB.agro, icon: "🏞️", label: "Finca" } : TAB[t])),
  invitado: BASE.map((t) => TAB[t]),
};

export function loadProfile(): ProfileId | null {
  try {
    const saved = localStorage.getItem(KEY);
    return isProfileId(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveProfile(id: ProfileId) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Sin almacenamiento: el perfil dura mientras la app esté abierta
  }
}
