import { useEffect, useRef, useState } from 'react';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { Contact } from '../shared/kit/ui.jsx';

const LOOKS = [['label', 'Label'], ['sticker', 'Sticker'], ['neon', 'Neon']];
const FONT = "'Archivo Variable', Archivo, sans-serif";

function rounded(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
/** Same frame as the preview, drawn at 1080 x 1920 so it can be sent in the DM. */
async function drawFrame({ image, look, offer, price, shop, area }) {
  const img = new Image();
  img.src = image;
  await img.decode();
  await document.fonts.ready;
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  const s = Math.max(1080 / img.width, 1920 / img.height);
  g.drawImage(img, (1080 - img.width * s) / 2, (1920 - img.height * s) / 2, img.width * s, img.height * s);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (t, size, max, w = 800) => { let z = size; do { g.font = `${w} ${z}px ${FONT}`; z -= 2; } while (g.measureText(t).width > max && z > 24); return z; };
  if (look === 'label') {
    const t = `${offer}  ${price}`; const z = fit(t, 58, 860); const w = g.measureText(t).width + 70; const off = g.measureText(`${offer}  `).width; const x = 540 - w / 2;
    g.fillStyle = '#fff'; rounded(g, x, 330, w, z * 2.1, 24); g.textAlign = 'left'; g.fillStyle = '#0d0f14'; g.fillText(offer, x + 35, 330 + z * 1.08); g.fillStyle = '#e0102b'; g.fillText(price, x + 35 + off, 330 + z * 1.08);
  } else if (look === 'sticker') {
    g.save(); g.translate(540, 470); g.rotate(-0.07); g.fillStyle = '#ffd23f'; rounded(g, -470, -180, 940, 360, 56); g.fillStyle = '#0a0f3c'; fit(price || offer, price ? 230 : 110, 860, 900); g.fillText(price || offer, 0, price ? 40 : 0); if (price) { fit(offer, 62, 840); g.fillText(offer, 0, -112); } g.restore();
  } else {
    g.shadowColor = '#2fe0ff'; g.shadowBlur = 46; g.fillStyle = '#fff'; fit(offer, 96, 940, 900); for (let i = 0; i < 2; i += 1) g.fillText(offer, 540, 380); g.shadowColor = '#ff6a1f'; fit(price || ' ', 220, 940, 900); for (let i = 0; i < 2; i += 1) g.fillText(price, 540, 540); g.shadowBlur = 0;
  }
  g.textAlign = 'center'; const a = `${shop}, ${area}`; const z = fit(a, 50, 860); const w = g.measureText(a).width + 70; g.fillStyle = '#0a0f3c'; rounded(g, 540 - w / 2, 1560, w, z * 2.1, 24); g.fillStyle = '#fff'; g.fillText(a, 540, 1560 + z * 1.08);
  return new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.9); });
}

/** An input that is exactly as wide as what is typed, so the form reads as a sentence. */
function Blank({ value, onChange, label, max, placeholder, numeric }) {
  return (
    <span className="i-blank"><span aria-hidden="true">{value || placeholder}</span><input value={value} onChange={onChange} aria-label={label} maxLength={max} placeholder={placeholder} inputMode={numeric ? 'numeric' : undefined} autoComplete="off" spellCheck="false" /></span>
  );
}

/**
 * A shop owner fills in one sentence and sees it as the opening frame of a reel.
 * The photo they pick stays on their phone (object URL, never uploaded).
 */
export default function HookMaker() {
  const { store, say } = useKit();
  const cfg = store.hookMaker;
  const [v, setV] = useState(cfg.defaults);
  const [scene, setScene] = useState(cfg.scenes[0].id);
  const [look, setLook] = useState('label');
  const [own, setOwn] = useState(null);
  const file = useRef(null);
  useEffect(() => () => own && URL.revokeObjectURL(own), [own]);

  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const digits = v.price.replace(/[^\d,]/g, '');
  const price = digits ? `₹${digits}` : '';
  const offer = v.offer || 'Tumchi offer';
  const shop = v.shop || 'Tumcha dukan';
  const area = v.area || 'Sinnar';
  const image = own ?? cfg.scenes.find((s) => s.id === scene).image;
  const brief = ['Hi Ashish, apni shop ke liye yeh hook banaya hai:', `Hook: ${offer}${price ? ` - ${price}/-` : ''}`, `Shop: ${shop}`, `Area: ${area}`, 'Reel kab ho sakti hai?'].join('\n');
  const save = async () => {
    const blob = await drawFrame({ image, look, offer, price, shop, area });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'reel-hook.jpg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    say('Photo save ho gaya. DM mein laga do.');
  };

  return (
    <section className="i-hook" id="hook" tabIndex={-1} aria-labelledby="hook-title">
      <div className="k-wrap i-hook__grid">
        <div className="i-hook__form">
          <h2 id="hook-title" className="k-h2">{cfg.title}</h2>
          <p className="i-say">
            <span className="i-say__nb"><Blank value={v.shop} onChange={set('shop')} label="Shop name" max={24} placeholder="Tumcha dukan" />,</span> <Blank value={v.area} onChange={set('area')} label="Area" max={20} placeholder="Sinnar" /> mein. Offer hai <span className="i-say__nb"><Blank value={v.offer} onChange={set('offer')} label="Offer" max={28} placeholder="Tumchi offer" />,</span> sirf <span className="i-say__nb">₹<Blank value={v.price} onChange={set('price')} label="Price in rupees" max={7} placeholder="99" numeric />.</span>
          </p>
          <div className="i-pills" role="group" aria-label="Start from">
            {cfg.starters.map((s) => <button key={s.label} type="button" className={v.offer === s.offer ? 'is-on' : ''} aria-pressed={v.offer === s.offer} onClick={() => setV((x) => ({ ...x, offer: s.offer, price: s.price }))}>{s.label}</button>)}
          </div>
          <div className="k-row">
            <Contact className="k-btn k-btn--main k-btn--lg" from="hook-maker" text={brief}>Ashish ko bhejo</Contact>
            <button type="button" className="k-btn i-btn-glass k-btn--lg" onClick={save}><Icon name="camera" size={22} />Photo save karo</button>
          </div>
          <p className="i-hook__note">Tumchi photo phone mein hi rehti hai. Yeh sirf pehli frame ka preview hai.</p>
        </div>

        <div className="i-stage">
          <div className={`i-phone i-phone--${look}`} aria-label={`Preview: ${offer} ${price}, ${shop}, ${area}`} role="img">
            <img src={image} alt="" />
            <p className="i-phone__hook"><span>{offer}</span>{price ? <b>{price}</b> : null}</p>
            <p className="i-phone__addr">{shop}, {area}</p>
          </div>
          <div className="i-dials">
            <div className="i-looks" role="group" aria-label="Text style">{LOOKS.map(([id, n]) => <button key={id} type="button" className={look === id ? 'is-on' : ''} aria-pressed={look === id} onClick={() => setLook(id)}>{n}</button>)}</div>
            <div className="i-scenes" role="group" aria-label="Background">
              {cfg.scenes.map((s) => <button key={s.id} type="button" className={!own && scene === s.id ? 'is-on' : ''} aria-pressed={!own && scene === s.id} aria-label={s.label} onClick={() => { setOwn(null); setScene(s.id); }}><img src={s.image} alt="" loading="lazy" /></button>)}
              <button type="button" className={`i-scenes__own ${own ? 'is-on' : ''}`} onClick={() => file.current.click()} aria-label="Use your own photo"><Icon name="plus" size={24} /></button>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setOwn(URL.createObjectURL(f)); e.target.value = ''; }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
