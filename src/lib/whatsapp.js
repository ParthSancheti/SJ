import { fill } from './format.js';

/**
 * WhatsApp click-to-chat links built from storeData.whatsappTemplates.
 * Every template is interpolated here; components never build message text.
 */

const WA_BASE = 'https://wa.me/';

/** Digits only, as wa.me requires (no +, spaces or dashes). */
export function normaliseNumber(raw) {
  return String(raw ?? '').replace(/\D/g, '');
}

export function waLink(number, text) {
  const n = normaliseNumber(number);
  const q = text ? `?text=${encodeURIComponent(text)}` : '';
  return `${WA_BASE}${n}${q}`;
}

/** Deep link back to a product: opens its Quick View on load. */
export function productPageUrl(store, sku) {
  const base = store.tenantMeta.shareUrl;
  try {
    const url = new URL(base);
    url.searchParams.set('sku', sku);
    return url.toString();
  } catch {
    return `${base}?sku=${encodeURIComponent(sku)}`;
  }
}

function lookups(store) {
  const categories = Object.fromEntries(store.categories.map((c) => [c.id, c.name]));
  const collections = Object.fromEntries(store.collections.map((c) => [c.id, c.name]));
  return { categories, collections };
}

export function productEnquiryLink(store, product) {
  const { categories, collections } = lookups(store);
  const text = fill(store.whatsappTemplates.productEnquiry, {
    brandName: store.tenantMeta.brandName,
    productName: product.name,
    sku: product.sku,
    category: categories[product.category] ?? product.category,
    collection: collections[product.collectionId] ?? product.collectionId,
    pageUrl: productPageUrl(store, product.sku),
  });
  return waLink(store.tenantMeta.whatsappNumber, text);
}

export function generalEnquiryLink(store) {
  const text = fill(store.whatsappTemplates.generalEnquiry, {
    brandName: store.tenantMeta.brandName,
  });
  return waLink(store.tenantMeta.whatsappNumber, text);
}

export function offerEnquiryLink(store, offer) {
  const text = fill(store.whatsappTemplates.offerEnquiry, {
    brandName: store.tenantMeta.brandName,
    offerTitle: offer?.title ?? '',
  });
  return waLink(store.tenantMeta.whatsappNumber, text);
}

export function launchRsvpLink(store) {
  const text = fill(store.whatsappTemplates.launchRsvp, {
    brandName: store.tenantMeta.brandName,
  });
  return waLink(store.tenantMeta.whatsappNumber, text);
}

export function shortlistEnquiryLink(store, products) {
  const itemList = products.map((p) => `- ${p.name} (${p.sku})`).join('\n');
  const text = fill(store.whatsappTemplates.shortlistEnquiry, {
    brandName: store.tenantMeta.brandName,
    itemList,
  });
  return waLink(store.tenantMeta.whatsappNumber, text);
}

/**
 * Resolve a whatsappTemplateKey to a link, with whatever context the caller has
 * (a product for productEnquiry, an offer for offerEnquiry).
 */
export function templateLink(store, key, context = {}) {
  switch (key) {
    case 'productEnquiry': {
      const product =
        context.product ?? store.catalogue.find((p) => p.sku === store.featured3dPiece?.sku);
      return product ? productEnquiryLink(store, product) : generalEnquiryLink(store);
    }
    case 'offerEnquiry':
      return offerEnquiryLink(store, context.offer);
    case 'launchRsvp':
      return launchRsvpLink(store);
    case 'shortlistEnquiry':
      return shortlistEnquiryLink(store, context.products ?? []);
    case 'generalEnquiry':
    default:
      return generalEnquiryLink(store);
  }
}
