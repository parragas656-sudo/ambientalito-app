import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'script-defer',
        includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'Ambientalito: clasificador de residuos',
          short_name: 'Ambientalito',
          description: 'Aprende a separar residuos con ayuda de la IA, una calculadora de impacto y un juego.',
          lang: 'es-EC',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: '#020617',
          background_color: '#020617',
          categories: ['education'],
          icons: [
            {src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any'},
            {src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
            {src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
          ],
        },
        workbox: {
          // La versión nueva reemplaza a la anterior sin esperar a que se cierren todas las ventanas
          skipWaiting: true,
          clientsClaim: true,
          globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
          // Piezas opcionales de jsPDF que la app no usa
          globIgnores: ['**/html2canvas*', '**/purify*', '**/index.es-*'],
          // Las respuestas de la IA nunca se guardan en caché
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
              handler: 'StaleWhileRevalidate',
              options: {cacheName: 'fuentes', expiration: {maxEntries: 20, maxAgeSeconds: 31536000}, cacheableResponse: {statuses: [0, 200]}},
            },
            {
              urlPattern: /^https:\/\/images\.unsplash\.com\//,
              handler: 'StaleWhileRevalidate',
              options: {cacheName: 'fotos', expiration: {maxEntries: 20, maxAgeSeconds: 2592000}, cacheableResponse: {statuses: [0, 200]}},
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
