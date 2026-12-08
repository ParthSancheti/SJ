import { hasBackend, postJson, track, visitorId } from './api.js';

/**
 * Opening gift logic shared by the Lucky Box, Spin Wheel and Scratch Card.
 *
 * - The prize list and odds live in storeData.json → openingRewards (edit there, no code change).
 * - With VITE_REWARD_ENDPOINT set, the server decides the prize and issues the code
 *   (recommended for launch: one code per phone, staff verify at the counter).
 * - Without it, the browser picks by weight and makes a preview code.
 * - Independent gift per game mode: Lucky Box, Spin Wheel and Scratch Card each manage their own reward.
 */

export const GAME_IDS = ['box', 'wheel', 'scratch'];

export function normalizeGame(game) {
  return GAME_IDS.includes(game) ? game : 'box';
}

const KEY = (store, game = 'box') =>
  `retobiz:opening-gift:${store?.tenantMeta?.storeCode ?? 'S002'}:${normalizeGame(game)}`;
const LEGACY_KEY = (store) => `retobiz:opening-gift:${store?.tenantMeta?.storeCode ?? 'S002'}`;

export function readSavedGift(store, game) {
  try {
    if (!game) {
      for (const id of GAME_IDS) {
        const found = readSavedGift(store, id);
        if (found) return found;
      }
      return null;
    }
    const gId = normalizeGame(game);
    let raw = localStorage.getItem(KEY(store, gId));
    if (!raw) {
      const legacyRaw = localStorage.getItem(LEGACY_KEY(store));
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (normalizeGame(legacy?.game) === gId) {
          raw = legacyRaw;
          localStorage.setItem(KEY(store, gId), legacyRaw);
        }
      }
    }
    if (!raw) return null;
    const g = JSON.parse(raw);
    const reward = rewardById(store, g.rewardId);
    return reward ? { ...g, game: gId, reward } : null;
  } catch {
    return null;
  }
}

export function readAllSavedGifts(store) {
  return {
    box: readSavedGift(store, 'box'),
    wheel: readSavedGift(store, 'wheel'),
    scratch: readSavedGift(store, 'scratch'),
  };
}

function saveGift(store, gift, game = gift?.game) {
  try {
    const gId = normalizeGame(game);
    const { reward, ...rest } = gift;
    localStorage.setItem(KEY(store, gId), JSON.stringify({ ...rest, game: gId }));
  } catch {
    // storage blocked: the gift lives in memory for this visit
  }
}

export function clearSavedGift(store, game) {
  try {
    if (game) {
      localStorage.removeItem(KEY(store, normalizeGame(game)));
      return;
    }
    GAME_IDS.forEach((id) => localStorage.removeItem(KEY(store, id)));
    localStorage.removeItem(LEGACY_KEY(store));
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
 * Ask for this visitor's gift for a specific game mode.
 * Resolves to { reward, code, game, unlockedAt, source }.
 * Already unlocked for this mode -> returns that mode's saved gift; other modes stay independent.
 */
export async function requestGift(store, game) {
  const gId = normalizeGame(game);
  const saved = readSavedGift(store, gId);
  if (saved) return { ...saved, repeat: true };

  const pool = rewardPool(store);
  if (!pool.length) throw new Error('No opening rewards configured');
  const prefix = store?.openingRewards?.codePrefix ?? 'SJ';

  let gift = null;
  if (hasBackend('VITE_REWARD_ENDPOINT')) {
    try {
      const res = await postJson('VITE_REWARD_ENDPOINT', {
        storeCode: store.tenantMeta.storeCode,
        game: gId,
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
    const existing = readAllSavedGifts(store);
    const usedIds = new Set(
      GAME_IDS.filter((id) => id !== gId)
        .map((id) => existing[id]?.rewardId)
        .filter(Boolean),
    );
    const freshPool = pool.filter((p) => !usedIds.has(p.id));
    const reward = pickWeighted(freshPool.length ? freshPool : pool);
    gift = { rewardId: reward.id, code: previewCode(prefix), expiresAt: null, source: 'preview' };
  }
  gift = { ...gift, game: gId, unlockedAt: new Date().toISOString() };
  saveGift(store, gift, gId);
  track('reward_reveal', { game: gId, rewardId: gift.rewardId, source: gift.source });
  return { ...gift, reward: rewardById(store, gift.rewardId) };
}
