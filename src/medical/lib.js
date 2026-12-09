import { waLink } from '../lib/whatsapp.js';
import { fill } from '../lib/format.js';

/** All WhatsApp URLs for the medical vertical are built here (one place, data-driven). */
export function medWa(store, key, vars = {}) {
  const tpl = store.whatsappTemplates?.[key] ?? store.whatsappTemplates?.general ?? '';
  const text = fill(tpl, { brandName: store.tenantMeta.brandName, ...vars });
  return waLink(store.tenantMeta.whatsappNumber, text);
}

export function offerWa(store, offer) {
  const key = offer.primary?.template ?? 'offer';
  return medWa(store, key, { offerTitle: offer.title, dates: '15–21 Dec' });
}

export function productWa(store, product) {
  return medWa(store, 'product', { productName: product.name });
}

export function offerPath(id) {
  return `/medical/offer/${encodeURIComponent(id)}`;
}

export function shareUrlFor(store, offerId) {
  const base = String(store.tenantMeta.shareUrl ?? '').replace(/\/+$/, '');
  return offerId ? `${base}/offer/${encodeURIComponent(offerId)}` : base;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function istNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const h = Number(get('hour')) % 24;
  return { day: get('weekday'), minutes: h * 60 + Number(get('minute')) };
}

const toMin = (s) => {
  const [h, m] = String(s).split(':').map(Number);
  return h * 60 + (m || 0);
};

export function fmtTime(s) {
  const m = toMin(s);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Live open / closed status in shop time (IST). */
export function openStatus(hours, date = new Date()) {
  const { day, minutes } = istNow(date);
  const week = hours?.week ?? [];
  const today = week.find((d) => d.day === day);
  const slots = today
    ? [[today.open, today.close], today.open2 ? [today.open2, today.close2] : null].filter(Boolean)
    : [];
  for (const [o, c] of slots) {
    if (minutes >= toMin(o) && minutes < toMin(c)) {
      const left = toMin(c) - minutes;
      return { open: true, label: left <= 45 ? `Open · closes ${fmtTime(c)}` : `Open now · till ${fmtTime(c)}`, closingSoon: left <= 45 };
    }
  }
  const later = slots.find(([o]) => toMin(o) > minutes);
  if (later) return { open: false, label: `Closed · opens ${fmtTime(later[0])}` };
  const idx = DAYS.indexOf(day);
  for (let i = 1; i <= 7; i += 1) {
    const next = week.find((d) => d.day === DAYS[(idx + i) % 7]);
    if (next) return { open: false, label: `Closed · opens ${i === 1 ? 'tomorrow' : next.day} ${fmtTime(next.open)}` };
  }
  return { open: false, label: 'Closed' };
}

export function todayKey(date = new Date()) {
  return istNow(date).day;
}

export function daysUntil(iso, date = new Date()) {
  const t = new Date(iso).getTime() - date.getTime();
  return Math.ceil(t / 86400000);
}
