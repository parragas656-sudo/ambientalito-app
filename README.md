# Ambientalito

App web instalable (PWA) que ayuda a separar residuos: escáner con IA (Gemini), calculadora de impacto, juego y mapa personal.

- **Colores de los tachos:** NTE INEN 2841:2014, clasificación específica.
- **Datos únicos:** categorías, tachos y factores de CO₂ están en `shared/residuos.ts`. Los factores son referenciales.
- **Sin resultados inventados:** si la IA falla, la app lo dice y no guarda nada.
- **Sin conexión:** abren la calculadora, el juego y las ideas. El escáner y el chat necesitan internet.

## Ejecutar en tu computadora

1. `npm install`
2. Crea `.env.local` con `GEMINI_API_KEY="tu clave"`
3. `npm run dev` y abre http://localhost:3000

## Publicar en Vercel

Vercel usa `vercel.json`. Solo necesita la variable `GEMINI_API_KEY`. No crees variables `VITE_*` con claves: ese prefijo puede dejarlas a la vista en el navegador.
