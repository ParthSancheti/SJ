/**
 * The one list of Retobiz verticals. Home, every "Business" menu and the router read from here.
 * `load` is the lazy chunk, also used to prefetch a vertical before the visitor opens it.
 */
export const HOME_PATH = '/';

export const VERTICALS = [
  {
    id: 'jewellery',
    path: '/jewellery',
    thumb: '/assets/home/jewellery-560.webp',
    // older links to the jewellery showroom keep working
    aliases: ['/S002', '/offer'],
    name: 'Jewellery',
    brand: 'Shubham Jewellers',
    title: 'Shubham Jewellers, Sinnar',
    load: () => import('../jewellery/JewelleryApp.jsx'),
  },
  {
    id: 'medical',
    path: '/medical',
    thumb: '/assets/home/medical-560.webp',
    name: 'Medical',
    brand: 'Aarogya Medical',
    title: 'Aarogya Medical & Wellness, Sinnar',
    load: () => import('../medical/MedicalApp.jsx'),
  },
  {
    id: 'influencer',
    path: '/influencer',
    thumb: '/assets/home/influencer-560.webp',
    name: 'Influencer',
    brand: 'Ashish Lagad',
    title: 'Ashish Lagad, reel promoter, Sinnar & Nashik',
    load: () => import('../influencer/InfluencerApp.jsx'),
  },
  {
    id: 'grocery',
    path: '/grocery',
    thumb: '/assets/home/grocery-560.webp',
    name: 'Grocery',
    brand: 'Dhanyaghar Kirana',
    title: 'Dhanyaghar Kirana & Fresh, Sinnar',
    load: () => import('../grocery/GroceryApp.jsx'),
  },
  {
    id: 'solar',
    path: '/solar',
    thumb: '/assets/home/solar-560.webp',
    name: 'Solar',
    brand: 'Oon Solar',
    title: 'Oon Rooftop Solar, Sinnar',
    load: () => import('../solar/SolarApp.jsx'),
  },
];

const under = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

/** Which vertical owns this URL, or null for Home. */
export function verticalFor(pathname) {
  return VERTICALS.find((v) => [v.path, ...(v.aliases ?? [])].some((b) => under(pathname, b))) ?? null;
}

/**
 * Before Home existed, `/` was the jewellery showroom. Links already shared on WhatsApp
 * (`/?sku=SJ-DIA-001`, `/?theme=heera`, `/?mode=details#collection`) still open that showroom.
 */
const LEGACY_KEYS = ['sku', 'theme', 'mode', 'stage'];
export function legacyJewelleryTarget({ pathname, search, hash }) {
  if (pathname !== HOME_PATH) return null;
  const q = new URLSearchParams(search);
  return LEGACY_KEYS.some((k) => q.has(k)) ? `/jewellery${search}${hash}` : null;
}
