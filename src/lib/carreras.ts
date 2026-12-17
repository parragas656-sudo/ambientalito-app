// Enfoque de cada perfil. Todos recorren la misma ruta: de evitar el residuo a su disposición final.
import type { ProfileId } from "../../shared/perfiles";
import type { TabId } from "./profile";

export interface RouteStep {
  title: string;
  text: string;
  link?: { tab: TabId; label: string };
}

export interface FocusWaste {
  icon: string;
  name: string;
  use: string;
  final: string;
  /** Color del recipiente o destino */
  color: string;
}

export interface Question {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Career {
  title: string;
  idea: string;
  /** Degradado de la portada */
  hero: string;
  accent: string;
  route: RouteStep[];
  wastes: FocusWaste[];
  quiz: Question[];
  reminders: string[];
}

const BLUE = "#2563eb", GRAY = "#9ca3af", GREEN = "#16a34a", ORANGE = "#f97316", RED = "#dc2626";

export const CAREERS: Record<ProfileId, Career> = {
  agronomia: {
    title: "Del cultivo al centro de acopio",
    idea: "Producir sin dejar agroquímicos ni plásticos en el suelo y el agua.",
    hero: "linear-gradient(135deg, #7c2d12 0%, #b45309 60%, #ca8a04 100%)",
    accent: "#fbbf24",
    route: [
      { title: "Evitar", text: "Calibra el equipo y prepara solo la mezcla que vas a aplicar. Sobra menos producto y usas menos envases." },
      { title: "Separar", text: "Aparta envases de agroquímicos, plásticos de cultivo y restos de cosecha. No los mezcles.", link: { tab: "scanner", label: "Identificar un residuo" } },
      { title: "Preparar", text: "Haz el triple lavado, perfora el envase y aparta las tapas.", link: { tab: "agro", label: "Hacer el triple lavado" } },
      { title: "Guardar", text: "Mantén los envases bajo techo, con llave y lejos de agua, alimentos y animales.", link: { tab: "bitacora", label: "Anotarlos en la bitácora" } },
      { title: "Disposición final", text: "Entrégalos en un centro de acopio primario o a un gestor autorizado. Pide un comprobante." },
    ],
    wastes: [
      { icon: "🧴", name: "Envases de agroquímicos", use: "Triple lavado y perforación. El plástico puede reciclarse por canales autorizados.", final: "Centro de acopio primario", color: ORANGE },
      { icon: "🍌", name: "Fundas, corbatines y protectores", use: "Recógelos del lote, sacúdelos y júntalos secos.", final: "Centro de acopio primario", color: ORANGE },
      { icon: "⚗️", name: "Agroquímico vencido o sobrante", use: "No lo mezcles, no lo viertas y no lo regales. Déjalo en su envase con etiqueta.", final: "Gestor autorizado, como peligroso", color: RED },
      { icon: "🌽", name: "Restos de cosecha", use: "Pica los sanos para cobertura o compost.", final: "De vuelta al suelo", color: GREEN },
      { icon: "♻️", name: "Botellas, latas y cartón de la jornada", use: "No son residuos agrícolas. Límpialos y sepáralos de los envases de agroquímicos.", final: "Tacho azul, blanco o gris", color: BLUE },
    ],
    quiz: [
      { q: "Acabas de vaciar un envase de herbicida. ¿Qué haces primero?", options: ["Lo guardo y lo lavo otro día", "El triple lavado, en ese momento", "Lo entierro al borde del lote"], answer: 1, why: "El producto se seca y cuesta más sacarlo. Enterrar envases está prohibido." },
      { q: "¿Dónde echas el agua del triple lavado?", options: ["En el canal de riego", "En el suelo del patio", "En el tanque de aspersión"], answer: 2, why: "Así se aprovecha en el cultivo y no contamina el agua." },
      { q: "¿Qué haces con las fundas de banano usadas?", options: ["Las llevo a un centro de acopio", "Las quemo con los restos", "Las dejo en el lote"], answer: 0, why: "Quemarlas o abandonarlas está prohibido. Van al acopio de plásticos agrícolas." },
      { q: "Un envase lavado parece limpio. ¿Sirve para guardar agua?", options: ["Sí, si no huele", "Solo para los animales", "No, nunca"], answer: 2, why: "Pueden quedar restos del producto. Por eso se perfora." },
      { q: "¿Las botellas de agua del equipo van con los envases de agroquímicos?", options: ["Sí, todo es plástico", "No, van limpias al tacho azul", "Solo si están aplastadas"], answer: 1, why: "Son reciclables comunes. Si se mezclan, se contaminan y ya no se pueden reciclar igual." },
    ],
    reminders: ["¿Vas a fumigar? Prepara solo la mezcla que necesitas 🌾", "Envase vacío, triple lavado enseguida 💧"],
  },
  ambiental: {
    title: "De la generación a la disposición final",
    idea: "Gestionar los residuos con datos, normas vigentes y la jerarquía correcta.",
    hero: "linear-gradient(135deg, #0c4a6e 0%, #0f766e 60%, #059669 100%)",
    accent: "#5eead4",
    route: [
      { title: "Evitar", text: "Identifica qué se genera y por qué. Reducir en el origen va primero en la jerarquía.", link: { tab: "normas", label: "Ver la base legal" } },
      { title: "Caracterizar", text: "Separa y pesa por tipo para saber cuánto hay de cada residuo.", link: { tab: "calculator", label: "Registrar pesos" } },
      { title: "Separar en la fuente", text: "Usa los colores de la NTE INEN 2841. Los peligrosos van siempre aparte.", link: { tab: "scanner", label: "Identificar un residuo" } },
      { title: "Aprovechar", text: "Recicla o composta lo recuperable y estima el CO₂ evitado con factores de la EPA." },
      { title: "Disposición final", text: "Al relleno sanitario va solo lo que no se puede aprovechar. Lo peligroso, a un gestor autorizado.", link: { tab: "map", label: "Ver tus registros en el mapa" } },
    ],
    wastes: [
      { icon: "🥤", name: "Plásticos y envases multicapa", use: "Limpios y secos se pueden reciclar.", final: "Tacho azul o reciclador de base", color: BLUE },
      { icon: "💻", name: "Aparatos electrónicos", use: "No los desarmes. Contienen metales recuperables y partes peligrosas.", final: "Residuo especial: acopio autorizado", color: ORANGE },
      { icon: "🔋", name: "Pilas, aceites y químicos", use: "Guárdalos por separado, en recipientes cerrados y rotulados.", final: "Gestor autorizado, como peligroso", color: RED },
      { icon: "🧱", name: "Escombros y llantas", use: "Reutiliza lo que esté en buen estado.", final: "Residuo especial: sitio que autorice el municipio", color: ORANGE },
    ],
    quiz: [
      { q: "Según la jerarquía, ¿qué va primero?", options: ["Reciclar", "Prevenir que se genere", "Disponer en relleno sanitario"], answer: 1, why: "El Código Orgánico del Ambiente pone la prevención al inicio y la disposición final al último." },
      { q: "¿De qué color es el recipiente del vidrio y los metales?", options: ["Blanco", "Gris", "Azul"], answer: 0, why: "Así lo indica la clasificación específica de la NTE INEN 2841:2014." },
      { q: "¿Qué norma regula hoy los envases de agroquímicos?", options: ["El Acuerdo 021 de 2013", "El Acuerdo MAATE-2024-0084-A", "La NTE INEN 2841"], answer: 1, why: "Está vigente desde el 20 de febrero de 2025 y derogó el Acuerdo 021." },
      { q: "¿Cómo se interpretan en Ecuador los factores de la EPA?", options: ["Como valores obligatorios", "Como medición exacta", "Como referencia técnica"], answer: 2, why: "Son promedios de Estados Unidos. Hay que declarar esa limitación." },
    ],
    reminders: ["Lo que no se mide no se gestiona: registra tus pesos ⚖️", "¿Dudas de una norma? Está en la sección Normas 📘"],
  },
  agroecologia: {
    title: "De la cosecha de vuelta al suelo",
    idea: "Cerrar ciclos: que los restos de la finca vuelvan como vida al suelo.",
    hero: "linear-gradient(135deg, #14532d 0%, #15803d 55%, #65a30d 100%)",
    accent: "#bef264",
    route: [
      { title: "Evitar", text: "Compra insumos a granel o en envases retornables y prefiere el manejo biológico de plagas." },
      { title: "Separar", text: "Aparta restos vegetales, estiércol y plásticos. Un plástico en la compostera contamina todo el abono.", link: { tab: "scanner", label: "Identificar un residuo" } },
      { title: "Preparar", text: "Pica los restos sanos y combina material seco con material húmedo.", link: { tab: "mezcla", label: "Calcular la mezcla" } },
      { title: "Aprovechar", text: "Composta, usa cobertura o alimenta a los animales.", link: { tab: "upcycling", label: "Ver guías de compost y cobertura" } },
      { title: "Disposición final", text: "Plásticos y envases van al acopio agrícola. Nada se quema ni se entierra.", link: { tab: "agro", label: "Ver a dónde va cada uno" } },
    ],
    wastes: [
      { icon: "🍫", name: "Cáscaras de cacao", use: "Compóstalas antes de devolverlas al cacaotal: frescas pueden propagar enfermedades.", final: "Compost y luego suelo", color: GREEN },
      { icon: "🌽", name: "Rastrojo, hojas y poda", use: "Pícalos y úsalos como cobertura para cuidar la humedad.", final: "Cobertura del suelo", color: GREEN },
      { icon: "🐄", name: "Estiércol", use: "Compóstalo antes de usarlo: fresco puede llevar microbios dañinos.", final: "Compost y luego suelo", color: GREEN },
      { icon: "🌱", name: "Fundas de vivero y piolas plásticas", use: "Reutiliza las que estén sanas. Retira las demás del terreno.", final: "Centro de acopio agrícola", color: ORANGE },
      { icon: "♻️", name: "Botellas, vidrio y cartón de la finca", use: "Reutilízalos en semilleros y conservas. Lo que sobre, limpio y seco, se recicla.", final: "Tacho azul, blanco o gris", color: BLUE },
    ],
    quiz: [
      { q: "Tu compostera huele mal. ¿Qué le falta casi siempre?", options: ["Más agua", "Aire y material seco", "Más restos de cocina"], answer: 1, why: "Sin oxígeno aparece el mal olor. Voltea la pila y agrega hojas secas." },
      { q: "¿Qué haces con el rastrojo sano después de cosechar?", options: ["Lo quemo para limpiar", "Lo boto al río", "Lo dejo como cobertura"], answer: 2, why: "Protege el suelo de la lluvia, guarda humedad y devuelve nutrientes." },
      { q: "¿El estiércol fresco va directo a las hortalizas?", options: ["No, primero se composta", "Sí, mientras más fresco mejor", "Solo en invierno"], answer: 0, why: "Puede llevar microbios que enferman a las personas." },
      { q: "Encuentras plástico en tu compost. ¿Qué haces?", options: ["Lo entierro más hondo", "Lo retiro a mano y lo llevo al acopio", "Espero a que se deshaga"], answer: 1, why: "Se rompe en pedazos pequeños, pero no se vuelve abono." },
      { q: "Tienes cartón limpio y seco. ¿Qué haces con él?", options: ["Compost como material seco, o tacho gris", "Lo quemo", "Lo entierro con las botellas"], answer: 0, why: "Picado y sin cintas ayuda al compost. Si no lo usas, se recicla en el tacho gris." },
    ],
    reminders: ["El rastrojo no es basura: es cobertura 🍂", "¿La compostera huele? Dale aire y hojas secas 🌱"],
  },
  invitado: {
    title: "De tu cocina al tacho correcto",
    idea: "Pequeños hábitos para que tu casa bote menos y separe mejor.",
    hero: "linear-gradient(135deg, #065f46 0%, #0d9488 60%, #0284c7 100%)",
    accent: "#fde047",
    route: [
      { title: "Evitar", text: "Lleva tu funda de tela y compra solo lo que vas a usar." },
      { title: "Separar", text: "Ten tres recipientes: restos de comida, reciclables y lo demás.", link: { tab: "scanner", label: "¿En qué tacho va?" } },
      { title: "Preparar", text: "Vacía, enjuaga y aplasta los envases." },
      { title: "Aprovechar", text: "Composta los restos y entrega lo reciclable a un reciclador de base.", link: { tab: "upcycling", label: "Ver ideas para casa" } },
      { title: "Disposición final", text: "Saca lo no reciclable en el horario de recolección. Pilas y medicinas van aparte." },
    ],
    wastes: [
      { icon: "🥤", name: "Botellas y envases plásticos", use: "Enjuaga, aplasta y tapa.", final: "Tacho azul", color: BLUE },
      { icon: "📦", name: "Papel y cartón", use: "Seco, sin grasa y doblado.", final: "Tacho gris", color: GRAY },
      { icon: "🍎", name: "Restos de comida", use: "Aprovecha primero lo que todavía se come. Lo demás, al compost.", final: "Tacho verde o compostera", color: GREEN },
      { icon: "💊", name: "Pilas y medicinas vencidas", use: "Guárdalas aparte, lejos de los niños.", final: "Punto de recolección autorizado", color: RED },
    ],
    quiz: [
      { q: "La caja de pizza tiene grasa. ¿Va con el cartón?", options: ["Sí, es cartón", "La parte con grasa, no", "Solo si está doblada"], answer: 1, why: "La grasa daña el reciclaje. Recorta la parte limpia y recíclala." },
      { q: "¿Dónde van las pilas usadas?", options: ["Al tacho negro", "Al tacho blanco, con metales", "Aparte, a un punto autorizado"], answer: 2, why: "Son residuos peligrosos: pueden contaminar el suelo y el agua." },
      { q: "¿En qué tacho va un envase Tetra Pak?", options: ["Azul", "Gris", "Verde"], answer: 0, why: "Es multicapa y la norma INEN lo agrupa con los plásticos." },
      { q: "Antes de reciclar una botella, ¿qué haces?", options: ["La boto con líquido", "La vacío y enjuago", "La quemo"], answer: 1, why: "Un envase limpio no daña los demás materiales." },
    ],
    reminders: ["¿No sabes en qué tacho va? Tómale una foto 📷", "Enjuaga, aplasta y al tacho azul 🥤"],
  },
};
