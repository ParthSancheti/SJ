import { useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';

/** Small pill that opens five theme swatches. Radio group: arrows move, Esc closes. */
export default function ThemePicker() {
  const { store, ui, theme, setTheme } = useApp();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const id = useId();
  const current = store.themes.find((t) => t.id === theme) ?? store.themes[0];

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => !wrap.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => wrap.current?.querySelector('[aria-checked="true"]')?.focus());
    return () => {
      document.removeEventListener('pointerdown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onKey = (e, i) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = store.themes[(i + step + store.themes.length) % store.themes.length];
    setTheme(next.id);
    requestAnimationFrame(() => wrap.current?.querySelector(`[data-theme-id="${next.id}"]`)?.focus());
  };

  return (
    <div className="theme-picker" ref={wrap}>
      <button
        type="button"
        className="theme-picker__btn"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          haptic('light');
          setOpen((o) => !o);
        }}
      >
        <span className="swatch" style={{ '--a': current.swatch[0], '--b': current.swatch[1] }} aria-hidden="true" />
        <span className="theme-picker__label">{ui.theme.label}</span>
      </button>
      <div id={id} className="theme-picker__pop" hidden={!open}>
        <p className="theme-picker__title">{ui.theme.title}</p>
        <div role="radiogroup" aria-label={ui.theme.title} className="theme-picker__list">
          {store.themes.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              data-theme-id={t.id}
              aria-checked={t.id === theme}
              aria-label={fill(ui.a11y.themeOption, { name: t.name })}
              tabIndex={t.id === theme ? 0 : -1}
              className={`theme-picker__opt ${t.id === theme ? 'is-on' : ''}`}
              onClick={() => {
                haptic('medium');
                setTheme(t.id);
                setOpen(false);
              }}
              onKeyDown={(e) => onKey(e, i)}
            >
              <span className="swatch swatch--lg" style={{ '--a': t.swatch[0], '--b': t.swatch[1] }} aria-hidden="true" />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
