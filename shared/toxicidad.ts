// Toxicidad de agroquímicos y peligrosidad de otros residuos.
// Agroquímicos: Resolución 2075 de la Comunidad Andina (Manual Técnico Andino, 2019), sección 3, numerales 7.1.1 a 7.1.4,
// que Ecuador aplica junto con la Decisión 804 y la Resolución 0020 de Agrocalidad. Revisado el 17 de diciembre de 2026.

export type Franja = "rojo" | "amarillo" | "azul" | "verde";
/** Lo que se pudo leer de la etiqueta */
export type LecturaFranja = Franja | "no_visible";
export const FRANJA_KEYS: LecturaFranja[] = ["rojo", "amarillo", "azul", "verde", "no_visible"];

export interface FranjaInfo {
  hex: string;
  /** Color del texto que se lee encima */
  tinta: string;
  grado: string;
  categoria: string;
  /** 1 = menor toxicidad, 4 = mayor */
  nivel: 1 | 2 | 3 | 4;
  cuidado: string;
  nota?: string;
}

export const FRANJAS: Record<Franja, FranjaInfo> = {
  rojo: {
    hex: "#d50032", tinta: "#ffffff", nivel: 4, grado: "Extremada o altamente peligroso", categoria: "Categorías 1 y 2 (antes Ia y Ib)",
    cuidado: "Una cantidad muy pequeña puede causar una intoxicación grave. No lo toques sin el equipo de protección completo que pide la etiqueta y aleja a niños y animales.",
    nota: "Se vende solo con prescripción de un agrónomo o ingeniero agrónomo.",
  },
  amarillo: {
    hex: "#ffd100", tinta: "#111827", nivel: 3, grado: "Moderadamente peligroso", categoria: "Categoría 3 (antes II)",
    cuidado: "Es tóxico y lleva calavera en la etiqueta. Usa guantes, mascarilla, gafas y ropa de manga larga, según indique la etiqueta.",
  },
  azul: {
    hex: "#003da5", tinta: "#ffffff", nivel: 2, grado: "Ligeramente peligroso", categoria: "Categoría 4 (antes III)",
    cuidado: "Es nocivo. Usa guantes y la protección de la etiqueta, y lávate con agua y jabón al terminar.",
  },
  verde: {
    hex: "#00843d", tinta: "#ffffff", nivel: 1, grado: "Precaución", categoria: "Categoría IV de la clasificación anterior",
    cuidado: "Verde no significa inofensivo: sigue siendo un plaguicida. Usa guantes y la protección de la etiqueta.",
    nota: "La norma andina vigente ya no tiene franja verde. Puede ser una etiqueta antigua.",
  },
};
export const FRANJA_ORDEN: Franja[] = ["rojo", "amarillo", "azul", "verde"];
export const esFranja = (v: unknown): v is Franja => typeof v === "string" && v in FRANJAS;

export const FUENTE_FRANJA = { texto: "Resolución 2075 de la Comunidad Andina", url: "https://www.comunidadandina.org/DocOficialesFiles/Gacetas/Gaceta%203709.pdf" };
export const EMERGENCIA = { texto: "Intoxicación: 1800 836 366 (CIATOX) o 911", tel: "1800836366" };
export const AVISO_LAVADO = "Sin triple lavado, el envase es residuo peligroso sea cual sea el color.";

// ---------------------------------------------------------------- otros residuos peligrosos
export type Peligro = "toxico" | "inflamable" | "corrosivo" | "reactivo" | "infeccioso";
export const PELIGROS: Record<Peligro, { label: string; icon: string }> = {
  toxico: { label: "Tóxico", icon: "☠️" },
  inflamable: { label: "Inflamable", icon: "🔥" },
  corrosivo: { label: "Corrosivo", icon: "🧪" },
  reactivo: { label: "Reactivo", icon: "💥" },
  infeccioso: { label: "Infeccioso", icon: "☣️" },
};

export type TipoPeligroso =
  | "bateria_auto" | "pila" | "aceite" | "medicina" | "foco" | "cortopunzante" | "limpieza" | "pintura" | "aerosol" | "electronico" | "otro";

export interface PeligrosoInfo { label: string; nivel: "Alto" | "Medio"; peligros: Peligro[]; porque: string; cuidado: string }

/** El nivel es una guía de la app según el tipo de residuo: no existe una franja de color oficial para estos */
export const PELIGROSOS: Record<TipoPeligroso, PeligrosoInfo> = {
  bateria_auto: { label: "batería de plomo", nivel: "Alto", peligros: ["corrosivo", "toxico"], porque: "Contiene ácido sulfúrico y plomo.", cuidado: "Mantenla parada, no la abras y usa guantes. El ácido quema la piel." },
  pila: { label: "pila o batería pequeña", nivel: "Medio", peligros: ["toxico", "reactivo"], porque: "Puede tener metales como níquel, cadmio, mercurio o litio.", cuidado: "No la quemes, golpees ni abras. Si es de litio, cubre los contactos con cinta." },
  aceite: { label: "aceite usado", nivel: "Medio", peligros: ["toxico", "inflamable"], porque: "Acumula metales e hidrocarburos, y contamina el agua y el suelo.", cuidado: "Guárdalo en un envase cerrado. No lo viertas en el suelo ni en el desagüe." },
  medicina: { label: "medicina", nivel: "Medio", peligros: ["toxico"], porque: "Vencida o mal desechada puede intoxicar a personas y animales, y llegar al agua.", cuidado: "No la botes al inodoro. Llévala a un punto de recolección de una farmacia." },
  foco: { label: "foco o tubo fluorescente", nivel: "Medio", peligros: ["toxico"], porque: "Tiene vapor de mercurio, que se libera si se rompe.", cuidado: "Envuélvelo sin romperlo. Si se rompe, ventila y no uses aspiradora." },
  cortopunzante: { label: "cortopunzante", nivel: "Alto", peligros: ["infeccioso"], porque: "Puede cortar y transmitir infecciones.", cuidado: "No tapes la aguja con la mano. Ponla en una botella rígida, tapada y rotulada." },
  limpieza: { label: "químico de limpieza", nivel: "Medio", peligros: ["corrosivo", "toxico"], porque: "Irrita o quema la piel, los ojos y las vías respiratorias.", cuidado: "No lo mezcles: cloro con ácido o amoniaco libera gases tóxicos." },
  pintura: { label: "pintura o solvente", nivel: "Alto", peligros: ["inflamable", "toxico"], porque: "Sus vapores se encienden con facilidad y son dañinos al respirarlos.", cuidado: "Ciérralo bien y aléjalo del calor y de las llamas." },
  aerosol: { label: "aerosol", nivel: "Medio", peligros: ["inflamable", "reactivo"], porque: "Está a presión y puede explotar con el calor.", cuidado: "No lo perfores ni lo quemes." },
  electronico: { label: "aparato electrónico", nivel: "Medio", peligros: ["toxico"], porque: "Sus partes pueden tener plomo, mercurio o cadmio.", cuidado: "No lo desarmes ni lo quemes." },
  otro: { label: "residuo peligroso", nivel: "Medio", peligros: ["toxico"], porque: "No se identificó de qué tipo es.", cuidado: "Trátalo con cuidado: usa guantes y lee la etiqueta antes de moverlo." },
};
export const TIPO_PELIGROSO_KEYS = Object.keys(PELIGROSOS) as TipoPeligroso[];
export const normalizarTipo = (v: unknown): TipoPeligroso => (TIPO_PELIGROSO_KEYS.includes(v as TipoPeligroso) ? (v as TipoPeligroso) : "otro");

/** Instrucciones para la IA */
export const FRANJA_PROMPT = `Toxicidad (solo si isAgrochemical es true; en los demás casos usa "no_visible" y cadenas vacías):
   toxicBand: color de la FRANJA TOXICOLÓGICA de la etiqueta: rojo, amarillo, azul o verde. Es una banda horizontal de un solo color que cruza todo el ancho de la etiqueta, casi siempre en su borde inferior, y suele llevar dentro pictogramas y una palabra como PELIGRO, ATENCIÓN, TÓXICO, DAÑINO o CUIDADO. No es el color del envase, de la tapa, del logotipo, del fondo ni de la marca. Si esa franja no se ve, está tapada, rota, desteñida o tienes dudas, responde "no_visible". Nunca la deduzcas del nombre del producto ni de lo que sabes de él.
   toxicBandBox: [ymin, xmin, ymax, xmax] de la franja en escala de 0 a 1000, ajustado solo a la zona de color. Si es "no_visible", responde [].
   labelName: nombre comercial que se lea en la etiqueta. labelActive: ingrediente activo que se lea. Copia solo lo que se lee con claridad; si no, "".
   hazardType: si recyclingCategory es "hazardous" y no es agroquímico, elige: bateria_auto (plomo-ácido), pila, aceite, medicina, foco (fluorescente), cortopunzante, limpieza, pintura (o solvente), aerosol, electronico u otro. En los demás casos, "otro".`;

export const FRANJA_RULES = `Franja de color de los plaguicidas (Resolución 2075 de la Comunidad Andina): rojo = categorías 1 y 2, extremada o altamente peligroso, se vende solo con prescripción de un agrónomo; amarillo = categoría 3, moderadamente peligroso; azul = categoría 4, ligeramente peligroso. La franja verde (categoría IV) es de la clasificación anterior y la norma vigente ya no la usa. Ningún color significa inofensivo. Ante una intoxicación: CIATOX 1800 836 366 (1800 VENENO) o 911.`;

// ---------------------------------------------------------------- lectura del color en la foto
/** Color dominante de la franja a partir de los píxeles (RGBA). null si no hay un color claro */
export function colorDeFranja(data: Uint8ClampedArray): Franja | null {
  const n: Record<Franja, number> = { rojo: 0, amarillo: 0, azul: 0, verde: 0 }; let vivos = 0; const total = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (max < 45 || d / max < 0.35) continue; // negro, blanco y gris: letras, pictogramas y brillos
    const h = (60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360; vivos++;
    if (h < 18 || h >= 335) n.rojo++; else if (h >= 36 && h < 72) n.amarillo++; else if (h >= 85 && h < 172) n.verde++; else if (h >= 190 && h < 262) n.azul++;
  }
  const [top] = (Object.entries(n) as [Franja, number][]).sort((a, b) => b[1] - a[1]);
  return vivos > total * 0.25 && top[1] > vivos * 0.6 ? top[0] : null;
}
