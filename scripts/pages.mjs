import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const data = (f) => JSON.parse(readFileSync(join(root, 'src/data', f), 'utf-8'));
const SITE = 'https://retobiz.in';

/** Everything a link preview needs, per address. WhatsApp does not run JavaScript, so this must be static HTML. */
export function pages() {
  const j = data('storeData.json');
  const m = data('medicalStoreData.json');
  const out = [{
    path: '/', url: `${SITE}/`, name: 'Retobiz', title: 'Retobiz: five local businesses, one platform',
    description: 'Jewellery, medical, influencer, grocery and solar. Open a shop and see it live.',
    image: '/assets/og/home.jpg', alt: 'Five miniature shops on five bright colours', color: '#f4f5f8',
  }];
  const seo = j.tenantMeta.seo;
  const jewel = { url: j.tenantMeta.shareUrl, name: j.tenantMeta.brandName, title: seo.title, description: seo.description, image: seo.ogImage.src.desktop, alt: seo.ogImage.alt, color: '#5a0b1f' };
  for (const path of ['/jewellery', '/S002']) {
    out.push({ ...jewel, path });
    for (const o of j.activeOffers) out.push({ ...jewel, path: `${path}/offer/${o.id}`, url: `${jewel.url}/offer/${o.id}`, title: `${o.title} | ${jewel.name}`, description: o.description });
  }
  for (const o of j.activeOffers) out.push({ ...jewel, path: `/offer/${o.id}`, url: `${jewel.url}/offer/${o.id}`, title: `${o.title} | ${jewel.name}`, description: o.description });
  const rest = [
    [m, 'medical', 'Send a photo of your prescription on WhatsApp and pick up the packed bag, or get it delivered within 3 km of Sinnar bus stand.', 'The Aarogya medical store as a miniature 3D building on mint green', '#a9ecd6', 'Aarogya Medical & Wellness, Sinnar: send your parchi on WhatsApp'],
    [data('influencerData.json'), 'influencer', 'Reel promoter for shops in Sinnar and Nashik. See his brand reels, make your own hook and book on DM.', 'Ashish Lagad smiling, on electric blue', '#263eff'],
    [data('groceryData.json'), 'grocery', 'Tap what you need, the list builds itself, send it on WhatsApp. Weighed, packed and delivered in Sinnar.', 'A jute bag overflowing with groceries on lime green', '#cfee62'],
    [data('solarData.json'), 'solar', 'Enter your light bill and see system size, panels, savings and subsidy status, with the maths shown. No phone number needed.', 'A 3D home with ten solar panels against a blue sky', '#7cc0fa'],
  ];
  for (const [d, id, description, alt, color, title = d.tenantMeta.pageTitle] of rest) {
    const base = { url: d.tenantMeta.shareUrl, name: d.tenantMeta.brandName, title, description, image: `/assets/og/${id}.jpg`, alt, color };
    out.push({ ...base, path: `/${id}` });
    for (const o of d.activeOffers) out.push({ ...base, path: `/${id}/offer/${o.id}`, url: `${base.url}/offer/${o.id}`, title: `${o.title} | ${base.name}`, description: o.summary });
  }
  return out;
}

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function fill(html, p, theme) {
  const t = {
    __PAGE_TITLE__: p.title, __PAGE_DESCRIPTION__: p.description, __PAGE_URL__: p.url, __PAGE_NAME__: p.name,
    __PAGE_IMAGE__: new URL(p.image, SITE).href, __PAGE_ALT__: p.alt, __PAGE_COLOR__: p.color, __JEWELLERY_THEME__: theme,
  };
  return Object.entries(t).reduce((h, [k, v]) => h.split(k).join(esc(v)), html);
}

export const jewelleryTheme = () => { const j = data('storeData.json'); return j.specialEdition?.previewTheme ?? j.defaultTheme; };

/** Which page's tags the dev server should show for a URL. */
export function pageFor(url) {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  const all = pages();
  return all.find((p) => p.path === path) ?? all.filter((p) => p.path !== '/').find((p) => path.startsWith(`${p.path}/`)) ?? all[0];
}

/** One real index.html per address, so previews are right and shared offer links open on any static host. */
export function writePages(outDir, template) {
  const theme = jewelleryTheme();
  for (const p of pages()) {
    const file = join(outDir, p.path === '/' ? 'index.html' : `${p.path.slice(1)}/index.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, fill(template, p, theme));
  }
  return pages().length;
}
