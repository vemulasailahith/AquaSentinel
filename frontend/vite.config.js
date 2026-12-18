import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, proxy: { '/api': process.env.API_TARGET || 'http://127.0.0.1:8085', '/v3/api-docs': process.env.API_TARGET || 'http://127.0.0.1:8085' } },
  preview: { port: 4173, proxy: { '/api': process.env.API_TARGET || 'http://127.0.0.1:8085', '/v3/api-docs': process.env.API_TARGET || 'http://127.0.0.1:8085' } },
  build: { rollupOptions: { output: { manualChunks: { maps: ['leaflet'], charts: ['recharts'] } } } },
});
