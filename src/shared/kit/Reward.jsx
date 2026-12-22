import { useCallback, useEffect, useMemo, useState } from 'react';
import GiftTheater from '../games/GiftTheater.jsx';
import GameTiles from '../games/GameTiles.jsx';
import { clearSavedGift, readSavedGift, requestGift, rewardPool } from '../../lib/rewards.js';
import { track } from '../../lib/api.js';
import Icon from './icons.jsx';
import { useKit } from './context.jsx';
import { Contact } from './ui.jsx';

/** The gift room for this shop: four games, one gift per phone, on the same rules as Jewellery and Medical. */
export function RewardDialog({ paintFoil, coin, flakes, hint, labels }) {
  const { store, overlay, close, goToSection } = useKit();
  const isOpen = overlay.name === 'reward';
  const cfg = store.openingRewards;
  const asked = overlay.data?.game;
  const [game, setGame] = useState(cfg.defaultGame);
  const [saved, setSaved] = useState(() => readSavedGift(store));
  const prizes = useMemo(() => rewardPool(store), [store]);
  useEffect(() => {
    if (!isOpen) return;
    setSaved(readSavedGift(store)); if (cfg.games.includes(asked)) setGame(asked);
    track(`${store.vertical}_gift_open`, { game: asked });
  }, [asked, cfg, isOpen, store]);
  const getGift = useCallback((g) => requestGift(store, g), [store]);
  const scratch = useMemo(() => ({ paintFoil, coin, flakes, hint }), [paintFoil, coin, flakes, hint]);
  const visit = document.getElementById('visit') ? 'visit' : 'contact';
  return (
    <GiftTheater
      open={isOpen} onClose={close} look={store.vertical} games={cfg.games} game={game} onGame={setGame} labels={labels}
      prizes={prizes} order={cfg.wheel} getGift={getGift} saved={saved} startWon={overlay.data?.view === true && Boolean(saved)} onReveal={setSaved}
      scratch={scratch} detail={cfg.validity} fine={cfg.terms}
      onFresh={!saved || saved.source === 'preview' ? () => { clearSavedGift(store); setSaved(null); } : undefined}
      renderActions={(gift) => (
        <>
          <Contact className="gt-btn" from="reward" template="reward" vars={{ rewardTitle: gift.reward.title, code: gift.code }}>{store.tenantMeta.whatsappNumber ? 'WhatsApp par save karo' : 'DM mein code bhejo'}</Contact>
          <button type="button" className="gt-btn gt-btn--quiet" onClick={() => { close(); goToSection(visit); }}><Icon name="pin" size={19} />{visit === 'visit' ? 'Raasta aur timing' : 'Milne ka tareeka'}</button>
        </>
      )}
    />
  );
}

export function RewardBand({ labels }) {
  const { store, open, overlay } = useKit();
  const cfg = store.openingRewards;
  const mine = useMemo(() => readSavedGift(store), [store, overlay.name]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="k-section k-section--tight" id="gift" tabIndex={-1} aria-labelledby="gift-title">
      <div className="k-wrap">
        <div className="k-gift">
          <header><h2 id="gift-title" className="k-h2">{cfg.title}</h2><p>{cfg.sub}</p></header>
          <GameTiles look={store.vertical} games={cfg.games} labels={labels} onPick={(g) => open('reward', { game: g })} />
          {mine ? <button type="button" className="k-gift__mine" onClick={() => open('reward', { view: true })}><img src={mine.reward.art} alt="" width="56" height="56" /><span><strong>{mine.reward.title}</strong>Code {mine.code}</span></button> : null}
        </div>
      </div>
    </section>
  );
}
