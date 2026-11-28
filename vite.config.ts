import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/.
  base: process.env.GITHUB_PAGES ? '/Clatterworks/' : '/',
  optimizeDeps: { exclude: ['box2d3-wasm'] },
  build: { target: 'es2022' },
});
