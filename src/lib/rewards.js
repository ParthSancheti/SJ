import { hasBackend, postJson, track, visitorId } from './api.js';

/**
 * Opening gift logic shared by the Lucky Box, Spin Wheel and Scratch Card.
 *
 * - The prize list and odds live in storeData.json → openingRewards (edit there, no code change).
 * - With VITE_REWARD_ENDPOINT set, the server decides the prize and issues the code
 *   (recommended for launch: one code per phone, staff verify at the counter).
 * - Without it, the browser picks by weight and makes a preview code.
 * - One gift per device: every game reveals the same saved gift after the first one.
 */

const KEY = (store) => `retobiz:opening-gift:${store?.tenantMeta?.storeCode ?? 'S002'}`;

export function readSavedGift(store) {
  try {
    const raw = localStorage.getItem(KEY(store));
    if (!raw) return null;
    const g = JSON.parse(raw);
    const reward = rewardById(store, g.rewardId);
    return reward ? { ...g, reward } : null;
  } catch {
    return null;
  }
}

function saveGift(store, gift) {
  try {
    const { reward, ...rest } = gift;
    localStorage.setItem(KEY(store), JSON.stringify(rest));
  } catch {
    // storage blocked: the gift lives in memory for this visit
  }
}

export function clearSavedGift(store) {
  try {
    localStorage.removeItem(KEY(store));
  } catch {
    // ignore
  }
}

export function rewardPool(store) {
  return (store?.openingRewards?.prizes ?? []).filter((p) => p && p.active !== false);
}

export function rewardById(store, id) {
  return rewardPool(store).find((p) => p.id === id) ?? null;
}

function pickWeighted(list) {
  const total = list.reduce((s, p) => s + Math.max(0, Number(p.weight) || 0), 0);
  if (total <= 0) return list[0];
  let r = Math.random() * total;
  for (const p of list) {
    r -= Math.max(0, Number(p.weight) || 0);
    if (r <= 0) return p;
  }
  return list[list.length - 1];
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function previewCode(prefix = 'SJ') {
  let s = '';
  const buf = new Uint32Array(6);
  try {
    crypto.getRandomValues(buf);
  } catch {
    for (let i = 0; i < buf.length; i += 1) buf[i] = Math.floor(Math.random() * 1e9);
  }
  for (let i = 0; i < 6; i += 1) s += ALPHABET[buf[i] % ALPHABET.length];
  return `${prefix}-${s.slice(0, 3)}${s.slice(3)}`;
}

/**
 * Ask for this visitor's gift. Resolves to { reward, code, game, unlockedAt, source }.
 * Already unlocked on this device → returns the same gift (honest, one per visitor).
 */
export async function requestGift(store, game) {
  const saved = readSavedGift(store);
  if (saved) return { ...saved, repeat: true };

  const pool = rewardPool(store);
  if (!pool.length) throw new Error('No opening rewards configured');
  const prefix = store?.openingRewards?.codePrefix ?? 'SJ';

  let gift = null;
  if (hasBackend('VITE_REWARD_ENDPOINT')) {
    try {
      const res = await postJson('VITE_REWARD_ENDPOINT', {
        storeCode: store.tenantMeta.storeCode,
        game,
        visitorId: visitorId(),
      });
      const reward = rewardById(store, res.rewardId) ?? pool[0];
      gift = {
        rewardId: reward.id,
        code: res.code ?? previewCode(prefix),
        expiresAt: res.expiresAt ?? null,
        source: 'server',
      };
    } catch {
      gift = null; // fall through to local preview so the visitor never sees an error
    }
  }
  if (!gift) {
    const reward = pickWeighted(pool);
    gift = { rewardId: reward.id, code: previewCode(prefix), expiresAt: null, source: 'preview' };
  }
  gift = { ...gift, game, unlockedAt: new Date().toISOString() };
  saveGift(store, gift);
  track('reward_reveal', { game, rewardId: gift.rewardId, source: gift.source });
  return { ...gift, reward: rewardById(store, gift.rewardId) };
}
