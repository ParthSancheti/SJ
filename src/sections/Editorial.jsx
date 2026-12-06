import Button from '../components/ui/Button.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';

/** One full-width portrait with a single line of copy (Sabyasachi scale). */
export default function Editorial() {
  const { themeData, store } = useApp();
  const e = themeData.editorial;
  return (
    <section className="section section--tight" aria-label={e.line}>
      <div className="wrap">
        <Reveal variant="scale">
          <figure className="editorial">
            <picture>
              <source media="(max-width: 767px)" srcSet={e.image.mobile} />
              <img src={e.image.desktop} alt={e.image.alt} loading="eager" decoding="async" />
            </picture>
            <figcaption className="editorial__cap">
              <p className="editorial__line">{e.line}</p>
              <p className="editorial__sub">{e.sub}</p>
              <Button href={`#${store.heroCtas.secondary.target}`} variant="light" icon="arrowRight" iconPosition="end">
                {store.heroCtas.secondary.label}
              </Button>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
