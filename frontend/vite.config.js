import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // сайт на Pages лежит в подпапке
  plugins: [react()],
  server: {
    host: true, // чтобы открывать с телефона
    proxy: { '/api': 'http://127.0.0.1:8000', '/ws': { target: 'ws://127.0.0.1:8000', ws: true } },
  },
  build: {
    target: ['es2020', 'safari15', 'firefox90', 'chrome90', 'edge90'],
    chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
});
