# Ambientalito

App web instalable (PWA) que ayuda a separar residuos: escáner con IA (Gemini), calculadora de impacto, juego y mapa personal.

- **Colores de los tachos:** NTE INEN 2841:2014, clasificación específica.
- **Datos únicos:** categorías, tachos y factores de CO₂ están en `shared/residuos.ts`. Los factores vienen de EPA WARM v16 y son referenciales.
- **Normas:** están en `shared/normas.ts`, con enlace y fecha de revisión. La pantalla, el escáner y el chat usan esa misma lista.
- **Perfiles:** Agronomía, Ingeniería Ambiental, Agroecología e Invitado. El contenido está en `src/lib/carreras.ts` y el enfoque de la IA en `shared/perfiles.ts`.
- **Juegos y herramientas por carrera:** están en `src/components/carrera/`. Agronomía tiene dron recolector, inspector de acopio y bitácora; Agroecología, compostera viva, cierra el ciclo y mezcla de compost.
- **Denuncia ciudadana:** está en `src/components/denuncia/`. El texto legal vive en `documento.ts`; el PDF se genera en el dispositivo y los datos personales no se guardan ni se envían.
- **Sin resultados inventados:** si la IA falla, la app lo dice y no guarda nada.
- **Sin conexión:** abren la calculadora, el juego y las ideas. El escáner y el chat necesitan internet.

## Ejecutar en tu computadora

1. `npm install`
2. Crea `.env.local` con `GEMINI_API_KEY="tu clave"`
3. `npm run dev` y abre http://localhost:3000

## Publicar en Vercel

Vercel usa `vercel.json`. Solo necesita la variable `GEMINI_API_KEY`. No crees variables `VITE_*` con claves: ese prefijo puede dejarlas a la vista en el navegador.
