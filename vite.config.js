import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const storePath = fileURLToPath(new URL('./src/data/storeData.json', import.meta.url));

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/**
 * Injects title, description, Open Graph and theme-colour tags from
 * storeData.json into index.html at dev and build time. WhatsApp and other
 * link previews don't run JavaScript, so these must be in the static HTML.
 */
function storeMetaPlugin() {
  return {
    name: 'retobiz-store-meta',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
      const store = JSON.parse(readFileSync(storePath, 'utf-8'));
      const { tenantMeta } = store;
      const { seo } = tenantMeta;
      const ogImage = new URL(seo.ogImage.src.desktop, tenantMeta.shareUrl).href;
      const tokens = {
        '__STORE_LOCALE__': tenantMeta.locale.split('-')[0],
        '__STORE_TITLE__': seo.title,
        '__STORE_DESCRIPTION__': seo.description,
        '__STORE_URL__': tenantMeta.shareUrl,
        '__STORE_OG_IMAGE__': ogImage,
        '__STORE_OG_ALT__': seo.ogImage.alt,
        '__STORE_NAME__': tenantMeta.brandName,
        '__STORE_OG_LOCALE__': tenantMeta.locale.replace('-', '_'),
        '__STORE_THEME__': store.specialEdition?.previewTheme ?? store.defaultTheme,
      };
      return Object.entries(tokens).reduce(
        (out, [token, value]) => out.split(token).join(escapeHtml(value)),
        html,
      );
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), storeMetaPlugin()],
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
  },
});
