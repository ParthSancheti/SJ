import '@fontsource-variable/archivo/standard.css';
import '@fontsource-variable/onest';
import '@fontsource/mukta/devanagari-700.css';
import store from '../data/influencerData.json';
import VerticalShell from '../shared/kit/VerticalShell.jsx';
import { FloatNav, TabBar } from '../shared/kit/nav.jsx';
import { Contact, Footer, FullViewBand, OfferPage, SavedDrawer } from '../shared/kit/ui.jsx';
import { Beyond, Bookings, ContactSection, Hero, Process, Reels } from './sections.jsx';
import { ReelTile } from './Reel.jsx';
import HookMaker from './HookMaker.jsx';
import css from './influencer.css?inline';

/** Three nested light frames from the portrait. Read together they make an A. */
export function Mark({ size = 40 }) {
  return (
    <svg className="i-mark" width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M4 35 20 4l16 31" /><path d="M11.5 35 20 18.500l8.500 16.500" /><path d="M17.500 35 20 30l2.500 5" />
    </svg>
  );
}

const savedItems = [
  ...store.activeOffers.map((o) => ({ id: o.id, title: o.title, sub: o.summary })),
  ...store.catalogue.map((r) => ({ id: r.sku, title: `${r.place} reel`, sub: `${r.hook} ${r.price}` })),
];

export default function InfluencerApp() {
  return (
    <VerticalShell
      store={store}
      basePath="/influencer"
      Mark={Mark}
      css={css}
      top={<FloatNav links={[['reels', 'Reels'], ['hook', 'Hook banao'], ['offers', 'Booking'], ['beyond', 'Aur bhi'], ['contact', 'Milo']]} cta={<Contact className="k-btn k-btn--main k-btn--sm k-float__cta" from="nav" icon={false}>DM karo</Contact>} />}
      spotlight={<><Hero /><Reels limit={9} /><HookMaker /><Bookings /><Beyond /><FullViewBand title="Poora profile dekho" sub="Every brand reel, and how a booking works" /><ContactSection /></>}
      full={<><Hero /><Reels /><HookMaker /><Bookings /><Process /><Beyond /><ContactSection /></>}
      offer={(
        <OfferPage
          labels={{ eligibility: 'Good for', more: 'Other bookings' }}
          renderMedia={(o) => {
            const example = store.catalogue.find((r) => r.sku === o.example);
            return <div className="i-detailmedia"><img src={o.image} alt={o.imageAlt} />{example ? <ReelTile reel={example} tier={example.video ? 'video' : 'm'} /> : null}</div>;
          }}
        />
      )}
      bottom={(
        <>
          <Footer links={[['hook', 'Hook maker'], ['reels', 'Brand reels'], ['offers', 'Bookings'], ['contact', 'Contact']]} note="Shop names belong to their owners and appear because each was featured in a public reel." />
          <TabBar items={[
            { label: 'Ashish', icon: 'user', section: 'top' },
            { label: 'Reels', icon: 'film', section: 'reels' },
            { label: 'Hook', icon: 'plus', section: 'hook', main: true },
            { label: 'Booking', icon: 'calendar', section: 'offers' },
            { label: 'DM', icon: 'dm', contact: 'general' },
          ]} />
          <SavedDrawer items={savedItems} empty="Tap the heart on a reel or booking you like. Then send Ashish the whole list in one DM." />
        </>
      )}
    />
  );
}
