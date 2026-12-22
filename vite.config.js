import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fill, jewelleryTheme, pageFor, writePages } from './scripts/pages.mjs';

/**
 * Title, description, Open Graph and theme colour per page. In dev they are filled for the URL being
 * opened; the build writes one static index.html per address (businesses and their offers).
 */
function pageMeta() {
  let outDir = 'dist';
  let building = false;
  return {
    name: 'retobiz-page-meta',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); building = c.command === 'build'; },
    transformIndexHtml: {
      order: 'pre',
      handler: (html, ctx) => (building ? html : fill(html, pageFor(ctx.originalUrl ?? '/'), jewelleryTheme())),
    },
    closeBundle() {
      if (building) this.info(`${writePages(outDir, readFileSync(join(outDir, 'index.html'), 'utf-8'))} pages with their own link preview`);
    },
  };
}

export default defineConfig({
  plugins: [react(), pageMeta()],
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: {
    target: 'es2020',
    cssTarget: ['chrome111', 'safari16.2', 'firefox113'],
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
  },
});
