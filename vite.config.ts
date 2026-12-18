import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { htmlDefines } from './scripts/vite-html.mjs';

const apiTarget = process.env.VITE_API_TARGET || 'http://127.0.0.1:3204';
const pricesApiTarget = process.env.VITE_PRICES_API_TARGET || 'http://127.0.0.1:3202';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  define: htmlDefines,
  build: {
    target: 'es2022',
    rolldownOptions: {
      input: {
        index: fileURLToPath(new URL('./escolher/index.html', import.meta.url)),
        adminPrecos: fileURLToPath(new URL('./admin/precos/index.html', import.meta.url)),
      },
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              test: /[\\/]node_modules[\\/](react|react-dom|lucide-react)[\\/]/,
            },
            {
              name: 'catalog-data',
              test: /[\\/]src[\\/](escolher[\\/](catalog\.generated|cloudflare-2026|photo-captions)\.json|data[\\/])/,
            },
            {
              name: 'flags',
              test: /[\\/]src[\\/]escolher[\\/]flags[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 3201,
    proxy: {
      '/api/conta/': { target: 'http://127.0.0.1:3203' },
      '/api/metricas-ux': { target: pricesApiTarget },
      '/api/precos': {
        target: pricesApiTarget,
        changeOrigin: true,
      },
      '/api/admin/precos': {
        target: pricesApiTarget,
        changeOrigin: true,
      },
      '/api/prazo-entrega': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/api/solicitar-contato': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
