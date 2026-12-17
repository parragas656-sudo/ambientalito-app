import { ProfileId, isProfileId } from "../../shared/perfiles";

const KEY = "eco_perfil";

export type TabId = "inicio" | "scanner" | "calculator" | "agro" | "upcycling" | "game" | "map" | "normas";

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
