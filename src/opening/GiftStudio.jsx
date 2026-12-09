import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from '../components/ui/Icon.jsx';
import { LuckyDrawFormBody } from '../components/modals/LuckyBoxModal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { fill } from '../lib/format.js';
import { waLink } from '../lib/whatsapp.js';
import { readSavedGift, requestGift, rewardPool } from '../lib/rewards.js';
import { track } from '../lib/api.js';
import { sfx, buzz } from '../lib/sfx.js';
import { celebrate } from './celebrate.js';
// three.js only downloads when the visitor opens the Lucky Box
const LuckyBox3D = lazy(() => import('./LuckyBox3D.jsx'));
import SpinWheel from './SpinWheel.jsx';
import ScratchCard from './ScratchCard.jsx';
import { GAMES, PrizeGlyph, useGiftState } from './giftState.jsx';

const EASE = [0.22, 1, 0.36, 1];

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

function SoundToggle() {
  const [muted, setMuted] = useState(sfx.isMuted());
  useEffect(() => sfx.subscribe(setMuted), []);
  return (
    <button
      type="button"
      className="gs-icon-btn"
      onClick={() => {
        sfx.setMuted(!muted);
        if (muted) {
          sfx.unlock();
          sfx.blip();
        }
      }}
      aria-pressed={!muted}
      aria-label={muted ? 'Sound band hai. Chalu karein' : 'Sound chalu hai. Band karein'}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}
      </svg>
    </button>
  );
}

function useCodeCopy(code) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // clipboard blocked
    }
    setCopied(true);
    buzz(8);
    clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1600);
  }, [code]);
  return { copied, copy };
}

function RewardCodeTicket({ code, themeVariant = 'dark' }) {
  const { copied, copy } = useCodeCopy(code);
  return (
    <button
      type="button"
      className={`reward__code reward__code--${themeVariant}`}
      onClick={copy}
      aria-label={`Gift code ${code}. Copy karein`}
    >
      <span className="reward__code-label">Gift code</span>
      <span className="reward__code-value">{code}</span>
      <span className="reward__code-copy">
        {copied ? 'Copied ✓' : <><Icon name="copy" size={16} /> Copy</>}
      </span>
    </button>
  );
}

function RewardActions({ gift, game, onDraw, onDirections, onSwitchGame, onReplay, buttonVariant = 'dark' }) {
  const { store } = useApp();
  const cfg = store.openingRewards ?? {};
  const r = gift.reward;
  const ghostClass = buttonVariant === 'foil' ? 'go-btn go-btn--outline' : 'go-btn go-btn--ghost';
  const otherGames = GAMES.filter((g) => g.id !== game);

  return (
    <>
      <p className="reward__valid">{cfg.validity}</p>
      <div className="reward__actions">
        <a
          className="go-btn go-btn--wa"
          href={giftWhatsAppLink(store, gift)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('reward_whatsapp', { rewardId: r.id, game })}
        >
          <Icon name="whatsapp" size={20} /> WhatsApp par gift save karein
        </a>
        {r.id === 'lucky-draw' && onDraw ? (
          <button type="button" className={ghostClass} onClick={onDraw}>
            <Icon name="gift" size={18} /> Bill se draw entry karein
          </button>
        ) : null}
        {onDirections ? (
          <button type="button" className={ghostClass} onClick={onDirections}>
            <Icon name="pin" size={18} /> Showroom ka raasta
          </button>
        ) : null}
      </div>
      {onSwitchGame ? (
        <div className="reward__switcher" role="group" aria-label="Try another game mode">
          <button type="button" className="reward__switch-btn" onClick={() => onReplay?.(game)}>
            Dobara kheliye
          </button>
          {otherGames.map((g) => (
            <button key={g.id} type="button" className="reward__switch-btn" onClick={() => onSwitchGame(g.id)}>
              {g.label} try karein
            </button>
          ))}
        </div>
      ) : null}
      {gift.source === 'preview' ? <p className="reward__fine">Preview code. Launch par store ka system code bhejega.</p> : null}
      <p className="reward__fine">{cfg.terms}</p>
    </>
  );
}

/** Reveal #1 (Lucky Box): Oxblood Velvet Vault Keepsake Card */
function BoxRewardView({ gift, onDraw, onDirections, onSwitchGame, onReplay }) {
  const r = gift.reward;
  return (
    <div className="reward reward--box" data-reward-mode="box">
      <div className="reward__ribbon" aria-hidden="true">
        <span>VELVET VAULT UNLOCKED</span>
      </div>
      <div className="reward__head">
        <span className="reward__seal reward__seal--box" aria-hidden="true">
          <img src="/assets/opening/gift-box-200.webp" alt="" />
        </span>
        <div>
          <p className="reward__kicker">Velvet Box Khul Gaya</p>
          <h3 className="reward__title">{r.title}</h3>
        </div>
      </div>
      <div className="reward__highlight reward__highlight--box">
        <PrizeGlyph icon={r.icon} />
        <div>
          <strong>{r.big}</strong>
          <span>{r.small}</span>
        </div>
      </div>
      <p className="reward__detail">{r.detail}</p>
      <RewardCodeTicket code={gift.code} themeVariant="dark" />
      <RewardActions
        gift={gift}
        game="box"
        onDraw={onDraw}
        onDirections={onDirections}
        onSwitchGame={onSwitchGame}
        onReplay={onReplay}
      />
    </div>
  );
}

/** Reveal #2 (Spin Wheel): Royal Fortune Winner Medallion Card */
function WheelRewardView({ gift, onDraw, onDirections, onSwitchGame, onReplay }) {
  const r = gift.reward;
  return (
    <div className="reward reward--wheel" data-reward-mode="wheel">
      <div className="reward__chakra-crest" aria-hidden="true">
        <span className="reward__chakra-pointer" />
        <span className="reward__chakra-disc">
          <PrizeGlyph icon={r.icon} />
        </span>
      </div>
      <p className="reward__kicker reward__kicker--center">Spin Wheel Winner · Pakka Inaam</p>
      <h3 className="reward__title reward__title--center">{r.title}</h3>
      <p className="reward__detail reward__detail--center">{r.detail}</p>
      <div className="reward__wheel-chip" aria-hidden="true">
        <span>{r.big}</span>
        <em>{r.small}</em>
      </div>
      <RewardCodeTicket code={gift.code} themeVariant="wheel" />
      <RewardActions
        gift={gift}
        game="wheel"
        onDraw={onDraw}
        onDirections={onDirections}
        onSwitchGame={onSwitchGame}
        onReplay={onReplay}
      />
    </div>
  );
}

/** Reveal #3 (Scratch Card): 24K Gold Foil Certificate Card */
function ScratchRewardView({ gift, onDraw, onDirections, onSwitchGame, onReplay }) {
  const r = gift.reward;
  return (
    <div className="reward reward--scratch" data-reward-mode="scratch">
      <div className="reward__foil-stamp" aria-hidden="true">
        <span>24K FOIL PASS</span>
      </div>
      <div className="reward__head">
        <span className="reward__seal reward__seal--scratch" aria-hidden="true">
          <PrizeGlyph icon={r.icon} />
        </span>
        <div>
          <p className="reward__kicker">Sone Ki Parat Hat Gayi</p>
          <h3 className="reward__title">{r.title}</h3>
        </div>
      </div>
      <p className="reward__detail">{r.detail}</p>
      <RewardCodeTicket code={gift.code} themeVariant="foil" />
      <RewardActions
        gift={gift}
        game="scratch"
        buttonVariant="foil"
        onDraw={onDraw}
        onDirections={onDirections}
        onSwitchGame={onSwitchGame}
        onReplay={onReplay}
      />
    </div>
  );
}

export function RewardCard({ gift, game = gift?.game || 'box', ...rest }) {
  if (game === 'wheel') return <WheelRewardView gift={gift} {...rest} />;
  if (game === 'scratch') return <ScratchRewardView gift={gift} {...rest} />;
  return <BoxRewardView gift={gift} {...rest} />;
}

function BoxGame({ onGift, reduced }) {
  const { store } = useApp();
  const [taps, setTaps] = useState(0);
  const giftP = useRef(null);
  const boxRef = useRef(null);
  const need = 3;
  const left = need - taps;
  return (
    <div className="gs-game gs-game--box">
      <div className="gs-stage gs-stage--box">
        <Suspense fallback={<div className="lb3d lb3d--loading"><img src="/assets/opening/gift-box-400.webp" alt="" /></div>}>
        <LuckyBox3D
          ref={boxRef}
          taps={need}
          reduced={reduced}
          onProgress={(n) => {
            setTaps(n);
            if (n === 1) {
              track('game_start', { game: 'box' });
              giftP.current = requestGift(store, 'box');
            }
          }}
          onOpen={async () => {
            const g = await (giftP.current ?? requestGift(store, 'box'));
            onGift(g, 'box');
          }}
        />
        </Suspense>
        <div className="gs-taps" aria-hidden="true">
          {Array.from({ length: need }).map((_, i) => <i key={i} className={i < taps ? 'is-on' : ''} />)}
        </div>
      </div>
      <button
        type="button"
        className="gs-stage-action"
        onClick={() => boxRef.current?.tap()}
        disabled={left <= 0}
      >
        <Icon name="gift" size={16} />
        {left > 0 ? `Box Tap Karein (${taps}/${need})` : 'Dhakkan khul raha hai…'}
      </button>
      <p className="gs-hint" aria-live="polite">
        {taps === 0 ? <>Box ko <strong>3 baar tap</strong> kijiye. Ghuma bhi sakte hain.</> : left > 0 ? <>Aur <strong>{left}</strong> baar… kuch chamak raha hai!</> : <>Khul raha hai…</>}
      </p>
    </div>
  );
}

function WheelGame({ onGift, reduced }) {
  const { store } = useApp();
  const wheelRef = useRef(null);
  const revealTimer = useRef(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const giftRef = useRef(null);
  const pool = rewardPool(store);
  const order = store.openingRewards?.wheel ?? pool.map((p) => p.id);
  const segments = useMemo(
    () => order.map((id) => pool.find((p) => p.id === id)).filter(Boolean).map((p) => ({ id: p.id, big: p.big, small: p.small })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store],
  );

  useEffect(() => () => clearTimeout(revealTimer.current), []);

  const spin = useCallback(async () => {
    if (busy || done) return;
    setBusy(true);
    sfx.unlock();
    track('game_start', { game: 'wheel' });
    const g = await requestGift(store, 'wheel');
    giftRef.current = g;
    const matches = segments.map((s, i) => (s.id === g.reward.id ? i : -1)).filter((i) => i >= 0);
    const idx = matches.length ? matches[Math.floor(Math.random() * matches.length)] : 0;
    wheelRef.current?.spinTo(idx);
  }, [busy, done, segments, store]);

  return (
    <div className="gs-game gs-game--wheel">
      <div className="gs-stage gs-stage--wheel">
        <SpinWheel
          ref={wheelRef}
          segments={segments}
          reduced={reduced}
          disabled={busy}
          onRequest={spin}
          onLand={() => {
            setDone(true);
            clearTimeout(revealTimer.current);
            revealTimer.current = window.setTimeout(() => onGift(giftRef.current, 'wheel'), reduced ? 100 : 650);
          }}
        />
        <button type="button" className="wheel__hub" onClick={spin} disabled={busy} aria-label="Wheel ghumaiye">
          {busy ? '' : 'SPIN'}
        </button>
      </div>
      <button type="button" className="gs-stage-action" onClick={spin} disabled={busy || done}>
        {done ? 'Ruk gaya!' : busy ? 'Wheel ghoom raha hai…' : 'Chakra Ghumaiye (Spin)'}
      </button>
      <p className="gs-hint" aria-live="polite">
        {done ? 'Ruk gaya!' : busy ? 'Ghoom raha hai… suniye cut-cut' : <>Beech ka <strong>SPIN</strong> dabaiye ya wheel ko jhatka dijiye</>}
      </p>
    </div>
  );
}

function ScratchGame({ onGift }) {
  const { store } = useApp();
  const [gift, setGift] = useState(null);
  const revealTimer = useRef(null);
  useEffect(() => {
    let alive = true;
    requestGift(store, 'scratch').then((g) => alive && setGift(g));
    return () => {
      alive = false;
      clearTimeout(revealTimer.current);
    };
  }, [store]);
  return (
    <div className="gs-game gs-game--scratch">
      <div className="gs-stage gs-stage--scratch">
        <ScratchCard
          disabled={!gift}
          onStart={() => track('game_start', { game: 'scratch' })}
          onReveal={() => {
            clearTimeout(revealTimer.current);
            revealTimer.current = window.setTimeout(() => gift && onGift(gift, 'scratch'), 700);
          }}
        >
          {gift ? (
            <div className="scratch-prize">
              <PrizeGlyph icon={gift.reward.icon} />
              <p className="scratch-prize__big">{gift.reward.big}</p>
              <p className="scratch-prize__small">{gift.reward.title}</p>
            </div>
          ) : null}
        </ScratchCard>
      </div>
      <p className="gs-hint">Sone ki parat ko ungli se ghisiye. Aadha hatte hi gift dikh jayega.</p>
    </div>
  );
}

export default function GiftStudio() {
  const { store, overlay, close, drawTemplate, setDrawTemplate, navigateToSection } = useApp();
  const reduced = useReducedMotion();
  const open = overlay.name === 'drawTheater';
  const [game, setGame] = useState(drawTemplate || 'box');
  const [gift, setGift] = useState(null);
  const [view, setView] = useState('play'); // play | reward | draw
  const [sessionId, setSessionId] = useState(0);
  const { refresh } = useGiftState();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const celebrateTimer = useRef(null);

  useEffect(() => {
    if (!open) {
      clearTimeout(celebrateTimer.current);
      setGift(null);
      setView('play');
      return undefined;
    }
    const saved = readSavedGift(store);
    const wantsDraw = overlay.sku === 'draw';
    const wantsViewSaved = overlay.sku === 'view' && Boolean(saved);
    const nextGame = GAMES.some((g) => g.id === overlay.sku)
      ? overlay.sku
      : wantsViewSaved
        ? saved.game || drawTemplate || 'box'
        : drawTemplate || 'box';

    setSessionId((n) => n + 1);
    setGame(nextGame);
    setGift(wantsViewSaved ? { ...saved, repeat: true } : null);
    setView(wantsDraw ? 'draw' : wantsViewSaved ? 'reward' : 'play');
    track('gift_open', { from: overlay.sku ?? 'page', unlocked: Boolean(saved) });
    return undefined;
  }, [open, overlay.sku, drawTemplate, store]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab' && panelRef.current) {
        const f = panelRef.current.querySelectorAll('button:not([disabled]), a[href], input, select, [tabindex="0"]');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      document.body.style.overflow = prev;
      document.documentElement.classList.remove('has-overlay');
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  const onGift = useCallback((g, modeId) => {
    if (!g) return;
    const tagged = { ...g, game: modeId || g.game || 'box' };
    setGift(tagged);
    setGame(tagged.game);
    setView('reward');
    refresh();
    sfx.fanfare();
    buzz([20, 40, 20, 40, 60]);
    clearTimeout(celebrateTimer.current);
    celebrateTimer.current = window.setTimeout(() => {
      celebrate(panelRef.current?.querySelector('.reward') ?? null);
    }, 60);
  }, [refresh]);

  const switchMode = useCallback((nextId) => {
    sfx.unlock();
    sfx.blip();
    setGame(nextId);
    setDrawTemplate?.(nextId);
    setGift(null);
    setView('play');
    setSessionId((n) => n + 1);
  }, [setDrawTemplate]);

  const title = view === 'draw'
    ? 'Grand Lucky Draw entry'
    : view === 'reward'
      ? (gift?.repeat ? 'Aapka gift' : 'Gift khul gaya!')
      : 'Apna opening gift kholiye';

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="gs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gs-title"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="gs__bg" aria-hidden="true">
            <span className="gs__rays" />
            <span className="gs__glow" />
          </div>
          <motion.div
            className="gs__panel"
            ref={panelRef}
            initial={reduced ? false : { y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { y: 30, opacity: 0 }}
            transition={{ duration: 0.42, ease: EASE }}
          >
            <header className="gs__top">
              <div>
                <p className="gs__eyebrow">{store.tenantMeta.brandName} · Grand Opening</p>
                <h2 id="gs-title" className="gs__title">{title}</h2>
              </div>
              <div className="gs__ctrls">
                <SoundToggle />
                <button ref={closeRef} type="button" className="gs-icon-btn" onClick={close} aria-label="Band karein">
                  <Icon name="close" size={20} />
                </button>
              </div>
            </header>

            {view === 'play' ? (
              <>
                <div className="gs-tabs" role="tablist" aria-label="Gift kholne ka tareeka chuniye">
                  {GAMES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      role="tab"
                      aria-selected={game === g.id}
                      className={`gs-tab ${game === g.id ? 'is-on' : ''}`}
                      onClick={() => switchMode(g.id)}
                    >
                      <img src={g.thumb} alt="" aria-hidden="true" />
                      <span>{g.label}</span>
                    </button>
                  ))}
                </div>
                <div className="gs__body" key={`${sessionId}-${game}`}>
                  {game === 'wheel' ? (
                    <WheelGame key={`wheel-${sessionId}`} onGift={onGift} reduced={reduced} />
                  ) : game === 'scratch' ? (
                    <ScratchGame key={`scratch-${sessionId}`} onGift={onGift} />
                  ) : (
                    <BoxGame key={`box-${sessionId}`} onGift={onGift} reduced={reduced} />
                  )}
                </div>
                <p className="gs__foot">Ek phone par ek gift · Code showroom par lagta hai</p>
              </>
            ) : view === 'reward' && gift ? (
              <motion.div
                key={`reward-${gift.game || game}-${sessionId}`}
                className="gs__body gs__body--reward"
                initial={reduced ? false : { y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <RewardCard
                  gift={gift}
                  game={gift.game || game}
                  onDraw={() => setView('draw')}
                  onDirections={() => {
                    track('directions_click', { from: 'reward' });
                    close();
                    navigateToSection('visit');
                  }}
                  onSwitchGame={switchMode}
                  onReplay={switchMode}
                />
              </motion.div>
            ) : (
              <div className="gs__body gs__body--draw">
                <LuckyDrawFormBody
                  active={open && view === 'draw'}
                  unlockedLabel={store.luckyBoxModule?.title}
                  onDoneClose={close}
                  onReplay={gift ? () => setView('reward') : undefined}
                />
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
