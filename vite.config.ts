/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';
import pkg from './package.json' with { type: 'json' };

// Ścieżka bazowa: na GitHub Pages aplikacja działa pod /<nazwa-repo>/.
// Workflow ustawia ją flagą `--base`, lokalnie jest "/".
//
// Tryb „podglad” (npm run build:podglad) buduje jeden samodzielny plik HTML
// z danymi przykładowymi, bez PIN-u i bez service workera — do szybkiego podglądu.
export default defineConfig(({ mode }) => {
  const preview = mode === 'podglad';
  return {
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __PREVIEW__: JSON.stringify(preview),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        disable: preview,
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Budżet',
          short_name: 'Budżet',
          description: 'Rachunki, raty, subskrypcje i wydatki w jednym miejscu.',
          lang: 'pl',
          start_url: '.',
          scope: '.',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#EEF3EF',
          theme_color: '#EEF3EF',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // podzbiory fontów, których polski interfejs nie używa
          globIgnores: ['**/*cyrillic*', '**/*vietnamese*', '**/*math*', '**/*symbols*'],
        },
      }),
      ...(preview ? [viteSingleFile()] : []),
    ],
    build: preview ? { outDir: 'dist-podglad', assetsInlineLimit: Number.MAX_SAFE_INTEGER, copyPublicDir: false } : {},
    test: {
      environment: 'node',
    },
  };
});
