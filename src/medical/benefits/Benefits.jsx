import { useCallback, useEffect, useMemo, useState } from 'react';
import MIcon from '../icons.jsx';
import { useMed } from '../MedContext.jsx';
import { medWa } from '../lib.js';
import GiftTheater from '../../shared/games/GiftTheater.jsx';
import GameTiles from '../../shared/games/GameTiles.jsx';
import { clearSavedGift, readSavedGift, requestGift, rewardPool } from '../../lib/rewards.js';
import { track } from '../../lib/api.js';
import { CareCoin, paintSilverFoil } from './MedScratch.jsx';

/** Aarogya's names for the four games. */
export const GAMES = {
  box: { label: 'Care Box', line: 'Dabaye rakho, box khulega' },
  wheel: { label: 'Benefit Wheel', line: 'Ek baar ghumao' },
  slot: { label: 'Lucky Lever', line: 'Lever kheencho, benefit aayega' },
  scratch: { label: 'Scratch Card', line: 'Silver foil ghiso' },
};
const SCRATCH = { paintFoil: paintSilverFoil, coin: <CareCoin />, hint: 'Coin se scratch kijiye', flakes: ['#DDE3E6', '#B7BFC4', '#FFFFFF', '#9AA6AB'] };

/** The benefit room. Sound follows the store's own setting, which is off until the visitor turns it on. */
export function BenefitStudio() {
  const { store, overlay, close, sound, setSound, goToSection } = useMed();
  const isOpen = overlay.name === 'benefit';
  const cfg = store.openingRewards;
  const asked = overlay.data?.game;
  const [game, setGame] = useState(cfg.defaultGame);
  const [saved, setSaved] = useState(() => readSavedGift(store));
  const prizes = useMemo(() => rewardPool(store), [store]);
  useEffect(() => {
    if (!isOpen) return;
    const mine = readSavedGift(store);
    setSaved(mine); if (GAMES[asked]) setGame(asked);
    track('med_benefit_open', { unlocked: Boolean(mine) });
  }, [asked, isOpen, store]);
  const getGift = useCallback((g) => { track('med_game_start', { game: g }); return requestGift(store, g); }, [store]);
  return (
    <GiftTheater
      open={isOpen} onClose={close} look="medical" games={cfg.games} game={game} onGame={setGame} labels={GAMES}
      copy={{ title: 'Apna benefit kholo', won: 'Yeh aapka hai', code: 'Benefit code', skip: 'Seedha benefit dikhao', foot: 'Ek phone, ek benefit. Koi kharidi zaroori nahi.', fresh: 'Demo: naya benefit' }}
      prizes={prizes} order={cfg.wheel} getGift={getGift} saved={saved} startWon={overlay.data?.view === true && Boolean(saved)} onReveal={setSaved}
      scratch={SCRATCH} quiet={!sound} onQuiet={(q) => setSound(!q)} detail={cfg.validity} fine={cfg.terms}
      onFresh={!saved || saved.source === 'preview' ? () => { clearSavedGift(store); setSaved(null); } : undefined}
      renderActions={(gift) => (
        <>
          <a className="gt-btn" href={medWa(store, 'reward', { rewardTitle: gift.reward.title, code: gift.code })} target="_blank" rel="noopener noreferrer" onClick={() => track('med_reward_wa', { id: gift.reward.id })}><MIcon name="whatsapp" size={22} />WhatsApp par save karo</a>
          <button type="button" className="gt-btn gt-btn--quiet" onClick={() => { close(); goToSection('visit'); }}><MIcon name="map" size={19} />Timing aur raasta</button>
        </>
      )}
    />
  );
}

/* ------------------------------------------------------------ page section */

export function BenefitsSection() {
  const { store, open, overlay } = useMed();
  const cfg = store.openingRewards;
  const saved = useMemo(() => readSavedGift(store), [store, overlay.name]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="m-section" id="benefits" tabIndex={-1} aria-labelledby="m-ben-title">
      <div className="m-wrap">
        <div className="m-benefits">
          <header className="m-benefits__head">
            <h2 id="m-ben-title" className="m-h2">{cfg.title}</h2>
            <p className="m-lead">{cfg.sub}</p>
            <ul className="m-benefits__list" role="list">
              {rewardPool(store).map((p) => <li key={p.id}><img src={p.art} alt="" width="44" height="44" loading="lazy" /> {p.title}</li>)}
            </ul>
          </header>
          <GameTiles look="medical" games={cfg.games} labels={GAMES} onPick={(g) => open('benefit', { game: g })} />
          {saved ? (
            <button type="button" className="m-benefits__mine" onClick={() => open('benefit', { view: true })}><MIcon name="check" size={18} /><span>Aapka benefit: <strong>{saved.reward.title}</strong>, code <code>{saved.code}</code></span></button>
          ) : null}
          <p className="m-fine">{cfg.terms}</p>
        </div>
      </div>
    </section>
  );
}
