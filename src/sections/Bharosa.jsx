import Icon from '../components/ui/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';

/** Trust row: four line icons with one-line proofs (Tanishq expertise pattern). */
export default function Bharosa() {
  const { store, ui } = useApp();
  return (
    <section id="bharosa" className="section section--tight" aria-labelledby="bharosa-title">
      <div className="wrap">
        <div className="bharosa">
          <h2 id="bharosa-title" className="section-title">
            {ui.sections.bharosa.title}
          </h2>
          <ul className="bharosa__list">
            {store.trustPillars.map((p) => (
              <li key={p.id} className="bharosa__item">
                <span className="bharosa__icon" aria-hidden="true">
                  <Icon name={p.icon} size={30} />
                </span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
