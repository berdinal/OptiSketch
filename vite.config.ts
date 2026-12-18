import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import OpenAI from 'openai';
import { generationRoute } from './services/generationRoute';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'OPENAI_');
  const apiKey = env.OPENAI_API_KEY?.trim();
  const client = apiKey ? new OpenAI({ apiKey, timeout: 90000, maxRetries: 0 }) : null;
  const route = generationRoute(client, env.OPENAI_MODEL?.trim() || undefined);
  const generation: Plugin = {
    name: 'optisketch-generation',
    configureServer(server) { server.middlewares.use('/api/generate', route); },
    configurePreviewServer(server) { server.middlewares.use('/api/generate', route); },
  };
  return {
    base: './',
    server: { port: 3000, host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
    plugins: [react(), generation],
    resolve: { alias: { '@': path.resolve(__dirname, '.') } },
  };
});
