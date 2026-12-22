import '@fontsource-variable/gabarito';
import '@fontsource-variable/onest';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import store from '../data/groceryData.json';
import VerticalShell from '../shared/kit/VerticalShell.jsx';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { FloatNav, TabBar } from '../shared/kit/nav.jsx';
import { Footer, FullViewBand, OfferPage, SavedDrawer } from '../shared/kit/ui.jsx';
import { RewardBand, RewardDialog } from '../shared/kit/Reward.jsx';
import { Aisles, Catalogue, Hero, Offers, ReadyLists, Season, Trust, Visit } from './sections.jsx';
import { BasketProvider, BasketSheet, SearchSheet, useBasket } from './basket.jsx';
import css from './grocery.css?inline';

/** A basket with a leaf of methi over the rim. */
export function Mark({ size = 40 }) {
  return (
    <svg className="g-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path className="l" d="M20 18C18 9 23 4 32 3c1 9-4 14-12 15z" /><path className="l2" d="M18 18C10 17 7 13 7 7c7 0 11 4 11 11z" /><path className="b" d="M4 17h32l-3.600 16.200A4.500 4.500 0 0 1 28 37H12a4.500 4.500 0 0 1-4.400-3.800z" /><path className="w" d="M14 23v8M20 23v8M26 23v8" />
    </svg>
  );
}

function BasketCta() {
  const { open } = useKit();
  const { lines } = useBasket();
  return <button type="button" className="k-btn k-btn--main k-btn--sm k-float__cta" onClick={() => open('basket')}><Icon name="bag" size={20} />Basket{lines.length ? ` (${lines.length})` : ''}</button>;
}
function Search() {
  const { open } = useKit();
  return <button type="button" className="k-iconbtn k-iconbtn--bare" onClick={() => open('search')} aria-label="Search the shop"><Icon name="search" /></button>;
}
function Tabs() {
  const { lines } = useBasket();
  return (
    <TabBar items={[
      { label: 'Dukan', icon: 'store', section: 'top' },
      { label: 'Khaane', icon: 'grid', section: 'categories' },
      { label: 'Basket', icon: 'bag', overlay: 'basket', main: true, count: lines.length },
      { label: 'Offers', icon: 'gift', section: 'offers' },
      { label: 'Chat', icon: 'whatsapp', contact: 'general' },
    ]} />
  );
}

/** Scratch panel: brown kraft paper tied with string. */
function paintKraft(g, w, h) {
  g.fillStyle = '#c39a67';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i += 1) {
    g.fillStyle = i % 2 ? 'rgba(90,58,24,0.10)' : 'rgba(255,240,214,0.12)';
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 16, 1);
  }
  g.strokeStyle = '#fbf4e4';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w, h * 0.5); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h);
  g.ellipse(w * 0.44, h * 0.42, w * 0.075, h * 0.06, 0.5, 0, Math.PI * 2);
  g.moveTo(w * 0.62, h * 0.4); g.ellipse(w * 0.56, h * 0.42, w * 0.075, h * 0.06, -0.5, 0, Math.PI * 2);
  g.stroke();
}
const Coin = () => <svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" fill="#c9b27a" stroke="#7d6a35" strokeWidth="2" /><circle cx="28" cy="28" r="19" fill="none" stroke="#7d6a35" /><text x="28" y="37" textAnchor="middle" fontSize="25" fontWeight="700" fill="#5c4c20">₹</text></svg>;

const savedItems = [
  ...store.catalogue.map((p) => ({ id: p.sku, title: p.name, sub: p.spec })),
  ...store.activeOffers.map((o) => ({ id: o.id, title: o.title, sub: o.summary })),
];
const gift = <RewardBand cta="Khol ke dekho" art={<span className="g-packet" aria-hidden="true"><i /><b /></span>} />;

export default function GroceryApp() {
  return (
    <VerticalShell
      store={store}
      basePath="/grocery"
      Mark={Mark}
      css={css}
      wrap={BasketProvider}
      top={<FloatNav links={[['categories', 'Khaane'], ['ready', 'Ready list'], ['offers', 'Offers'], ['season', 'Season'], ['visit', 'Milo']]} extra={<Search />} cta={<BasketCta />} />}
      spotlight={<><Hero /><Aisles /><ReadyLists /><Offers /><Season />{gift}<FullViewBand title="Poori dukan dekho" sub="Every shelf, with your basket alongside" /><Visit /></>}
      full={<><Hero /><Aisles /><Catalogue /><ReadyLists /><Offers /><Season /><Trust />{gift}<Visit /></>}
      offer={<OfferPage labels={{ more: 'Aur bhi hai' }} />}
      bottom={(
        <>
          <Footer links={[['ready', 'Ready lists'], ['categories', 'Aisles'], ['offers', 'Offers'], ['season', 'Season'], ['trust', 'Our weights'], ['visit', 'Visit']]} ledger={[['FSSAI', store.license.fssai], ['GSTIN', store.license.gstin], ['Weights', store.license.weights]]} note="Sample store for the Retobiz grocery template." />
          <Tabs />
          <SavedDrawer items={savedItems} empty="Tap the heart on anything you buy often. It stays here for next time." />
          <BasketSheet />
          <SearchSheet />
          <RewardDialog paintFoil={paintKraft} coin={<Coin />} flakes={['#c39a67', '#e2c79d', '#8d6838']} hint="Kagaz ghiso" />
        </>
      )}
    />
  );
}
