import Icon from '../components/ui/Icon.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';

/** Trust row: four line icons with one-line proofs (Tanishq expertise pattern). */
export default function Bharosa() {
  const { store, ui } = useApp();
  return (
    <section id="bharosa" className="section section--tight" aria-labelledby="bharosa-title">
      <div className="wrap">
        <Reveal className="bharosa">
          <h2 id="bharosa-title" className="section-title">
            {ui.sections.bharosa.title}
          </h2>
          <ul className="bharosa__list">
            {store.trustPillars.map((p, i) => (
              <Reveal as="li" key={p.id} delay={i * 55} className="bharosa__item">
                <span className="bharosa__icon" aria-hidden="true">
                  <Icon name={p.icon} size={28} />
                </span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </Reveal>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
