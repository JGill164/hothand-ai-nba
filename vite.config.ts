import { defineConfig, type ViteDevServer, type PreviewServer } from 'vite';
import react from '@vitejs/plugin-react';
import handler from './api/[feed].ts';

function mount(server: ViteDevServer | PreviewServer) {
  server.middlewares.use((req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next();
    void handler(req, res).catch(next);
  });
}
export default defineConfig({
  plugins: [
    react(),
    { name: 'hothand-api', configureServer: mount, configurePreviewServer: mount },
  ],
});
