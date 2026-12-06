import { useCallback, useSyncExternalStore } from 'react';

/**
 * Saved pieces, persisted in localStorage and synced across tabs.
 * One store per tenant so two Retobiz shops on one phone don't share hearts.
 */

const listeners = new Set();
const cache = new Map(); // key -> { raw, list }

function read(key) {
  let raw = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    raw = null;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.list;
  let list = [];
  try {
    const parsed = JSON.parse(raw ?? '[]');
    list = Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : [];
  } catch {
    list = [];
  }
  cache.set(key, { raw, list });
  return list;
}

function write(key, list) {
  const raw = JSON.stringify(list);
  try {
    localStorage.setItem(key, raw);
  } catch {
    // Storage unavailable: keep the in-memory copy so the session still works.
  }
  cache.set(key, { raw, list });
  listeners.forEach((l) => l());
}

function subscribe(callback) {
  listeners.add(callback);
  const onStorage = (e) => {
    if (e.key === null || e.key.startsWith('retobiz:shortlist:')) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

export function useShortlist(storeCode, validSkus) {
  const key = `retobiz:shortlist:${storeCode}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => []);
  // Drop SKUs that no longer exist in the catalogue
  const skus = validSkus ? raw.filter((s) => validSkus.has(s)) : raw;

  const has = useCallback((sku) => skus.includes(sku), [skus]);

  const toggle = useCallback(
    (sku) => {
      const current = read(key);
      write(key, current.includes(sku) ? current.filter((s) => s !== sku) : [...current, sku]);
    },
    [key],
  );

  const remove = useCallback(
    (sku) => {
      write(
        key,
        read(key).filter((s) => s !== sku),
      );
    },
    [key],
  );

  const clear = useCallback(() => write(key, []), [key]);

  return { skus, count: skus.length, has, toggle, remove, clear };
}
