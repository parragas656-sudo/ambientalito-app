// Normas y fuentes que respaldan la app. Última revisión completa: ver REVIEWED_ON.
// Al actualizar una norma, cambia también la fecha de revisión.

export const REVIEWED_ON = "17 de diciembre de 2026";

export interface Norma {
  id: string;
  name: string;
  published: string;
  /** Qué aporta y cómo se usa en la app */
  use: string;
  url: string;
  status?: { text: string; tone: "new" | "warn" };
}

export const ECUADOR: Norma[] = [
  {
    id: "coa",
    name: "Código Orgánico del Ambiente (COA)",
    published: "Registro Oficial, Suplemento 983, 12 de abril de 2017",
    use: "Base de la gestión de residuos. El artículo 226 fija la jerarquía: primero evitar el residuo y, al final, disponerlo. El artículo 231 reparte las responsabilidades.",
    url: "https://www.gob.ec/regulaciones/codigo-organico-ambiente-1",
  },
  {
    id: "rcoa",
    name: "Reglamento al Código Orgánico del Ambiente",
    published: "Decreto 752. Registro Oficial, Suplemento 507, 12 de junio de 2019",
    use: "Detalla cómo se manejan los residuos no peligrosos, especiales y peligrosos. Ha tenido reformas: consulta siempre la versión codificada.",
    url: "https://www.gob.ec/regulaciones/reglamento-al-codigo-organico-ambiente-0",
  },
  {
    id: "loeci",
    name: "Ley Orgánica de Economía Circular Inclusiva",
    published: "Registro Oficial, Suplemento 488, 6 de julio de 2021",
    use: "Promueve que los materiales vuelvan al ciclo productivo e incluye a los recicladores de base.",
    url: "https://leap.unep.org/en/countries/ec/national-legislation/ley-organica-de-economia-circular-inclusiva",
  },
  {
    id: "reg-loeci",
    name: "Reglamento a la Ley de Economía Circular Inclusiva",
    published: "Decreto 844. Registro Oficial, Tercer Suplemento 379, 22 de agosto de 2023",
    use: "Pone en primer lugar la prevención y la reducción de residuos.",
    url: "https://ecuadorcircular.org/wp-content/uploads/2024/01/Reglamento-a-la-Ley-de-Economia-Circular-.pdf",
  },
  {
    id: "plasticos",
    name: "Ley de plásticos de un solo uso",
    published: "Registro Oficial, Tercer Suplemento 354, 21 de diciembre de 2020",
    use: "Busca reducir de forma progresiva los plásticos de un solo uso.",
    url: "https://www.gob.ec/regulaciones/354-expidase-ley-organica-racionalizacion-reutilizacion-reduccion-plasticos-uso",
  },
  {
    id: "plan-plasticos",
    name: "Plan Nacional de Reducción de Residuos Plásticos",
    published: "Acuerdo MAE-MAE-2026-0108-AM. Registro Oficial, Segundo Suplemento 410, 16 de noviembre de 2026",
    use: "Meta: reducir al menos 19 % hasta 2040, frente a 2026, los residuos plásticos que llegan a disposición final. Incluye la separación en la fuente.",
    url: "https://www.lexis.com.ec/noticias/registro-oficial-del-dia-se-expide-el-plan-nacional-de-reduccion-de-residuos-plasticos-con-metas-al-2040",
    status: { text: "Nuevo", tone: "new" },
  },
  {
    id: "agro",
    name: "Plásticos de insumos de uso agrícola",
    published: "Acuerdo MAATE-MAATE-2024-0084-A. Registro Oficial, Segundo Suplemento 748, 20 de febrero de 2025",
    use: "Regula envases de agroquímicos y fertilizantes, fundas, corbatines, protectores y plástico de invernadero. Define el triple lavado y la entrega en acopio.",
    url: "https://www.ambienteyenergia.gob.ec/ambiente/wp-content/uploads/sites/2/downloads/2025/01/ACUERDO-Nro.-MAATE-MAATE-2024-0084-A.pdf",
    status: { text: "Reemplaza al Acuerdo 021 de 2013", tone: "new" },
  },
  {
    id: "can2075",
    name: "Franja de toxicidad de los plaguicidas",
    published: "Resolución 2075 de la Comunidad Andina, 2 de agosto de 2019. Complementa la Decisión 804",
    use: "Fija el color de la etiqueta: rojo (categorías 1 y 2), amarillo (3) y azul (4). El escáner lee esa franja. La verde es de la clasificación anterior.",
    url: "https://www.comunidadandina.org/DocOficialesFiles/Gacetas/Gaceta%203709.pdf",
  },
  {
    id: "inen2841",
    name: "NTE INEN 2841: colores de los recipientes",
    published: "Primera edición, marzo de 2014. Norma voluntaria",
    use: "Define el color de cada tacho. La app usa su clasificación específica. No encontramos una edición más reciente.",
    url: "https://gptsachila.gob.ec/estudioambiental2/documentos/Biblioteca/Normativa%20Ambiental/INEN%202841_Norma%20de%20colores.pdf",
  },
  {
    id: "plan-girs",
    name: "Plan Nacional de Gestión Integral de Residuos",
    published: "Propuesta, versión 1, septiembre de 2026",
    use: "Anuncia hacia dónde irá la política de residuos. La app no lo aplica porque no es obligatorio todavía.",
    url: "https://www.ambienteyenergia.gob.ec/ambiente/wp-content/uploads/sites/2/2026/09/Propuesta-del-Plan-Nacional-GIRS.pdf",
    status: { text: "Borrador: aún no vigente", tone: "warn" },
  },
];

export const EPA: Norma[] = [
  {
    id: "warm",
    name: "WARM v16: envases y embalajes",
    published: "EPA-530-R-23-021, diciembre de 2023",
    use: "Factores de CO₂ de vidrio, metales, papel y cartón.",
    url: "https://www.epa.gov/system/files/documents/2023-12/warm_containers_packaging_and_non-durable_goods_materials_v16_dec.pdf",
  },
  {
    id: "warm-mp",
    name: "WARM v16: prácticas de manejo",
    published: "Diciembre de 2023",
    use: "Factores de reciclaje de plásticos, compostaje y relleno sanitario.",
    url: "https://www.epa.gov/system/files/documents/2024-01/warm_management_practices_v16_dec.pdf",
  },
  {
    id: "equiv",
    name: "Calculadora de equivalencias de gases de efecto invernadero",
    published: "Actualizada en agosto de 2026",
    use: "Convierte el CO₂ en kilómetros en auto y días de un árbol.",
    url: "https://www.epa.gov/energy/ghg-equivalencies-calculator-calculations-and-references",
  },
  {
    id: "food-scale",
    name: "Escala de alimentos desperdiciados (Wasted Food Scale)",
    published: "Octubre de 2023. Reemplaza a la jerarquía anterior",
    use: "Orden recomendado para los restos de comida: evitar, donar, alimentar animales y compostar antes que enviarlos al relleno.",
    url: "https://www.epa.gov/sustainable-management-food/wasted-food-scale",
  },
];

/** Resumen para los modelos de IA: así el escáner y el chat citan las mismas normas que la app */
export const NORMAS_PROMPT = [...ECUADOR, ...EPA].map((n) => `- ${n.name} (${n.published})${n.status ? ` [${n.status.text}]` : ""}`).join("\n");

export const AGRO_RULES = `Residuos agrícolas en Ecuador (Acuerdo MAATE-MAATE-2024-0084-A, vigente desde el 20 de febrero de 2025; derogó el Acuerdo 021 de 2013, que ya no se debe citar como vigente):
- Regula envases de agroquímicos, fertilizantes y coadyuvantes con triple lavado, corbatines, protectores, plástico de invernadero y fundas o mangas plásticas para control de plagas.
- Triple lavado (Anexo III): inmediatamente después de usar el producto, vaciar el envase; llenarlo con agua al 25 %; cerrar y agitar 30 segundos; verter el agua en el tanque de aspersión; repetir hasta completar tres veces. Después perforar el fondo y los costados. Las tapas se lavan y se entregan aparte.
- Se entregan en un punto o centro de acopio primario, a un gestor autorizado o en campañas del productor. Nunca en el tacho común.
- Está prohibido quemarlos a cielo abierto, enterrarlos, abandonarlos, llevarlos a botaderos o rellenos sanitarios y reutilizarlos para agua, alimentos o medicinas.
- Si no se hizo el triple lavado, se inutiliza igual y se trata como peligroso con un gestor autorizado.`;
