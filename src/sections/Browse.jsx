import Cutout from '../components/ui/Cutout.jsx';
import Icon from '../components/ui/Icon.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';

/** "Kya dhoondh rahe hain?" Dome-topped tiles with cut-outs; each filters the collection. */
export default function Browse() {
  const { store, ui, browseTo, cutout } = useApp();
  const s = ui.sections.browse;
  return (
    <section className="section section--tight" aria-labelledby="browse-title">
      <div className="wrap">
        <Reveal className="browse">
          <div className="section-head">
            <h2 id="browse-title" className="section-title">
              {s.title}
            </h2>
            <a
              href="#collection"
              className="section-link"
              onClick={() => {
                haptic('light');
                browseTo({});
              }}
            >
              {s.aside}
              <Icon name="arrowRight" size={18} />
            </a>
          </div>
          <ul className="domes">
            {store.browseTiles.map((t, i) => (
              <Reveal as="li" key={t.id} delay={i * 45} variant="scale">
                <button
                  type="button"
                  className={`dome dome--${t.id}`}
                  onClick={() => {
                    haptic('light');
                    browseTo(t.filter);
                  }}
                >
                  <span className="dome__arch">
                    <Cutout image={cutout(t.image)} decorative eager sizes="160px" className="dome__img" />
                  </span>
                  <span className="dome__label">{t.label}</span>
                </button>
              </Reveal>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
