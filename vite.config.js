import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.DECK_API_TARGET || 'http://127.0.0.1:8118',
        // Keep the browser Host so the companion's same-origin check accepts RPC posts.
        changeOrigin: false,
      },
    },
  },
});
