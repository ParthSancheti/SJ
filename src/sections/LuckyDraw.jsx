import { lazy, Suspense, useRef } from 'react';
import Button from '../components/ui/Button.jsx';
import Floaty from '../components/ui/Floaty.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import DrawExperience, { GiftBox3D } from './DrawExperience.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useParallax } from '../hooks/useParallax.js';

const ThreeGiftBox = lazy(() => import('../components/ui/ThreeGiftBox.jsx'));

/**
 * Lucky Draw module:
 * - In Grand Opening / opening templates shows the rich 3D Box / Spin Wheel / Scratch launcher cards
 *   opening the full-screen DrawTheaterModal, paired with the dark-luxury opening portrait.
 * - Preserves classic Lucky Draw stage on classic themes & v2 fallback.
 */
export default function LuckyDraw() {
  const {
    store,
    ui,
    theme,
    stage,
    overlay,
    openLuckyBox,
    openDrawTheater,
    cutout,
    drawTemplate,
    setDrawTemplate,
    allowStagePreview,
    drawReceipt,
  } = useApp();
  const m = store.luckyBoxModule;
  const ref = useRef(null);
  useParallax(ref);
  if (!m?.enabled) return null;

  const isSpecialDark = theme === 'grand-opening';
  const showInteractive = (stage === 'opening' || isSpecialDark) && Boolean(store.drawTemplates);
  const theaterClosed = overlay.name !== 'drawTheater';

  return (
    <section id="lucky-draw" className="section section--tight" aria-labelledby="lucky-title">
      <div className="wrap">
        <Reveal variant="scale">
          <div className={`lucky ${showInteractive ? 'lucky--tactile' : ''}`} ref={ref}>
            <div className="lucky__text">
              <p className="pill pill--gold">{m.eligibility}</p>
              <h2 id="lucky-title" className="lucky__title">
                {m.title}
              </h2>
              <p className="lucky__sub">{m.subtitle}</p>

              {showInteractive ? (
                <>
                  <DrawExperience
                    config={store.drawTemplates}
                    selected={drawTemplate}
                    preview={allowStagePreview}
                  />
                  <div className="lucky__theater-cta">
                    <Button onClick={() => openDrawTheater(drawTemplate)} variant="gold" icon="gift">
                      Play &amp; Reveal Gift Now ✦
                    </Button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => {
                        setDrawTemplate(drawTemplate);
                        openLuckyBox();
                      }}
                    >
                      Sidha Registration Form Kholein
                    </button>
                    {drawReceipt ? (
                      <button type="button" className="btn btn--outline btn--sm" onClick={openLuckyBox}>
                        Saved demo receipt dekhein
                      </button>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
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
                </>
              )}
            </div>

            {showInteractive ? (
              <div className="opening-draw-3d">
                <div className="opening-draw-3d__stage">
                  {theaterClosed ? (
                    <Suspense fallback={<GiftBox3D phase="idle" size="lg" />}>
                      <ThreeGiftBox phase="idle" interactive onTap={() => openDrawTheater('box')} />
                    </Suspense>
                  ) : (
                    <GiftBox3D phase="idle" size="lg" />
                  )}
                </div>
                <p className="opening-draw-3d__hint">Interactive 3D Box · Drag to spin or tap to unlock</p>
              </div>
            ) : (
              <div className="lucky__stage" aria-hidden="true">
                <span className="lucky__glow" />
                <Floaty image={cutout('gift-box')} depth={0.5} rotate={-6} className="lucky__fl lucky__fl--box" />
                <Floaty image={cutout('loose-diamond')} depth={1} rotate={18} delay={1} className="lucky__fl lucky__fl--gem" />
                <Floaty image={cutout('SJ-DIA-005')} depth={0.8} rotate={-14} delay={2} className="lucky__fl lucky__fl--studs" />
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
