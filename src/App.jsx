import { AppProvider, useApp } from './context/AppContext.jsx';
import Header, { AnnouncementBar } from './components/chrome/Header.jsx';
import Footer from './components/chrome/Footer.jsx';
import QuickView from './components/modals/QuickView.jsx';
import ShortlistDrawer from './components/modals/ShortlistDrawer.jsx';
import LuckyBoxModal from './components/modals/LuckyBoxModal.jsx';
import ShareQRModal from './components/modals/ShareQRModal.jsx';
import Hero from './sections/Hero.jsx';
import Offers from './sections/Offers.jsx';
import Browse from './sections/Browse.jsx';
import Collection from './sections/Collection.jsx';
import Editorial from './sections/Editorial.jsx';
import Bharosa from './sections/Bharosa.jsx';
import LuckyDraw from './sections/LuckyDraw.jsx';
import { Story, Visit } from './sections/StoryVisit.jsx';

function Page() {
  const { ui } = useApp();
  return (
    <>
      <a href="#main" className="skip-link">
        {ui.a11y.skip}
      </a>
      <AnnouncementBar />
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Offers />
        <Browse />
        <Collection />
        <Editorial />
        <Bharosa />
        <LuckyDraw />
        <Story />
        <Visit />
      </main>
      <Footer />
      <QuickView />
      <ShortlistDrawer />
      <LuckyBoxModal />
      <ShareQRModal />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Page />
    </AppProvider>
  );
}
