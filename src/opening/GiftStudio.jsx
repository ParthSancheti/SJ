import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../components/ui/Icon.jsx';
import { LuckyDrawFormBody } from '../components/modals/LuckyBoxModal.jsx';
import { useApp } from '../context/AppContext.jsx';
import GiftTheater from '../shared/games/GiftTheater.jsx';
import { GAME_IDS } from '../shared/games/meta.js';
import { fill } from '../lib/format.js';
import { waLink } from '../lib/whatsapp.js';
import { clearSavedGift, readSavedGift, requestGift, rewardPool } from '../lib/rewards.js';
import { track } from '../lib/api.js';
import { GoldCoin, paintGoldFoil } from './ScratchCard.jsx';
import { useGiftState } from './giftState.jsx';

export function giftWhatsAppLink(store, gift) {
  const tpl = store.whatsappTemplates?.giftClaim
    ?? 'Namaste {brandName}, mujhe opening gift mila hai: {rewardTitle}. Code: {code}.';
  const text = fill(tpl, {
    brandName: store.tenantMeta.brandName,
    rewardTitle: gift?.reward?.title ?? '',
    code: gift?.code ?? '',
  });
  return waLink(store.tenantMeta.whatsappNumber, text);
}

/**
 * Jewellery's gift room. Four games in the colours of the current theme, one gift per phone,
 * and the bill form for the grand draw. overlay.sku: a game id, 'view' (saved gift) or 'draw' (form).
 */
export default function GiftStudio() {
  const { store, theme, overlay, close, drawTemplate, setDrawTemplate, navigateToSection } = useApp();
  const open = overlay.name === 'drawTheater';
  const want = overlay.sku;
  const [form, setForm] = useState(false);
  const { gift: saved, refresh } = useGiftState();
  const cfg = store.openingRewards;
  const prizes = useMemo(() => rewardPool(store), [store]);
  const game = GAME_IDS.includes(drawTemplate) ? drawTemplate : 'box';

  useEffect(() => {
    if (!open) return;
    setForm(want === 'draw');
    if (GAME_IDS.includes(want) && want !== drawTemplate) setDrawTemplate(want);
    track('gift_open', { from: want ?? 'page', game, unlocked: Boolean(readSavedGift(store)) });
    // runs once per opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, want]);

  const getGift = useCallback((g) => { track('game_start', { game: g }); return requestGift(store, g); }, [store]);
  const scratch = useMemo(() => ({ paintFoil: (g, w, h) => paintGoldFoil(g, w, h, theme), coin: <GoldCoin silver={theme === 'chandi'} />, hint: 'Sikke se ghisiye' }), [theme]);

  return (
    <GiftTheater
      open={open} onClose={close} look={theme} games={store.drawTemplates?.options ?? GAME_IDS} game={game} onGame={setDrawTemplate}
      copy={{ title: 'Apna gift kholiye', won: 'Yeh aapka hai', foot: 'Ek phone par ek gift. Game koi bhi chuniye.', skip: 'Seedha gift dikhaiye', again: 'Phir se kheliye', busy: 'Ruk jaiye…' }}
      labels={{ box: { line: 'Dabaye rakhiye, dhakkan khulega', cta: 'Dabaye rakhiye' }, wheel: { line: 'Ungli se zor se ghumaiye', cta: 'Ghumaiye' }, slot: { line: 'Lever kheenchiye, letters rukne dijiye', cta: 'Lever kheenchiye' }, scratch: { line: theme === 'chandi' ? 'Chandi ki parat ghisiye' : 'Sone ki parat ghisiye' } }}
      prizes={prizes} order={cfg?.wheel} getGift={getGift} saved={saved} startWon={want === 'view' && Boolean(saved)} onReveal={refresh}
      scratch={scratch} detail={cfg?.validity}
      fine={cfg?.terms}
      onFresh={!saved || saved.source === 'preview' ? () => { clearSavedGift(store); refresh(); } : undefined}
      renderActions={(gift) => (
        <>
          <a className="gt-btn" href={giftWhatsAppLink(store, gift)} target="_blank" rel="noopener noreferrer" onClick={() => track('reward_whatsapp', { rewardId: gift.reward.id, game: gift.game })}><Icon name="whatsapp" size={22} />WhatsApp par save karein</a>
          {gift.reward.id === 'lucky-draw' ? <button type="button" className="gt-btn gt-btn--quiet" onClick={() => setForm(true)}><Icon name="gift" size={19} />Bill se draw entry karein</button> : null}
          <button type="button" className="gt-btn gt-btn--quiet" onClick={() => { track('directions_click', { from: 'reward' }); close(); navigateToSection('visit'); }}><Icon name="pin" size={19} />Showroom ka raasta</button>
        </>
      )}
      panelTitle="Grand Lucky Draw entry"
      panel={form ? <LuckyDrawFormBody active={open && form} unlockedLabel={store.luckyBoxModule?.title} onDoneClose={close} onReplay={saved ? () => setForm(false) : undefined} /> : null}
    />
  );
}
