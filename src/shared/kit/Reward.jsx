import { useEffect, useState } from 'react';
import ScratchSurface from '../../components/ui/ScratchSurface.jsx';
import { readSavedGift, requestGift, rewardPool } from '../../lib/rewards.js';
import Icon from './icons.jsx';
import { useKit } from './context.jsx';
import { Contact, Dialog } from './ui.jsx';

/** One scratch reward per phone, on the same engine and rules as Jewellery and Medical. */
export function RewardDialog({ paintFoil, coin, flakes, hint }) {
  const { store, overlay, close } = useKit();
  const isOpen = overlay.name === 'reward';
  const [gift, setGift] = useState(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!isOpen) return undefined;
    let alive = true;
    const mine = readSavedGift(store);
    setShown(Boolean(mine));
    if (mine) setGift(mine);
    else requestGift(store, 'scratch').then((g) => alive && setGift(g));
    return () => { alive = false; };
  }, [isOpen, store]);
  const cfg = store.openingRewards;
  return (
    <Dialog open={isOpen} onClose={close} title={shown ? 'Your gift' : cfg.title}>
      <div className="k-reward">
        {shown && gift ? (
          <div className="k-reward__won" role="status">
            <Icon name={gift.reward.icon} size={34} />
            <h3>{gift.reward.title}</h3>
            <p>{gift.reward.detail}</p>
            <p className="k-reward__code">{gift.code}</p>
            <Contact className="k-btn k-btn--main k-btn--block" from="reward" template="reward" vars={{ rewardTitle: gift.reward.title, code: gift.code }}>Save the code on WhatsApp</Contact>
            <p className="k-note">{cfg.validity} {cfg.terms}{gift.source === 'preview' ? ' Preview code: the shop system issues the final one at launch.' : ''}</p>
          </div>
        ) : (
          <>
            <ScratchSurface paintFoil={paintFoil} aspect={1.5} threshold={0.45} coin={coin} hint={hint} revealLabel="Show without scratching" flakeColors={flakes} disabled={!gift} onReveal={() => setTimeout(() => setShown(true), 700)}>
              {gift ? <div className="k-reward__prize"><strong>{gift.reward.big}</strong><span>{gift.reward.small}</span></div> : null}
            </ScratchSurface>
            <p className="k-note">{cfg.sub}</p>
          </>
        )}
      </div>
    </Dialog>
  );
}

export function RewardBand({ art, cta }) {
  const { store, open } = useKit();
  const cfg = store.openingRewards;
  const mine = readSavedGift(store);
  return (
    <section className="k-section k-section--tight" id="gift" tabIndex={-1} aria-labelledby="gift-title">
      <div className="k-wrap">
        <div className="k-gift">
          {art}
          <div>
            <h2 id="gift-title" className="k-h2">{cfg.title}</h2>
            <p>{mine ? `Yours: ${mine.reward.title}, code ${mine.code}.` : `${cfg.sub} You could get ${rewardPool(store).map((p) => p.title.toLowerCase()).join(', ')}.`}</p>
            <button type="button" className="k-btn k-btn--brand" onClick={() => open('reward')}>{mine ? 'Open my gift' : cta}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
