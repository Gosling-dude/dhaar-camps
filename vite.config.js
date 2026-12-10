import { defineConfig } from 'vite';

// Relative base so the same build works at a domain root (Vercel) and under a sub-path (GitHub Pages).
export default defineConfig({
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0 },
});
