import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import '@fontsource/tenor-sans/400.css';
import '@fontsource-variable/figtree';
import '@fontsource-variable/archivo/standard.css';
import '@fontsource-variable/gabarito';
import '@fontsource-variable/funnel-display';
import { useScopedStyles } from '../shared/useScopedStyles.js';
import { usePageTitle } from '../shared/usePageTitle.js';
import { VERTICALS } from '../shared/verticals.js';
import { prefetchVertical, useSwitchVertical } from '../shared/useSwitchVertical.js';
import css from './home.css?inline';

const LINES = {
  jewellery: 'Heera, sona aur chandi',
  medical: 'Parchi bhejo, dawa ready',
  influencer: 'Sinnar ka reel promoter',
  grocery: 'Kirana ki list, ghar tak',
  solar: 'Light bill se chhat ka plan',
};

/** A street of five miniature shops. Each tile wears the colour of the page behind it, so opening one feels like walking in. */
export default function Home() {
  useScopedStyles('home', [css]);
  usePageTitle('Retobiz: five local businesses, one platform');
  const go = useSwitchVertical();
  const location = useLocation();

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f4f5f8');
    // warm the shops once the page is idle, so the first tap opens at once
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 1500));
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const id = navigator.connection?.saveData ? 0 : idle(() => VERTICALS.forEach((v) => prefetchVertical(v.id)));
    return () => { if (id) cancel(id); };
  }, [location.key]);

  return (
    <div className="h-app">
      <header className="h-head">
        <h1>Kaunsi dukan kholein?</h1>
        <p>Retobiz</p>
      </header>
      <main>
        <ul className="h-street">
          {VERTICALS.map((v, i) => (
            <li key={v.id} className={`h-shop h-shop--${v.id}`} style={{ '--i': i }}>
              <a
                href={v.path}
                onPointerEnter={() => prefetchVertical(v.id)}
                onFocus={() => prefetchVertical(v.id)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
                  e.preventDefault();
                  go(v.id, e.currentTarget);
                }}
              >
                <span className="h-shop__text"><strong>{v.name}</strong><b>{v.brand}</b><small>{LINES[v.id]}</small></span>
                <img src={`/assets/home/${v.id}-560.webp`} srcSet={`/assets/home/${v.id}-560.webp 560w, /assets/home/${v.id}.webp 1024w`} sizes="(min-width: 900px) 36vw, 56vw" width="1024" height="880" alt="" fetchpriority={i < 3 ? 'high' : 'auto'} />
              </a>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
