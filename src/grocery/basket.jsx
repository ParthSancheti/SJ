import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Icon from '../shared/kit/icons.jsx';
import { read, useKit, write } from '../shared/kit/context.jsx';
import { Contact, Dialog } from '../shared/kit/ui.jsx';

/** The shopping list. It builds as you tap and goes to the shop on WhatsApp; no prices, no checkout. */
const Ctx = createContext(null);
const KEY = 'retobiz:grocery-parchi';
export const cutout = (p) => p.image.replace('/grocery/', '/grocery/cut/');

export function BasketProvider({ children }) {
  const { store, say } = useKit();
  const bySku = useMemo(() => Object.fromEntries(store.catalogue.map((p) => [p.sku, p])), [store]);
  const [lines, setLines] = useState(() => read(KEY, []).filter((l) => l.custom || bySku[l.id]));
  useEffect(() => write(KEY, lines), [lines]);

  const add = useCallback((sku) => setLines((ls) => (ls.some((l) => l.id === sku) ? ls : [...ls, { id: sku, qty: bySku[sku].steps[bySku[sku].default] }])), [bySku]);
  const step = useCallback((sku, dir) => setLines((ls) => ls.flatMap((l) => {
    if (l.id !== sku) return [l];
    const steps = bySku[sku].steps;
    const i = steps.indexOf(l.qty) + dir;
    return i < 0 ? [] : [{ ...l, qty: steps[Math.min(i, steps.length - 1)] }];
  })), [bySku]);
  const remove = useCallback((id) => setLines((ls) => ls.filter((l) => l.id !== id)), []);
  const note = useCallback((text) => setLines((ls) => [...ls, { id: `x-${Date.now()}-${ls.length}`, custom: text }]), []);
  const clear = useCallback(() => setLines([]), []);
  const load = useCallback((list) => {
    setLines((ls) => {
      const mine = new Map(ls.map((l) => [l.id, l]));
      Object.entries(list.items).forEach(([id, qty]) => mine.set(id, { id, qty }));
      (list.extra ?? []).forEach((t, i) => mine.set(`x-${list.id}-${i}`, { id: `x-${list.id}-${i}`, custom: t }));
      return [...mine.values()];
    });
    say(`"${list.name}" basket mein aa gaya`);
  }, [say]);

  const text = lines.map((l, i) => `${i + 1}. ${l.custom ?? `${bySku[l.id].name} - ${l.qty}`}`).join('\n');
  const value = useMemo(() => ({ lines, bySku, add, step, remove, note, clear, load, text }), [lines, bySku, add, step, remove, note, clear, load, text]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useBasket = () => useContext(Ctx);

/** The picture itself travels to the basket, so it is clear where the tap went. */
export function fly(img) {
  if (!img || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = [...document.querySelectorAll('.v-grocery .k-tab--main, .v-grocery .k-float__cta')].find((e) => e.getBoundingClientRect().width);
  if (!target) return;
  const a = img.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const ghost = img.cloneNode();
  ghost.style.cssText = `position:fixed;z-index:99;pointer-events:none;margin:0;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;object-fit:contain`;
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - a.left - a.width / 2;
  const dy = b.top + b.height / 2 - a.top - a.height / 2;
  ghost.animate([
    { transform: 'none' },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) scale(0.72) rotate(-12deg)`, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(24deg)`, opacity: 0.7 },
  ], { duration: 560, easing: 'cubic-bezier(0.4, 0.1, 0.5, 1)' }).onfinish = () => {
    ghost.remove();
    target.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
  };
}

/** Round plus; once the item is in the basket it opens into a stepper in the item's own units. */
export function AddButton({ product }) {
  const { lines, add, step } = useBasket();
  const line = lines.find((l) => l.id === product.sku);
  if (!line) {
    return (
      <button type="button" className="g-add" onClick={(e) => { fly(e.currentTarget.closest('[data-item]')?.querySelector('img')); add(product.sku); }} aria-label={`Add ${product.name}, ${product.steps[product.default]}`}>
        <span>{product.steps[product.default]}</span><i><Icon name="plus" size={22} stroke={2.4} /></i>
      </button>
    );
  }
  const last = line.qty === product.steps[product.steps.length - 1];
  const first = line.qty === product.steps[0];
  return (
    <span className="g-step" role="group" aria-label={`${product.name} quantity`}>
      <button type="button" onClick={() => step(product.sku, -1)} aria-label={first ? `Remove ${product.name}` : `Less ${product.name}`}><Icon name={first ? 'close' : 'minus'} size={20} stroke={2.4} /></button>
      <b aria-live="polite">{line.qty}</b>
      <button type="button" onClick={() => step(product.sku, 1)} disabled={last} aria-label={`More ${product.name}`}><Icon name="plus" size={20} stroke={2.4} /></button>
    </span>
  );
}

function NoteLine() {
  const { note } = useBasket();
  const [draft, setDraft] = useState('');
  return (
    <form className="g-note" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t) { note(t.slice(0, 60)); setDraft(''); } }}>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Aur kuch? Yahan likho" aria-label="Write any other item" maxLength={60} enterKeyHint="done" />
      <button type="submit" aria-label="Add this line"><Icon name="plus" size={22} stroke={2.4} /></button>
    </form>
  );
}

export function BasketSheet() {
  const { store, overlay, close, open } = useKit();
  const { lines, bySku, remove, clear, text } = useBasket();
  return (
    <Dialog open={overlay.name === 'basket'} onClose={close} title={lines.length ? `Basket (${lines.length})` : 'Basket'} variant="side">
      {lines.length ? (
        <ul className="g-lines">
          {lines.map((l) => {
            const p = bySku[l.id];
            return (
              <li key={l.id} data-item="">
                {p ? <img src={cutout(p)} alt="" width="64" height="64" style={{ '--tile': `var(--c-${p.category})` }} /> : <span className="g-lines__pen"><Icon name="list" size={24} /></span>}
                <strong>{l.custom ?? p.name}</strong>
                {p ? <AddButton product={p} /> : <button type="button" className="k-iconbtn" onClick={() => remove(l.id)} aria-label={`Remove ${l.custom}`}><Icon name="close" size={20} /></button>}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="g-empty"><img src="/assets/grocery/cut/tomato.webp" alt="" width="160" height="160" /><p>Basket khaali hai. Kuch dhoondho, ya neeche seedha likh do.</p><button type="button" className="k-btn k-btn--brand" onClick={() => open('search')}><Icon name="search" size={20} />Dhoondho</button></div>
      )}
      <NoteLine />
      {lines.length ? (
        <div className="g-send">
          <Contact className="k-btn k-btn--main k-btn--lg k-btn--block" from="basket" template="list" vars={{ list: text }}>WhatsApp par bhejo</Contact>
          <button type="button" className="k-btn k-btn--quiet k-btn--sm" onClick={clear}>Sab hatao</button>
        </div>
      ) : null}
      <p className="k-note">Aaj ka rate {store.tenantMeta.shortName} WhatsApp par batayega. Aapke haan ke baad hi pack hoga.</p>
    </Dialog>
  );
}

const plain = (s) => s.toLowerCase().normalize('NFKD');
// Hindi and Marathi words get typed many ways (pyaz, pyaaz, piyaz; dudh, doodh; ghee, ghi), so words are also compared by sound
const sound = (s) => plain(s).replace(/aa+/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu|ou/g, 'u').replace(/iy/g, 'y').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/z/g, 'j').replace(/([bdgkst])h/g, '$1').replace(/([a-z])\1/g, '$1');
const stem = (k) => (k.length > 4 ? k.replace(/[aeiu]$/, '') : k);
const starts = (text, t, key) => ` ${plain(text)}`.includes(` ${t}`) || (key.length > 1 && (` ${sound(text)}`.includes(` ${stem(key)}`) || sound(text).split(' ').some((w) => w.length > 3 && key.startsWith(w))));
/** Best first: the item's own names, then its shelf or description, then letters found mid-word (only if nothing better). */
const search = (items, t, shelf) => {
  const key = sound(t);
  const ranked = items.map((p) => {
    const names = [p.name, p.mr, ...(p.also ?? [])];
    const rest = [p.spec, shelf[p.category]];
    return [p, names.some((x) => starts(x, t, key)) ? 0 : rest.some((x) => starts(x, t, key)) ? 1 : [...names, ...rest].some((x) => plain(x).includes(t)) ? 2 : 3];
  });
  const cap = Math.min(...ranked.map((r) => r[1])) < 2 ? 1 : 2;
  return ranked.filter((r) => r[1] <= cap).sort((x, y) => x[1] - y[1]).map((r) => r[0]);
};
export function SearchSheet() {
  const { store, overlay, close, open } = useKit();
  const { note, lines } = useBasket();
  const [q, setQ] = useState('');
  const isOpen = overlay.name === 'search';
  useEffect(() => { if (isOpen) setQ(''); }, [isOpen]);
  const cat = useMemo(() => Object.fromEntries(store.categories.map((c) => [c.id, c.name])), [store]);
  const t = plain(q.trim());
  const hits = t ? search(store.catalogue, t, cat) : store.hero.shelf.map((s) => store.catalogue.find((p) => p.sku === s));
  return (
    <Dialog open={isOpen} onClose={close} title="Kya chahiye?" variant="side">
      <div className="g-search">
        <label className="g-find"><Icon name="search" size={24} /><input data-autofocus="first" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chawal, dal, doodh" aria-label="Search the shop" enterKeyHint="search" /></label>
        <p className="g-search__h" role="status">{t ? `${hits.length} mila` : 'Sabse zyada maanga jaata hai'}</p>
        <ul className="g-lines">
          {hits.map((p) => <li key={p.sku} data-item=""><img src={cutout(p)} alt="" width="64" height="64" style={{ '--tile': `var(--c-${p.category})` }} /><strong>{p.name}<small lang="mr">{p.mr}</small></strong><AddButton product={p} /></li>)}
        </ul>
        {t ? <button type="button" className="g-write" onClick={() => { note(q.trim().slice(0, 60)); setQ(''); }}><Icon name="plus" size={22} stroke={2.4} /><span><strong>{q.trim()}</strong> list mein likh do</span></button> : null}
        {lines.length ? <button type="button" className="k-btn k-btn--main k-btn--lg k-btn--block g-search__go" onClick={() => open('basket')}><Icon name="bag" size={22} />Basket dekho ({lines.length})</button> : null}
      </div>
    </Dialog>
  );
}
