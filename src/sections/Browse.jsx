import { useMemo } from 'react';
import Cutout from '../components/ui/Cutout.jsx';
import Icon from '../components/ui/Icon.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';

function formatTypeLabel(type) {
  if (!type) return '';
  return type
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase());
}

/** "Kya dhoondh rahe hain?" Dome-topped tiles + category subtype quick filters. */
export default function Browse() {
  const { store, ui, browseTo, cutout } = useApp();
  const s = ui.sections.browse;

  const subtypeGroups = useMemo(() => {
    return store.categories.map((cat) => {
      const types = Array.from(
        new Set(store.catalogue.filter((p) => p.category === cat.id && p.type).map((p) => p.type)),
      );
      return { id: cat.id, name: cat.name, types };
    });
  }, [store.categories, store.catalogue]);

  return (
    <section id="browse" className="section section--tight" aria-labelledby="browse-title">
      <div className="wrap">
        <Reveal className="browse">
          <div className="section-head">
            <h2 id="browse-title" className="section-title">
              {s.title}
            </h2>
            <a
              href="#collection"
              className="section-link"
              onClick={(e) => {
                e.preventDefault();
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

          <div className="browse-subtypes" aria-label="Category subtypes">
            {subtypeGroups.map((grp) => (
              <div key={grp.id} className="browse-subtypes__group">
                <span className="browse-subtypes__label">{grp.name}:</span>
                <div className="browse-subtypes__pills">
                  {grp.types.map((t) => (
                    <button
                      key={`${grp.id}-${t}`}
                      type="button"
                      className="browse-subtype"
                      onClick={() => {
                        haptic('light');
                        browseTo({ category: grp.id, type: t });
                      }}
                    >
                      {formatTypeLabel(t)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
