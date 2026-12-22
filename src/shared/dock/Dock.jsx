/**
 * Phone navigation: four plain places in one quiet bar, and the shop's main action as its own button beside it.
 * items: [{ key, label, icon, on, onClick | href }], main: { label, icon, onClick, count, on }.
 * Each shop sets --dk-* colours; layout and behaviour are the same everywhere.
 */
export default function Dock({ items, main = null, hidden = false }) {
  return (
    <nav className="dk" aria-label="Main" data-hidden={hidden}>
      <div className="dk__bar" style={{ '--n': items.length }}>
        {items.map((i) => (i.href ? (
          <a key={i.key} className="dk__item" href={i.href} {...(i.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} onClick={i.onClick}>{i.icon}<span>{i.label}</span></a>
        ) : (
          <button key={i.key} type="button" className={`dk__item ${i.on ? 'is-on' : ''}`} aria-current={i.on ? 'true' : undefined} onClick={i.onClick}>{i.icon}<span>{i.label}</span></button>
        )))}
      </div>
      {main ? <button type="button" className="dk__main" onClick={main.onClick}>{main.icon}<span>{main.label}</span>{main.count ? <b>{main.count}</b> : null}</button> : null}
    </nav>
  );
}
