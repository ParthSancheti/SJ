/**
 * Backend adapter — the ONE place the site talks to a server.
 *
 * Every call works offline (local preview) and switches to your backend as soon as
 * the matching env variable is set at build time (.env / hosting dashboard):
 *
 *   VITE_API_BASE=https://api.example.com          → base for all calls below
 *   VITE_REWARD_ENDPOINT=/opening/reward            → POST  { storeCode, game, visitorId }
 *                                                     ←     { rewardId, code, expiresAt? }
 *   VITE_LUCKYBOX_ENDPOINT=/opening/draw-entry      → POST  { storeCode, fullName, mobileNumber, ... }
 *                                                     ←     { submittedAt, status }
 *   VITE_LEAD_ENDPOINT=/opening/lead                → POST  { storeCode, mobileNumber, rewardId, code }
 *   VITE_EVENTS_ENDPOINT=/events                    → beacon { name, props, ts, visitorId }
 *
 * A relative endpoint is joined to VITE_API_BASE; an absolute URL is used as-is.
 * Google Tag Manager / GA4 also receive every event through window.dataLayer.
 */

const env = import.meta.env ?? {};
const BASE = String(env.VITE_API_BASE ?? '').replace(/\/+$/, '');

export function endpoint(key) {
  const raw = env[key];
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  return BASE ? `${BASE}/${String(raw).replace(/^\/+/, '')}` : raw;
}

export function hasBackend(key) {
  return Boolean(endpoint(key));
}

const VISITOR_KEY = 'retobiz:visitor';

/** Anonymous, random, per-device id (no personal data). */
export function visitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = (crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

export async function postJson(key, body, { timeout = 8000 } = {}) {
  const url = endpoint(key);
  if (!url) throw new Error(`No endpoint configured for ${key}`);
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = ctrl ? setTimeout(() => ctrl.abort(), timeout) : 0;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl?.signal,
      credentials: 'omit',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get('content-type') ?? '';
    return type.includes('json') ? res.json() : {};
  } finally {
    if (t) clearTimeout(t);
  }
}

/**
 * Analytics event. Never sends personal fields: pass ids and labels only.
 * Names used: gift_view, gift_open, game_start, game_finish, reward_reveal,
 * reward_whatsapp, draw_form_open, draw_submit, directions_click.
 */
export function track(name, props = {}) {
  const payload = { event: name, ...props };
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  } catch {
    // ignore
  }
  const url = endpoint('VITE_EVENTS_ENDPOINT');
  if (!url) {
    if (env.DEV) console.debug('[track]', name, props);
    return;
  }
  try {
    const body = JSON.stringify({ name, props, ts: Date.now(), visitorId: visitorId() });
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
    else fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } });
  } catch {
    // ignore
  }
}
