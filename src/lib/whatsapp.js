import { fill } from './format.js';

/**
 * WhatsApp click-to-chat links built from storeData.whatsappTemplates.
 * Every template is interpolated here; components never build message text.
 */

const WA_BASE = 'https://wa.me/';
const DEFAULT_DEMO_NUMBER = '919876543210';

/**
 * Normalise any phone/WhatsApp input into clean E.164 digits without '+' (as wa.me requires).
 * Strips formatting, normalises 10-digit Indian numbers to `91...`, and replaces all-zero
 * or malformed demo numbers (e.g. `910000000000`) with a valid-format demo fallback.
 */
export function normaliseNumber(raw, fallback = DEFAULT_DEMO_NUMBER) {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (/^[6-9]\d{9}$/.test(digits)) digits = `91${digits}`;
  const isAllZero = /^0+$/.test(digits) || /^910+$/.test(digits);
  const isMalformed = digits.length < 10 || digits.length > 15 || isAllZero;
  return isMalformed ? fallback : digits;
}

export function waLink(number, text) {
  const n = normaliseNumber(number);
  const cleanedText = typeof text === 'string' ? text.trim() : '';
  const q = cleanedText ? `?text=${encodeURIComponent(cleanedText)}` : '';
  return `${WA_BASE}${n}${q}`;
}

function canonicalBaseUrl(store) {
  return String(store?.tenantMeta?.shareUrl ?? '').replace(/\/+$/, '');
}

/** Deep link back to a product: opens its Quick View on load. */
export function productPageUrl(store, sku) {
  const base = store?.tenantMeta?.shareUrl ?? '';
  try {
    const url = new URL(base);
    url.searchParams.set('sku', sku);
    return url.toString();
  } catch {
    return `${base}?sku=${encodeURIComponent(sku)}`;
  }
}

/** Canonical offer detail URL anchored to tenantMeta.shareUrl. */
export function offerPageUrl(store, offerId) {
  const base = canonicalBaseUrl(store);
  const slug = encodeURIComponent(offerId ?? '');
  return base ? `${base}/offer/${slug}` : `/offer/${slug}`;
}

function lookups(store) {
  const categories = Object.fromEntries((store?.categories ?? []).map((c) => [c.id, c.name]));
  const collections = Object.fromEntries((store?.collections ?? []).map((c) => [c.id, c.name]));
  return { categories, collections };
}

function resolveProductRecord(store, product) {
  if (!product) return null;
  const fromCatalogue = (store?.catalogue ?? []).find((p) => p.sku === product.sku);
  return fromCatalogue ?? product;
}

function resolveOfferRecord(store, offer) {
  if (!offer) return null;
  const fromStore = (store?.activeOffers ?? []).find((o) => o.id === offer.id);
  return fromStore ?? offer;
}

function resolveOfferCategoryId(store, offer) {
  if (offer?.detail?.category) return offer.detail.category;
  for (const visualId of offer?.visual ?? []) {
    const match = (store?.catalogue ?? []).find((p) => p.sku === visualId);
    if (match?.category) return match.category;
  }
  return '';
}

function appendContext(text, parts) {
  const meta = parts.filter(Boolean).join(' · ');
  return meta ? `${text}\n${meta}` : text;
}

/**
 * Single WhatsApp URL builder across products, offers, launch RSVP, shortlist and general enquiries.
 * @param {object} store
 * @param {{kind:'product';product:object}|{kind:'offer';offer:object}|{kind:'launch'}|{kind:'shortlist';products:object[]}|{kind:'general'}} context
 */
export function buildWhatsAppUrl(store, context = { kind: 'general' }) {
  const meta = store?.tenantMeta ?? {};
  const templates = store?.whatsappTemplates ?? {};
  const brandName = meta.brandName ?? '';
  const storeCode = meta.storeCode ?? '';
  const pageUrl = meta.shareUrl ?? '';
  const { categories, collections } = lookups(store);

  let text = '';

  switch (context?.kind) {
    case 'product': {
      const product = resolveProductRecord(store, context.product);
      if (!product) {
        text = appendContext(
          fill(templates.generalEnquiry, { brandName, storeCode, pageUrl }),
          [storeCode ? `Store: ${storeCode}` : null, pageUrl ? `Link: ${pageUrl}` : null],
        );
        break;
      }
      const category = categories[product.category] ?? product.category ?? '';
      const collection = collections[product.collectionId] ?? product.collectionId ?? '';
      const url = productPageUrl(store, product.sku);
      const body = fill(templates.productEnquiry, {
        brandName,
        productName: product.name,
        sku: product.sku,
        category,
        collection,
        pageUrl: url,
        storeCode,
      });
      text = storeCode && !body.includes(storeCode) ? appendContext(body, [`Store: ${storeCode}`]) : body;
      break;
    }

    case 'offer': {
      const offer = resolveOfferRecord(store, context.offer);
      const catId = resolveOfferCategoryId(store, offer);
      const category = categories[catId] ?? catId;
      const offerTitle = offer?.title ?? '';
      const url = offer?.id ? offerPageUrl(store, offer.id) : pageUrl;
      const body = fill(templates.offerEnquiry, {
        brandName,
        offerTitle,
        category,
        storeCode,
        pageUrl: url,
      });
      text = appendContext(body, [
        category ? `Category: ${category}` : null,
        storeCode ? `Store: ${storeCode}` : null,
        url ? `Link: ${url}` : null,
      ]);
      break;
    }

    case 'launch': {
      const body = fill(templates.launchRsvp, { brandName, storeCode, pageUrl });
      text = appendContext(body, [
        storeCode ? `Store: ${storeCode}` : null,
        pageUrl ? `Link: ${pageUrl}` : null,
      ]);
      break;
    }

    case 'shortlist': {
      const list = (context.products ?? []).map((p) => resolveProductRecord(store, p)).filter(Boolean);
      const itemList = list
        .map((p) => {
          const cat = categories[p.category] ?? p.category;
          return cat ? `- ${p.name} (${p.sku}, ${cat})` : `- ${p.name} (${p.sku})`;
        })
        .join('\n');
      const body = fill(templates.shortlistEnquiry, {
        brandName,
        itemList,
        storeCode,
        pageUrl,
      });
      text = appendContext(body, [
        storeCode ? `Store: ${storeCode}` : null,
        pageUrl ? `Link: ${pageUrl}` : null,
      ]);
      break;
    }

    case 'general':
    default: {
      const body = fill(templates.generalEnquiry, { brandName, storeCode, pageUrl });
      text = appendContext(body, [
        storeCode ? `Store: ${storeCode}` : null,
        pageUrl ? `Link: ${pageUrl}` : null,
      ]);
      break;
    }
  }

  return waLink(normaliseNumber(meta.whatsappNumber), text);
}

export function productEnquiryLink(store, product) {
  return buildWhatsAppUrl(store, { kind: 'product', product });
}

export function generalEnquiryLink(store) {
  return buildWhatsAppUrl(store, { kind: 'general' });
}

export function offerEnquiryLink(store, offer) {
  return buildWhatsAppUrl(store, { kind: 'offer', offer });
}

export function launchRsvpLink(store) {
  return buildWhatsAppUrl(store, { kind: 'launch' });
}

export function shortlistEnquiryLink(store, products) {
  return buildWhatsAppUrl(store, { kind: 'shortlist', products });
}

/**
 * Resolve a whatsappTemplateKey to a link, with whatever context the caller has
 * (a product for productEnquiry, an offer for offerEnquiry).
 */
export function templateLink(store, key, context = {}) {
  switch (key) {
    case 'productEnquiry': {
      const product =
        context.product ?? store?.catalogue?.find((p) => p.sku === store?.featured3dPiece?.sku);
      return product
        ? buildWhatsAppUrl(store, { kind: 'product', product })
        : buildWhatsAppUrl(store, { kind: 'general' });
    }
    case 'offerEnquiry':
      return buildWhatsAppUrl(store, { kind: 'offer', offer: context.offer });
    case 'launchRsvp':
      return buildWhatsAppUrl(store, { kind: 'launch' });
    case 'shortlistEnquiry':
      return buildWhatsAppUrl(store, { kind: 'shortlist', products: context.products ?? [] });
    case 'generalEnquiry':
    default:
      return buildWhatsAppUrl(store, { kind: 'general' });
  }
}
