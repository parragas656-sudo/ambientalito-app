// Perfiles de uso. El servidor solo acepta estas claves; nunca recibe datos personales.
export type ProfileId = "agronomia" | "ambiental" | "agroecologia" | "invitado";

export const PROFILE_IDS: ProfileId[] = ["agronomia", "ambiental", "agroecologia", "invitado"];

export const isProfileId = (value: unknown): value is ProfileId => PROFILE_IDS.includes(value as ProfileId);

const COMMON = "El propósito es siempre el mismo: evitar el residuo, separarlo, aprovecharlo o reciclarlo, cuidar el ambiente y gestionarlo hasta su disposición final. Lo que cambia es el enfoque. No fuerces la relación con la carrera si el residuo o la pregunta no tiene que ver.";

const FOCUS: Record<ProfileId, string> = {
  agronomia: "La persona estudia Agronomía. Enfoca la respuesta en el cultivo: envases de agroquímicos y fertilizantes, triple lavado, plásticos agrícolas, restos de cosecha y protección del suelo y el agua. Usa vocabulario técnico.",
  ambiental: "La persona estudia Ingeniería Ambiental. Enfoca la respuesta en la gestión integral de residuos: caracterización, jerarquía, norma aplicable, gestores autorizados, emisiones e impactos. Usa vocabulario técnico.",
  agroecologia: "La persona estudia Agroecología. Enfoca la respuesta en cerrar ciclos en la finca: compostaje, cobertura, materia orgánica del suelo, biodiversidad y menor uso de insumos externos. Usa vocabulario técnico.",
  invitado: "La persona usa la app en casa. Enfoca la respuesta en el hogar, con palabras sencillas, sin tecnicismos y con pasos fáciles de hacer.",
};

export const profilePrompt = (id: unknown) => (isProfileId(id) ? `\n\nEnfoque para esta persona: ${FOCUS[id]} ${COMMON}` : "");
