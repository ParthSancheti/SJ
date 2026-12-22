import { useEffect, useState } from 'react';
import Icon from './icons.jsx';
import { useKit } from './context.jsx';
import { copyText } from './ui.jsx';
import Dock from '../dock/Dock.jsx';
import { track } from '../../lib/api.js';

/** Which section is on screen, for highlighting navigation. */
export function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0] === 'top' ? 'top' : '');
  const key = ids.join('|');
  useEffect(() => {
    const seen = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
      setActive(key.split('|').filter((id) => seen.get(id)).pop() ?? '');
    }, { rootMargin: '-45% 0px -50% 0px' });
    const attach = () => {
      const found = key.split('|').map((id) => document.getElementById(id)).filter(Boolean);
      found.forEach((el) => io.observe(el));
      if (!found.length) setActive('');
    };
    attach();
    const t = setTimeout(attach, 400);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [key]);
  return active;
}

/** Floating glass bar: brand, section links on wide screens, saved, menu, one action. Tucks away while reading on phones. */
export function FloatNav({ links = [], cta = null, extra = null }) {
  const { store, Mark, saved, open, mode, setMode, goToSection } = useKit();
  const active = useActiveSection(links.map(([id]) => id));
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setTucked(y > last && y > 240);
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const t = store.tenantMeta;
  return (
    <header className={`k-float ${tucked ? 'is-tucked' : ''}`}>
      <div className="k-float__bar">
        <button type="button" className="k-float__brand" onClick={() => setMode(mode)} aria-label={`${t.brandName}, top of page`}><Mark size={34} /><span>{t.shortName}</span></button>
        <nav className="k-float__links" aria-label="Sections">
          {links.map(([id, label]) => <button key={id} type="button" className={active === id ? 'is-on' : ''} onClick={() => goToSection(id)}>{label}</button>)}
        </nav>
        <div className="k-float__end">
          {extra}
          <button type="button" className="k-iconbtn k-iconbtn--bare" onClick={() => open('saved')} aria-label={`Saved: ${saved.size}`}><Icon name="heart" />{saved.size ? <span className="k-count">{saved.size}</span> : null}</button>
          <button type="button" className="k-iconbtn k-iconbtn--bare" onClick={() => open('menu')} aria-label="Menu: switch business, view and theme"><Icon name="grid" /></button>
          {cta}
        </div>
      </div>
    </header>
  );
}

/** Phone navigation on the shared dock. Items name a section or a contact template; the one marked `main` becomes the action button. */
export function TabBar({ items }) {
  const { store, goToSection, open, overlay, message, wa, say } = useKit();
  const active = useActiveSection(items.filter((i) => i.section).map((i) => i.section));
  const onWa = Boolean(store.tenantMeta.whatsappNumber);
  const act = (i) => () => (i.onClick ? i.onClick() : i.overlay ? open(i.overlay) : goToSection(i.section));
  const main = items.find((i) => i.main);
  return (
    <Dock
      hidden={Boolean(overlay.name)}
      items={items.filter((i) => !i.main).map((i) => ({
        key: i.label, label: i.label, icon: <Icon name={i.icon} size={23} />, on: Boolean(i.section) && i.section === active,
        ...(i.contact
          ? { href: onWa ? wa(i.contact) : store.tenantMeta.dmUrl, onClick: () => { track(`${store.vertical}_contact`, { from: 'tabs', template: i.contact }); if (!onWa) copyText(message(i.contact)).then((ok) => ok && say('Message copied. Paste it in the DM.')); } }
          : { onClick: act(i) }),
      }))}
      main={main ? { label: main.label, icon: <Icon name={main.icon} size={25} />, count: main.count, onClick: act(main) } : null}
    />
  );
}

/** Number that rolls to its new value instead of jumping. */
export function Roll({ value, format = (n) => n.toLocaleString('en-IN') }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return undefined; }
    let raf;
    let from;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 420);
      setShown((s) => { if (from === undefined) from = s; return Math.round(from + (value - from) * (1 - (1 - k) ** 3)); });
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span aria-label={format(value)}>{format(shown)}</span>;
}
