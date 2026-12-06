import { useRef } from 'react';
import Sheet from '../ui/Sheet.jsx';
import Cutout from '../ui/Cutout.jsx';
import Button from '../ui/Button.jsx';
import HeartToggle from '../ui/HeartToggle.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useParallax } from '../../hooks/useParallax.js';
import { productEnquiryLink } from '../../lib/whatsapp.js';
import { certificationLabel, collectionName, findProduct, metalLine, occasionLabels, stoneLines } from '../../lib/product.js';

export default function QuickView() {
  const { store, ui, overlay, close } = useApp();
  const open = overlay.name === 'quickView';
  const p = open ? findProduct(store, overlay.sku) : null;
  const stageRef = useRef(null);
  useParallax(stageRef);
  const q = ui.quickView;
  const rows = p
    ? [
        [q.collectionLabel, collectionName(store, p.collectionId)],
        [q.metalLabel, metalLine(ui, p)],
        [q.certificationLabel, certificationLabel(ui, p)],
        [q.weightLabel, p.weightApprox],
        [q.availabilityLabel, ui.labels.availability[p.availability]],
        [q.stonesLabel, stoneLines(ui, p).join(' · ')],
      ].filter(([, v]) => v)
    : [];

  const footer = p ? (
    <div className="qv__actions">
      <Button href={productEnquiryLink(store, p)} external icon="whatsapp" variant="accent" className="qv__enquire">
        {ui.catalogue.enquireLong}
      </Button>
      <HeartToggle product={p} withLabel />
    </div>
  ) : null;

  return (
    <Sheet open={open} onClose={close} title={p?.name ?? ''} hideTitle placement="full" size="full" footer={footer} className="qv">
      {p ? (
        <div className="qv__grid">
          <div ref={stageRef} className={`qv__stage card--${p.category}`}>
            <span className="card__halo" aria-hidden="true" />
            <Cutout image={p.image} sizes="(min-width: 1024px) 560px, 92vw" className="qv__img" eager />
          </div>
          <div className="qv__info">
            {p.tag ? <span className="pill pill--soft">{p.tag}</span> : null}
            <h3 className="qv__name">{p.name}</h3>
            <p className="qv__purity">{p.purityTag}</p>
            <dl className="qv__rows">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <h4 className="qv__craft-title">{q.craftLabel}</h4>
            <p className="qv__craft">{p.craftNote}</p>
            <ul className="qv__occ">
              {occasionLabels(ui, p).map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
