import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/.
  base: process.env.GITHUB_PAGES ? '/Clatterworks/' : '/',
  optimizeDeps: { exclude: ['box2d3-wasm'] },
  build: { target: 'es2022' },
  plugins: [
    // Installable app that works offline: the service worker stores the whole
    // game (code, physics wasm, music, sound effects, narration) on first visit.
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Clatterworks',
        short_name: 'Clatterworks',
        description: 'Build a machine. Press Go. Watch it clatter!',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#F3E3C3',
        theme_color: '#F3E3C3',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,json,mp3,png,svg}'],
        // The music tracks are ~2-3 MB each; the default cap is 2 MB.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
});
