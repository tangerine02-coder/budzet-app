/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// Ścieżka bazowa: na GitHub Pages aplikacja działa pod /<nazwa-repo>/.
// Workflow ustawia ją flagą `--base`, lokalnie jest "/".
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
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
        background_color: '#F3F4F7',
        theme_color: '#F3F4F7',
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
  ],
  test: {
    environment: 'node',
  },
});
