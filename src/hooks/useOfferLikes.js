import { useCallback, useSyncExternalStore } from 'react';

/**
 * Saved offers, persisted in localStorage separately from product shortlist
 * (retobiz:offer-likes:<storeCode>) and synced across tabs.
 */
const listeners = new Set();
const cache = new Map();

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
    // Storage unavailable: keep in-memory copy for this session.
  }
  cache.set(key, { raw, list });
  listeners.forEach((l) => l());
}

function subscribe(callback) {
  listeners.add(callback);
  const onStorage = (e) => {
    if (e.key === null || e.key.startsWith('retobiz:offer-likes:')) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

export function useOfferLikes(storeCode, validOfferIds) {
  const key = `retobiz:offer-likes:${storeCode}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => []);
  const ids = validOfferIds ? raw.filter((id) => validOfferIds.has(id)) : raw;

  const has = useCallback((id) => ids.includes(id), [ids]);

  const toggle = useCallback(
    (id) => {
      const current = read(key);
      write(key, current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);
    },
    [key],
  );

  const remove = useCallback(
    (id) => {
      write(
        key,
        read(key).filter((x) => x !== id),
      );
    },
    [key],
  );

  const clear = useCallback(() => write(key, []), [key]);

  return { ids, count: ids.length, has, toggle, remove, clear };
}
