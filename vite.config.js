import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createApi } from './server/api.js';

// Serve the voice API from the dev server, so `npm run dev` is the whole app.
const voiceApi = {
  name: 'voice-api',
  configureServer(server) {
    const api = createApi();
    server.middlewares.use((req, res, next) => (req.url.startsWith('/api/') ? api(req, res, next) : next()));
  },
};

export default defineConfig({ plugins: [react(), voiceApi] });
