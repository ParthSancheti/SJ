import { normaliseNumber, templateLink } from './whatsapp.js';

/**
 * CMS Cta → { kind: 'link', href, external, icon } | { kind: 'action', run, icon } | null.
 * A CTA that needs a target and has none is hidden, never a dead link.
 */
export function resolveCta(cta, store, app, context = {}) {
  if (!cta) return null;
  switch (cta.action) {
    case 'whatsapp':
      return {
        kind: 'link',
        external: true,
        icon: 'whatsapp',
        href: templateLink(store, cta.whatsappTemplateKey ?? 'generalEnquiry', context),
      };
    case 'call': {
      const tel = cta.target || store.tenantMeta.phone;
      return tel ? { kind: 'link', icon: 'phone', href: `tel:+${normaliseNumber(tel)}` } : null;
    }
    case 'maps': {
      const href = cta.target || store.tenantMeta.mapsUrl;
      return href ? { kind: 'link', external: true, icon: 'pin', href } : null;
    }
    case 'anchor':
      return cta.target ? { kind: 'link', icon: 'arrowDown', href: `#${cta.target}` } : null;
    case 'modal:luckyBox':
      return store.luckyBoxModule?.enabled ? { kind: 'action', icon: 'gift', run: () => app.openLuckyBox() } : null;
    case 'modal:share':
      return { kind: 'action', icon: 'share', run: () => app.openShare() };
    default:
      return null;
  }
}
