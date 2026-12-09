import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

const base = '/battle-wizard-dm-desk/';

export default defineConfig({
  root: fileURLToPath(new URL('./src/renderer', import.meta.url)),
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.png', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Battle Wizard DM Desk',
        short_name: 'DM Desk',
        description: 'A D&D 5e stat block library, encounter builder, combat tracker, and DM screen.',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#140d0a',
        theme_color: '#140d0a',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff,woff2,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
      },
    }),
  ],
  build: {
    outDir: fileURLToPath(new URL('./dist/web', import.meta.url)),
    emptyOutDir: true,
  },
});
