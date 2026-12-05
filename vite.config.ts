import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vite';
import { i18nPages } from './scripts/vite-i18n-pages.ts';

const root = import.meta.dirname;
const testAssets = join(root, 'test-assets');
/** Set ENGINE_TEST=1 to include engine-test.html in a production build (local testing only). */
const engineTest = process.env.ENGINE_TEST === '1';

/**
 * Dev/preview-only helpers for engine-test.html:
 *   GET  /__test-assets/<name>  -> streams test-assets/<name>
 *   POST /__save?name=<name>[&append=1] -> writes/appends the body to test-assets/out/<name>
 * Never part of the built site.
 */
function engineTestAssets(): Plugin {
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname.startsWith('/__test-assets/')) {
      const file = resolve(testAssets, decodeURIComponent(url.pathname.slice('/__test-assets/'.length)));
      if (!file.startsWith(testAssets) || !existsSync(file) || !statSync(file).isFile()) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.setHeader('Content-Length', statSync(file).size);
      res.setHeader('Content-Type', 'application/octet-stream');
      createReadStream(file).pipe(res);
      return;
    }
    if (url.pathname === '/__save' && req.method === 'POST') {
      const outDir = join(testAssets, 'out');
      mkdirSync(outDir, { recursive: true });
      const file = join(outDir, basename(url.searchParams.get('name') || 'out.bin'));
      const ws = createWriteStream(file, { flags: url.searchParams.get('append') ? 'a' : 'w' });
      req.pipe(ws);
      ws.on('finish', () => res.end(JSON.stringify({ saved: file })));
      ws.on('error', (e) => {
        res.statusCode = 500;
        res.end(String(e));
      });
      return;
    }
    next();
  };
  return {
    name: 'engine-test-assets',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig(({ command }) => ({
  // Relative base: the site works from any subpath on any static host.
  base: './',
  // The ffmpeg worker is our own module (src/engine/ffmpeg.worker.ts); the core
  // is fetched at runtime from public/ffmpeg/, so @ffmpeg/* never goes through
  // the dep optimizer.
  optimizeDeps: { exclude: ['@ffmpeg/core'] },
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: join(root, 'index.html'),
        ...(engineTest ? { 'engine-test': join(root, 'engine-test.html') } : {}),
      },
    },
  },
  plugins: [i18nPages(), ...(command === 'serve' || engineTest ? [engineTestAssets()] : [])],
}));
