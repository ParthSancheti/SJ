import './fonts.css';
import '@fontsource-variable/funnel-display';
import '@fontsource-variable/funnel-sans';
import store from '../data/solarData.json';
import VerticalShell from '../shared/kit/VerticalShell.jsx';
import { FloatNav, TabBar } from '../shared/kit/nav.jsx';
import { Contact, Footer, FullViewBand, OfferPage, SavedDrawer } from '../shared/kit/ui.jsx';
import { RewardBand, RewardDialog } from '../shared/kit/Reward.jsx';
import SunHero from './SunHero.jsx';
import Calculator from './Calculator.jsx';
import { Faqs, Parts, Process, Services, Subsidy, Visit, Year } from './sections.jsx';
import css from './solar.css?inline';

/** Two rounds of Oon: the sun, and the panel cell that catches it. */
export function Mark({ size = 40 }) {
  return (
    <svg className="s-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="14.500" cy="14.500" r="11.500" /><path d="M20 15h13l4 4v14l-4 4H19l-4-4V20z" /><path className="l" d="M22 15v22M30 15v22M15 23.500h22M15 30h22" />
    </svg>
  );
}

/** Scratch panel: a dusty solar panel to wipe clean. */
function paintDust(g, w, h) {
  g.fillStyle = '#17233f';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(190,210,240,0.5)';
  g.lineWidth = 1.5;
  for (let x = w / 6; x < w; x += w / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = h / 4; y < h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = 'rgba(196,170,130,0.62)';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i += 1) {
    g.fillStyle = i % 3 ? 'rgba(226,204,166,0.35)' : 'rgba(120,96,62,0.25)';
    const r = Math.random() * 2.4;
    g.fillRect(Math.random() * w, Math.random() * h, r, r);
  }
}
const Cloth = () => <svg viewBox="0 0 56 56"><path d="M8 14c8-6 14 4 20-1s14-5 20 2c4 8-2 12 0 20-4 9-13 4-20 8-8 3-14 1-19-5 3-9-3-15-1-24z" fill="#ffb01f" stroke="#a86a00" strokeWidth="1.500" /><path d="M16 20c6 3 10-2 16 1M18 32c6-2 12 3 19-1" fill="none" stroke="#a86a00" strokeWidth="1.500" /></svg>;

const FLAKES = ['#e2cca6', '#b99c6c', '#d8c39a'];
const CLOTH = <Cloth />;

const savedItems = [
  ...store.activeOffers.map((o) => ({ id: o.id, title: o.title, sub: o.summary })),
  ...store.catalogue.map((p) => ({ id: p.sku, title: p.name, sub: p.spec })),
];
const GAME_LABELS = { scratch: { label: 'Panel saaf karo', line: 'Dhool pocho, gift dekho' } };
const gift = <RewardBand labels={GAME_LABELS} />;

const LINKS = [['calculator', 'Planner'], ['subsidy', 'Subsidy'], ['offers', 'Services'], ['catalogue', 'Parts'], ['year', 'Saal bhar'], ['visit', 'Milo']];
const TABS = [
  { label: 'Ghar', icon: 'home', section: 'top' },
  { label: 'Subsidy', icon: 'shield', section: 'subsidy' },
  { label: 'Plan', icon: 'bolt', section: 'calculator', main: true },
  { label: 'Services', icon: 'tool', section: 'offers' },
  { label: 'Chat', icon: 'whatsapp', contact: 'survey' },
];

export default function SolarApp() {
  return (
    <VerticalShell
      store={store}
      basePath="/solar"
      Mark={Mark}
      css={css}
      top={<FloatNav links={LINKS} cta={<Contact className="k-btn s-btn-gold k-btn--sm k-float__cta" from="nav" template="survey" icon={false}>Free survey</Contact>} />}
      spotlight={<><SunHero /><Calculator /><Subsidy /><Services /><Year />{gift}<FullViewBand title="Poori jankari dekho" sub="Parts, steps, societies and common questions" /><Visit /></>}
      full={<><SunHero /><Calculator /><Subsidy /><Services /><Parts /><Process /><Year /><Faqs />{gift}<Visit /></>}
      offer={<OfferPage labels={{ points: 'Isme kya hai', eligibility: 'Kiske liye', more: 'Aur services' }} />}
      bottom={(
        <>
          <Footer links={[['calculator', 'Bill planner'], ['subsidy', 'Subsidy status'], ['offers', 'Services'], ['catalogue', 'Parts'], ['faqs', 'Questions'], ['visit', 'Visit']]} ledger={[['MNRE', store.license.empanel], ['Licence', store.license.electrical], ['GSTIN', store.license.gstin]]} note="Sample company for the Retobiz solar template. Savings are estimates." />
          <TabBar items={TABS} />
          <SavedDrawer items={savedItems} empty="Tap the heart on a service or part to keep it here, then ask us about all of them at once." />
          <RewardDialog paintFoil={paintDust} coin={CLOTH} labels={GAME_LABELS} flakes={FLAKES} hint="Dhool pocho" />
        </>
      )}
    />
  );
}
