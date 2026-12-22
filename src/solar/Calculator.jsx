import { useMemo, useState } from 'react';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { Contact } from '../shared/kit/ui.jsx';
import { Roll } from '../shared/kit/nav.jsx';
import { planFor } from './solarMath.js';

const rs = (n) => `₹${n.toLocaleString('en-IN')}`;
const QUICK = [1500, 3000, 6000, 10000];

export default function Calculator() {
  const { store } = useKit();
  const cfg = store.calculator;
  const paused = store.subsidy.status !== 'open';
  const [bill, setBill] = useState(cfg.defaultBill);
  const [text, setText] = useState(String(cfg.defaultBill));
  const p = useMemo(() => planFor(bill, cfg), [bill, cfg]);
  const slide = (v) => { setBill(v); setText(String(v)); };
  const type = (v) => {
    const clean = v.replace(/\D/g, '').slice(0, 5);
    setText(clean);
    const n = Number(clean);
    if (n >= cfg.min && n <= cfg.max) setBill(n);
  };
  const out = text !== String(bill);
  return (
    <section className="k-section s-calc" id="calculator" tabIndex={-1} aria-labelledby="calc-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="calc-title" className="k-h2">{cfg.title}</h2><p className="k-lead">{cfg.sub}</p></header>
        <div className="s-bento">
          <div className="s-tile s-tile--bill">
            <h3>Mahine ka light bill</h3>
            <label className="s-amount"><span aria-hidden="true">₹</span><input inputMode="numeric" value={text ? Number(text).toLocaleString('en-IN') : ''} style={{ width: `${Math.max(3, text.length) + 0.55}ch` }} onChange={(e) => type(e.target.value)} onBlur={() => setText(String(bill))} aria-label="Monthly light bill in rupees" aria-describedby="bill-range" /></label>
            <input type="range" className="s-range" min={cfg.min} max={cfg.max} step={100} value={bill} style={{ '--k': (bill - cfg.min) / (cfg.max - cfg.min) }} onChange={(e) => slide(Number(e.target.value))} aria-label="Monthly light bill" aria-valuetext={rs(bill)} />
            <p id="bill-range" className="s-tile__small">{out ? `${rs(cfg.min)} se ${rs(cfg.max)} ke beech likho` : `Matlab lagbhag ${p.units} units har mahine`}</p>
            <div className="s-quick" role="group" aria-label="Common bills">{QUICK.map((q) => <button key={q} type="button" className={q === bill ? 'is-on' : ''} aria-pressed={q === bill} onClick={() => slide(q)}>{rs(q)}</button>)}</div>
          </div>

          <div className="s-tile s-tile--save" aria-live="polite">
            <h3>Saal mein bachat</h3>
            <p className="s-big"><Roll value={p.saving} format={rs} /></p>
            <div className="s-bars">
              <div style={{ '--w': 1 }}><span>Abhi</span><i /><b>{rs(bill)}</b></div>
              <div className="is-new" style={{ '--w': Math.max(0.02, p.newBill / bill) }}><span>Solar ke baad</span><i /><b>{rs(p.newBill)}</b></div>
            </div>
          </div>

          <div className="s-tile s-tile--roof">
            <div className="s-tile__pair"><p><b>{p.panels}</b> panels</p><p><b>{p.area}</b> sq ft chhat</p></div>
            <div className="s-panels" style={{ '--cols': p.panels > 6 ? Math.ceil(p.panels / 2) : p.panels }} role="img" aria-label={`${p.panels} panels in ${p.panels > 6 ? 'two rows' : 'one row'}`}>
              {Array.from({ length: p.panels }, (_, i) => <i key={i} style={{ animationDelay: `${i * 24}ms` }} />)}
            </div>
          </div>

          <div className="s-tile s-tile--kw"><h3>System size</h3><p className="s-big">{p.kw}<small>kW</small></p><p className="s-tile__small">{p.capped ? `${cfg.maxHomeKw} kW se zyada chahiye. Site par plan karenge.` : `Mahine mein ${p.made} units banega`}</p></div>

          <div className="s-tile s-tile--sub"><h3>Central subsidy</h3><p className="s-big s-big--mid" data-off={paused}>{rs(p.subsidy)}</p><p className="s-tile__small">{paused ? <>Abhi ruki hui hai. <a href="#subsidy">Status dekho</a></> : 'Applications khule hain'}</p></div>

          <div className="s-tile s-tile--go">
            <p>{p.kw} kW ka plan taiyaar. Ab chhat dekhni baaki hai.</p>
            <Contact className="k-btn s-btn-gold k-btn--lg" from="calculator" template="plan" vars={{ bill: bill.toLocaleString('en-IN'), kw: p.kw, panels: p.panels, area: p.area }}>Yeh plan bhejo</Contact>
          </div>
        </div>
        <details className="s-how"><summary>Hisaab kaise lagaya<Icon name="plus" size={20} /></summary>
          <ul>{cfg.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p>Slabs: {cfg.tariff.slabs.map((s) => `₹${s.rate}${s.upTo ? ` up to ${s.upTo}` : ' above that'}`).join(', ')}. <a href={cfg.tariff.sourceUrl} target="_blank" rel="noopener noreferrer">{cfg.tariff.sourceLabel}</a></p>
        </details>
      </div>
    </section>
  );
}
