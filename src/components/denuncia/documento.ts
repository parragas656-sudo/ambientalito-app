// Arma el texto de la denuncia. Requisitos: artículo 187 del Código Orgánico Administrativo
// (identidad del denunciante, relato de los hechos, fecha y, si es posible, presuntos responsables).
// Normas revisadas el 17 de diciembre de 2026.

export type Tipo = "quema" | "calle" | "clandestino" | "vertedero" | "agua" | "peligrosos" | "escombros" | "otro";
export type Autoridad = "gad" | "prefectura" | "mae";

export interface Datos {
  tipo: Tipo | null;
  provincia: string;
  canton: string;
  parroquia: string;
  lugar: string;
  gps: { lat: number; lng: number } | null;
  fecha: string;
  hora: string;
  frecuencia: "una" | "varias" | "siempre" | "";
  sigue: boolean | null;
  relato: string;
  afectaciones: string[];
  cerca: string[];
  responsable: "no" | "si";
  responsableNombre: string;
  autoridad: Autoridad | null;
  /** Deja los datos personales en blanco para llenarlos a mano */
  aMano: boolean;
  nombres: string;
  cedula: string;
  correo: string;
  telefono: string;
  domicilio: string;
  reserva: boolean;
}

export const VACIO: Datos = {
  tipo: null, provincia: "", canton: "", parroquia: "", lugar: "", gps: null, fecha: "", hora: "", frecuencia: "", sigue: null, relato: "",
  afectaciones: [], cerca: [], responsable: "no", responsableNombre: "", autoridad: null, aMano: false, nombres: "", cedula: "", correo: "", telefono: "", domicilio: "", reserva: true,
};

export const PROVINCIAS = ["Azuay", "Bolívar", "Cañar", "Carchi", "Chimborazo", "Cotopaxi", "El Oro", "Esmeraldas", "Galápagos", "Guayas", "Imbabura", "Loja", "Los Ríos", "Manabí", "Morona Santiago", "Napo", "Orellana", "Pastaza", "Pichincha", "Santa Elena", "Santo Domingo de los Tsáchilas", "Sucumbíos", "Tungurahua", "Zamora Chinchipe"];
export const CANTONES_MANABI = ["24 de Mayo", "Bolívar", "Chone", "El Carmen", "Flavio Alfaro", "Jama", "Jaramijó", "Jipijapa", "Junín", "Manta", "Montecristi", "Olmedo", "Paján", "Pedernales", "Pichincha", "Portoviejo", "Puerto López", "Rocafuerte", "San Vicente", "Santa Ana", "Sucre", "Tosagua"];

export const AFECTACIONES = ["Humo", "Malos olores", "Moscas, ratas u otras plagas", "Líquidos que salen de la basura", "Agua contaminada", "Suelo o cultivos dañados", "Animales afectados", "Molestias de salud en vecinos", "Vía o vereda bloqueada"];
export const CERCA = ["Viviendas", "Escuela o colegio", "Centro de salud", "Río, estero o quebrada", "Cultivos", "Playa", "Bosque o área protegida"];

interface TipoInfo { icon: string; nombre: string; ayuda: string; asunto: string; hecho: string; autoridad: Autoridad; normas: string[]; medidas: string[] }

const N = {
  aa54a: "Acuerdo Ministerial 061, artículo 54, literal a): prohíbe disponer residuos o desechos sin la autorización correspondiente.",
  aa54b: "Acuerdo Ministerial 061, artículo 54, literal b): prohíbe disponer residuos en el dominio hídrico público, vías públicas, a cielo abierto, patios, predios, solares, quebradas o cualquier lugar no destinado para ello.",
  aa54c: "Acuerdo Ministerial 061, artículo 54, literal c): prohíbe quemar a cielo abierto residuos y desechos sólidos no peligrosos, peligrosos o especiales.",
  r588: "Reglamento al Código Orgánico del Ambiente, artículo 588: los recipientes con residuos no deben permanecer en vías y sitios públicos fuera de los días y horarios de recolección.",
  r589: "Reglamento al Código Orgánico del Ambiente, artículos 589 y 590: los gobiernos municipales garantizan el barrido y la limpieza de vías y áreas públicas, y la recolección de residuos.",
  r596: "Reglamento al Código Orgánico del Ambiente, artículo 596: prohíbe la disposición final de residuos sin autorización y en vías públicas, a cielo abierto, predios, quebradas o cualquier lugar no destinado para ello.",
  r596b: "Reglamento al Código Orgánico del Ambiente, artículo 596: los gobiernos municipales deben disponer los residuos en rellenos sanitarios u otra alternativa aprobada, y cerrar técnicamente los botaderos existentes.",
  r581: "Reglamento al Código Orgánico del Ambiente, artículos 580 y 581: regulan la viabilidad y los estudios para el cierre técnico de botaderos.",
  r613: "Reglamento al Código Orgánico del Ambiente, artículo 613: prohíbe disponer residuos peligrosos o especiales sin autorización o en lugares no autorizados, y quemarlos a cielo abierto.",
  a84: "Acuerdo MAATE-MAATE-2024-0084-A, artículo 39: prohíbe quemar, enterrar o abandonar envases y plásticos de insumos agrícolas, y acumularlos cerca de cuerpos de agua.",
  c317: "Código Orgánico del Ambiente, artículo 317, numeral 17: es infracción grave incumplir las normas técnicas en el manejo integral de sustancias químicas, residuos y desechos.",
};

export const TIPOS: Record<Tipo, TipoInfo> = {
  quema: { icon: "🔥", nombre: "Quema de basura", ayuda: "Basura, plásticos o envases ardiendo al aire libre", asunto: "quema de residuos a cielo abierto", hecho: "la quema de residuos a cielo abierto", autoridad: "gad", normas: [N.aa54c, N.c317], medidas: ["Que se ordene el cese inmediato de la quema y el retiro de los residuos del lugar."] },
  calle: { icon: "🗑️", nombre: "Basura en calles", ayuda: "Acumulación en vías, veredas o parques", asunto: "acumulación de residuos en la vía o espacio público", hecho: "la acumulación de residuos en la vía o espacio público", autoridad: "gad", normas: [N.r588, N.r589, N.aa54b], medidas: ["Que se retiren los residuos y se limpie el lugar.", "Que se informen los días y horarios de recolección del sector, o se regularice el servicio."] },
  clandestino: { icon: "🚫", nombre: "Botadero clandestino", ayuda: "Terreno, quebrada o camino usado como basurero", asunto: "botadero clandestino de residuos", hecho: "la existencia de un botadero clandestino de residuos", autoridad: "gad", normas: [N.r596, N.aa54a, N.aa54b, N.c317], medidas: ["Que se retiren los residuos y se limpie el lugar.", "Que se impida que se siga botando basura, con control y señalización."] },
  vertedero: { icon: "⛰️", nombre: "Vertedero en mal estado", ayuda: "Botadero o relleno municipal sin control", asunto: "manejo inadecuado de un sitio de disposición final de residuos", hecho: "el manejo inadecuado de un sitio de disposición final de residuos", autoridad: "mae", normas: [N.r596b, N.r581, N.c317], medidas: ["Que se verifique si el sitio cuenta con autorización ambiental y si cumple sus obligaciones.", "Que se exijan las medidas correctivas o el cierre técnico, según corresponda."] },
  agua: { icon: "💧", nombre: "Residuos en ríos o esteros", ayuda: "Basura o líquidos en agua, playas o quebradas", asunto: "disposición de residuos en un cuerpo de agua", hecho: "la disposición de residuos en un cuerpo de agua o en su orilla", autoridad: "gad", normas: [N.r596, N.aa54b, N.c317], medidas: ["Que se retiren los residuos del cuerpo de agua y de sus orillas.", "Que se verifique si hay contaminación del agua."] },
  peligrosos: { icon: "☣️", nombre: "Peligrosos o agroquímicos", ayuda: "Envases de plaguicidas, pilas, aceites, desechos médicos", asunto: "manejo inadecuado de residuos peligrosos o especiales", hecho: "el manejo inadecuado de residuos peligrosos o especiales", autoridad: "mae", normas: [N.r613, N.a84, N.c317], medidas: ["Que se asegure el lugar y que un gestor autorizado retire los residuos."] },
  escombros: { icon: "🧱", nombre: "Escombros", ayuda: "Restos de construcción en lugares no permitidos", asunto: "disposición de escombros en un lugar no autorizado", hecho: "la disposición de escombros en un lugar no autorizado", autoridad: "gad", normas: [N.aa54a, N.aa54b], medidas: ["Que se retiren los escombros y se limpie el lugar."] },
  otro: { icon: "📝", nombre: "Otro problema", ayuda: "Otro mal manejo de residuos", asunto: "manejo inadecuado de residuos", hecho: "un manejo inadecuado de residuos", autoridad: "gad", normas: [N.r596, N.aa54b], medidas: ["Que se corrija la situación y se limpie el lugar."] },
};

export const AUTORIDADES: Record<Autoridad, { nombre: string; porque: string; cargo: (d: Datos) => string[] }> = {
  gad: { nombre: "Municipio", porque: "Es responsable de la basura, la limpieza y la disposición final en el cantón.", cargo: (d) => ["Señor/a Alcalde/sa", `Gobierno Autónomo Descentralizado Municipal de ${d.canton || "________"}`] },
  prefectura: { nombre: "Prefectura", porque: "Controla la contaminación de actividades y empresas cuando está acreditada como autoridad ambiental.", cargo: (d) => ["Señor/a Prefecto/a", `Gobierno Autónomo Descentralizado Provincial de ${d.provincia || "________"}`] },
  mae: { nombre: "Ministerio de Ambiente y Energía", porque: "Controla los rellenos y botaderos municipales, y los residuos peligrosos.", cargo: (d) => ["Señor/a Director/a Zonal", `Ministerio de Ambiente y Energía, con jurisdicción en ${d.provincia || "________"}`] },
};

export interface Seccion { titulo: string; parrafos?: string[]; lista?: string[] }
export interface Documento { titulo: string; lugarFecha: string; destinatario: string[]; asunto: string; saludo: string; secciones: Seccion[]; firma: string[] }

const linea = (v: string, n = 28) => v.trim() || "_".repeat(n);
const fechaLarga = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" });
};
const unir = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} y ${a[a.length - 1]}`);
const cierra = (t: string) => { const s = t.trim().replace(/\s+/g, " "); return /[.!?]$/.test(s) ? s : `${s}.`; };

export function armarDenuncia(d: Datos, fotos: number, hoy: string): Documento {
  const t = TIPOS[d.tipo ?? "otro"];
  const aut = d.autoridad ?? t.autoridad;
  const enBlanco = d.aMano;
  const v = (x: string, n?: number) => linea(enBlanco ? "" : x, n);
  const ubicacion = [d.lugar.trim(), d.parroquia.trim() && `parroquia ${d.parroquia.trim()}`, `cantón ${d.canton.trim()}`, `provincia de ${d.provincia}`].filter(Boolean).join(", ");
  const frecuencia = d.frecuencia === "varias" ? " He observado esta situación varias veces." : d.frecuencia === "siempre" ? " Esta situación se repite casi todos los días." : "";
  const sigue = d.sigue === true ? " A la fecha de esta denuncia, el problema continúa." : d.sigue === false ? " En el momento de presentar esta denuncia, el hecho ya no estaba ocurriendo, pero solicito que se verifiquen sus efectos." : "";

  return {
    titulo: "DENUNCIA CIUDADANA POR PRESUNTA INFRACCIÓN AMBIENTAL",
    lugarFecha: `${d.canton.trim()}, ${fechaLarga(hoy)}`,
    destinatario: [...AUTORIDADES[aut].cargo(d), "Presente."],
    asunto: `Denuncia por ${t.asunto}`,
    saludo: "De mi consideración:",
    secciones: [
      {
        titulo: "1. Datos de la persona denunciante",
        parrafos: [`Yo, ${v(d.nombres, 45)}, con cédula de identidad ${v(d.cedula, 18)} y domicilio en ${v(d.domicilio, 45)}, por mis propios derechos, presento esta denuncia con base en los siguientes hechos.`],
      },
      {
        titulo: "2. Hechos que denuncio",
        parrafos: [
          `El ${fechaLarga(d.fecha)}${d.hora ? `, aproximadamente a las ${d.hora}` : ""}, constaté ${t.hecho} en el siguiente lugar: ${ubicacion}.${d.gps ? ` Coordenadas aproximadas: ${d.gps.lat.toFixed(6)}, ${d.gps.lng.toFixed(6)}.` : ""}`,
          cierra(d.relato),
          ...(`${frecuencia}${sigue}`.trim() ? [`${frecuencia}${sigue}`.trim()] : []),
        ],
      },
      ...(d.afectaciones.length || d.cerca.length
        ? [{
            titulo: "3. Efectos observados y entorno",
            parrafos: [
              ...(d.afectaciones.length ? [`En el lugar se aprecia lo siguiente: ${unir(d.afectaciones.map((a) => a.toLowerCase()))}.`] : []),
              ...(d.cerca.length ? [`Cerca del sitio hay: ${unir(d.cerca.map((a) => a.toLowerCase()))}.`] : []),
            ],
          }]
        : []),
      {
        titulo: "Presuntos responsables",
        parrafos: [d.responsable === "si" && d.responsableNombre.trim()
          ? `Señalo como presunto responsable a: ${cierra(d.responsableNombre)} Corresponde a la autoridad verificar esta información y determinar las responsabilidades, con respeto al debido proceso.`
          : "Desconozco la identidad de los responsables. Solicito que la autoridad la determine en su investigación."],
      },
      {
        titulo: "Fundamentos de derecho",
        lista: [
          "Constitución de la República, artículos 14 y 66, numeral 27: derecho a vivir en un ambiente sano, ecológicamente equilibrado y libre de contaminación.",
          "Constitución de la República, artículo 66, numeral 23: derecho a dirigir quejas y peticiones a las autoridades y a recibir respuestas motivadas.",
          "Constitución de la República, artículos 71 y 83, numeral 6: toda persona puede exigir el respeto a los derechos de la naturaleza y tiene el deber de preservar un ambiente sano.",
          "Código Orgánico del Ambiente, artículo 304: cualquier persona puede denunciar las violaciones a la normativa ambiental y a los derechos de la naturaleza.",
          ...(aut === "gad" || d.tipo === "vertedero" ? ["Constitución de la República, artículo 264, numeral 4; COOTAD, artículo 55, literal d); y Código Orgánico del Ambiente, artículo 231, numeral 2: el manejo de residuos sólidos no peligrosos es competencia de los gobiernos municipales."] : []),
          ...t.normas,
          "Código Orgánico Administrativo, artículos 175, 183 y 187: la denuncia permite que la administración disponga actuaciones previas e inicie de oficio el procedimiento.",
        ],
      },
      {
        titulo: "Petición",
        parrafos: ["Por lo expuesto, solicito:"],
        lista: [
          "Que se admita esta denuncia y se realice una inspección técnica en el lugar.",
          ...t.medidas,
          "Que, de confirmarse los hechos, se inicie el procedimiento administrativo sancionador que corresponda.",
          "Que, si hay presunción de delito ambiental, se remita la información a la Fiscalía, según el artículo 302 del Código Orgánico del Ambiente.",
          "Que, si esta autoridad no es competente, remita la denuncia a la que corresponda y me lo informe.",
          "Que se me comunique la decisión de iniciar o no el procedimiento, como dispone el artículo 187 del Código Orgánico Administrativo.",
        ],
      },
      {
        titulo: "Pruebas y anexos",
        parrafos: [fotos ? `Adjunto ${fotos} ${fotos === 1 ? "fotografía" : "fotografías"} del lugar, que constan al final de este documento.` : "Solicito que la inspección técnica se considere como medio de prueba."],
      },
      {
        titulo: "Notificaciones",
        parrafos: [
          `Recibiré notificaciones en el correo electrónico ${v(d.correo, 34)}${enBlanco || d.telefono.trim() ? ` y en el teléfono ${v(d.telefono, 18)}` : ""}.`,
          ...(d.reserva ? ["Solicito que mis datos personales se traten de forma reservada y se usen solo para este trámite, conforme a la Ley Orgánica de Protección de Datos Personales."] : []),
          "Declaro que lo relatado corresponde a lo que observé.",
        ],
      },
    ].map((s, i) => ({ ...s, titulo: `${i + 1}. ${s.titulo.replace(/^\d+\.\s*/, "")}` })),
    firma: ["Atentamente,", "", "______________________________", enBlanco ? "Nombre: ______________________" : d.nombres.trim(), `C. I. ${enBlanco ? "__________________" : d.cedula.trim()}`],
  };
}

export const comoTexto = (doc: Documento) =>
  [doc.titulo, "", doc.lugarFecha, "", ...doc.destinatario, "", `Asunto: ${doc.asunto}`, "", doc.saludo, "",
    ...doc.secciones.flatMap((s) => [s.titulo, ...(s.parrafos ?? []), ...(s.lista ?? []).map((x) => `- ${x}`), ""]), ...doc.firma].join("\n");

/** Dígito verificador de la cédula ecuatoriana */
export function cedulaValida(c: string): boolean {
  if (!/^\d{10}$/.test(c)) return false;
  const p = Number(c.slice(0, 2));
  if (!((p >= 1 && p <= 24) || p === 30) || Number(c[2]) > 5) return false;
  const sum = [...c.slice(0, 9)].reduce((s, ch, i) => { const x = Number(ch) * (i % 2 ? 1 : 2); return s + (x > 9 ? x - 9 : x); }, 0);
  return (10 - (sum % 10)) % 10 === Number(c[9]);
}
