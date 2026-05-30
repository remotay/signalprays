import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Single-page browser game. React powers DOM overlays; Phaser owns the canvas.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4096,
  },
});
