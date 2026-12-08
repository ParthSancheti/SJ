import { isCurrent } from './format.js';

/**
 * Resolve active campaign stage.
 * Genuine v2 fixtures without modeConfig return null (classic all-active behavior).
 */
export function resolveStage(store, overrideStage) {
  if (!store?.modeConfig) return null;
  if (store.modeConfig.stakeholderPreview && overrideStage) return overrideStage;
  return store.modeConfig.stage ?? 'invite';
}

function offerStage(offer) {
  if (offer?.detail?.stage) return offer.detail.stage;
  if (offer?.id === 'offer-making' || offer?.id === 'offer-exchange') return 'opening';
  return 'both';
}

/**
 * Shared offer selector for nav, offer placements, saved offers, and detail routes.
 * Gates by isActive, validTo, offersVisible, and campaign stage when modeConfig is active.
 */
export function visibleOffers(store, stage, offersVisible = true, allStages = false) {
  const list = store?.activeOffers ?? [];
  if (!list.length) return [];
  if (offersVisible === false) return [];
  if (offersVisible === undefined && store?.modeConfig?.offersVisible === false) return [];

  const activeStage = stage ?? (store?.modeConfig ? store.modeConfig.stage : null);

  return list
    .filter((o) => o && o.isActive && isCurrent(o.validTo))
    .filter((o) => {
      if (allStages || !activeStage) return true;
      const st = offerStage(o);
      return st === 'both' || st === activeStage;
    })
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

export function profileBasePath(pathname = '/') {
  return pathname.startsWith('/S002') ? '/S002' : '';
}

export function profileHomePath(pathname = '/') {
  return pathname.startsWith('/S002') ? '/S002' : '/';
}

export function offerDetailPath(pathname = '/', offerId = '') {
  return `${profileBasePath(pathname)}/offer/${encodeURIComponent(offerId)}`;
}

/**
 * Canonical offer URL anchored to tenantMeta.shareUrl (strips preview queries like ?mode=/theme=).
 */
export function canonicalOfferShareUrl(store, offerId) {
  const base = String(store?.tenantMeta?.shareUrl ?? '').replace(/\/+$/, '');
  const slug = encodeURIComponent(offerId ?? '');
  return base ? `${base}/offer/${slug}` : `/offer/${slug}`;
}

export async function shareOfferLink(store, offer) {
  const url = canonicalOfferShareUrl(store, offer?.id);
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `${offer?.title ?? 'Offer'} · ${store?.tenantMeta?.brandName ?? ''}`,
        text: offer?.description ?? '',
        url,
      });
      return { method: 'native', ok: true, url };
    } catch {
      // User dismissed native share or browser refused -> copy fallback
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return { method: 'copy', ok: true, url };
  } catch {
    const t = document.createElement('textarea');
    t.value = url;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return { method: 'copy', ok, url };
  }
}
