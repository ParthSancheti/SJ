import { useRef } from 'react';
import Button from '../components/ui/Button.jsx';
import Floaty from '../components/ui/Floaty.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useParallax } from '../hooks/useParallax.js';

/** Dark rounded card with the gift box and a diamond floating; opens the single Lucky Box form. */
export default function LuckyDraw() {
  const { store, ui, openLuckyBox, cutout } = useApp();
  const m = store.luckyBoxModule;
  const ref = useRef(null);
  useParallax(ref);
  if (!m?.enabled) return null;
  return (
    <section className="section section--tight" aria-labelledby="lucky-title">
      <div className="wrap">
        <Reveal variant="scale">
          <div className="lucky" ref={ref}>
            <div className="lucky__text">
              <p className="pill pill--gold">{m.eligibility}</p>
              <h2 id="lucky-title" className="lucky__title">
                {m.title}
              </h2>
              <p className="lucky__sub">{m.subtitle}</p>
              <ol className="lucky__steps" aria-label={ui.sections.lucky.stepsTitle}>
                {m.steps.map((s) => (
                  <li key={s.order}>
                    <span aria-hidden="true">{s.order}</span>
                    {s.label}
                  </li>
                ))}
              </ol>
              <Button onClick={openLuckyBox} variant="gold" icon="gift">
                {ui.sections.lucky.cta}
              </Button>
            </div>
            <div className="lucky__stage" aria-hidden="true">
              <span className="lucky__glow" />
              <Floaty image={cutout('gift-box')} depth={0.5} rotate={-6} className="lucky__fl lucky__fl--box" />
              <Floaty image={cutout('loose-diamond')} depth={1} rotate={18} delay={1} className="lucky__fl lucky__fl--gem" />
              <Floaty image={cutout('SJ-DIA-005')} depth={0.8} rotate={-14} delay={2} className="lucky__fl lucky__fl--studs" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
