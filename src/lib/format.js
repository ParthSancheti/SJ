/**
 * Replace {token} placeholders. Unknown tokens are left as-is so a missing
 * value is visible in QA instead of silently disappearing.
 */
export function fill(template, values = {}) {
  if (typeof template !== 'string') return '';
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    values[key] !== undefined && values[key] !== null ? String(values[key]) : match,
  );
}

const dateFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

/** "2026-12-12" → "12 Dec" (en-IN). Returns '' for missing dates. */
export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '' : dateFormatter.format(d);
}

/** Date range for offers: "12 Dec – 13 Dec" or a single date. */
export function formatRange(from, to) {
  const a = formatDate(from);
  const b = formatDate(to);
  if (a && b && a !== b) return `${a} – ${b}`;
  return a || b;
}

/** True when an offer is still current (no end date, or ends today or later). */
export function isCurrent(validTo, now = new Date()) {
  if (!validTo) return true;
  const end = new Date(`${validTo}T23:59:59`);
  return end.getTime() >= now.getTime();
}

/** "10:30" → "10:30 am" in en-IN style. */
export function formatTime(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  if (Number.isNaN(h)) return hhmm;
  const d = new Date(2000, 0, 1, h, m || 0);
  return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(d);
}
