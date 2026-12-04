import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The native file watcher misses edits on this Windows drive, so Vite kept serving stale modules.
    watch: { usePolling: true, interval: 300 },
    proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, '') } },
  },
});
