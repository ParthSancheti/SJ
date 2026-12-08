import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from '../components/ui/Icon.jsx';
import { LuckyDrawFormBody } from '../components/modals/LuckyBoxModal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { fill } from '../lib/format.js';
import { waLink } from '../lib/whatsapp.js';
import { clearSavedGift, normalizeGame, readSavedGift, requestGift, rewardPool } from '../lib/rewards.js';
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

/**
 * Distinct bespoke visual artwork for each game's gift reveal card so
 * Lucky Box, Spin Wheel, and Scratch Card each celebrate with their own visual identity.
 */
function RevealVisual({ game, reward }) {
  if (game === 'wheel') {
    return (
      <div className="reward-art reward-art--wheel" aria-hidden="true">
        <span className="reward-art__pin" />
        <span className="reward-art__dial">
          <span className="reward-art__slice">{reward.big}</span>
        </span>
        <span className="reward-art__hub">★</span>
      </div>
    );
  }
  if (game === 'scratch') {
    return (
      <div className="reward-art reward-art--scratch" aria-hidden="true">
        <span className="reward-art__foil-corner" />
        <span className="reward-art__stamp">24K PASS</span>
        <strong className="reward-art__metric">{reward.big}</strong>
      </div>
    );
  }
  return (
    <div className="reward-art reward-art--box" aria-hidden="true">
      <span className="reward-art__rays" />
      <span className="reward-art__lid" />
      <span className="reward-art__pedestal">
        <PrizeGlyph icon={reward.icon} />
      </span>
      <span className="reward-art__tray" />
    </div>
  );
}

/** Per-game dedicated prize card shown after unlocking Lucky Box, Spin Wheel, or Scratch Card. */
export function RewardCard({ gift, game, onDraw, onReplay, onDirections, compact = false }) {
  const { store } = useApp();
  const cfg = store.openingRewards ?? {};
  const [copied, setCopied] = useState(false);
  const modeGame = normalizeGame(game ?? gift?.game);
  const meta = GAMES.find((g) => g.id === modeGame) ?? GAMES[0];
  const r = gift.reward;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(gift.code);
    } catch {
      // ignore
    }
    setCopied(true);
    buzz(8);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className={`reward reward--${modeGame} ${compact ? 'reward--compact' : ''}`} data-game={modeGame}>
      <div className="reward__stage">
        <span className="reward__badge">{meta.revealBadge}</span>
        <RevealVisual game={modeGame} reward={r} />
      </div>

      <div className="reward__head">
        <PrizeGlyph icon={r.icon} />
        <div>
          <p className="reward__kicker">
            {gift.repeat ? `${meta.label} · Aapka gift` : `${meta.label} · Badhaai ho!`}
          </p>
          <h3 className="reward__title">{r.title}</h3>
        </div>
      </div>

      <p className="reward__detail">{r.detail}</p>

      <button type="button" className="reward__code" onClick={copy} aria-label={`Gift code ${gift.code}. Copy karein`}>
        <span className="reward__code-label">{meta.label} Code</span>
        <span className="reward__code-value">{gift.code}</span>
        <span className="reward__code-copy">{copied ? 'Copied ✓' : <><Icon name="copy" size={16} /> Copy</>}</span>
      </button>

      <p className="reward__valid">{cfg.validity}</p>

      <div className="reward__actions">
        <a
          className="go-btn go-btn--wa"
          href={giftWhatsAppLink(store, gift)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('reward_whatsapp', { rewardId: r.id, game: modeGame })}
        >
          <Icon name="whatsapp" size={20} /> WhatsApp par gift save karein
        </a>
        {r.id === 'lucky-draw' && onDraw ? (
          <button type="button" className="go-btn go-btn--ghost" onClick={onDraw}>
            <Icon name="gift" size={18} /> Bill se draw entry karein
          </button>
        ) : null}
        {onDirections ? (
          <button type="button" className="go-btn go-btn--ghost" onClick={onDirections}>
            <Icon name="pin" size={18} /> Showroom ka raasta
          </button>
        ) : null}
        {onReplay && gift.source === 'preview' ? (
          <button type="button" className="go-link reward__replay" onClick={onReplay}>
            Dobara {meta.label} kheliye (Preview reset)
          </button>
        ) : null}
      </div>

      {gift.source === 'preview' ? <p className="reward__fine">Preview code. Launch par store ka system code bhejega.</p> : null}
      <p className="reward__fine">{cfg.terms}</p>
    </div>
  );
}

function BoxGame({ onGift, reduced }) {
  const { store } = useApp();
  const boxRef = useRef(null);
  const [taps, setTaps] = useState(0);
  const giftP = useRef(null);
  const activeRef = useRef(true);
  const need = 3;
  const left = need - taps;

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  return (
    <div className="gs-game gs-game--box">
      <div className="gs-stage gs-stage--box">
        <Suspense fallback={<div className="lb3d lb3d--loading"><img src="/assets/opening/gift-box-400.webp" alt="" /></div>}>
          <LuckyBox3D
            ref={boxRef}
            taps={need}
            reduced={reduced}
            onProgress={(n) => {
              if (!activeRef.current) return;
              setTaps(n);
              if (n === 1) {
                track('game_start', { game: 'box' });
                giftP.current = requestGift(store, 'box');
              }
            }}
            onOpen={async () => {
              const g = await (giftP.current ?? requestGift(store, 'box'));
              if (activeRef.current) onGift(g);
            }}
          />
        </Suspense>
        <div className="gs-taps" aria-hidden="true">
          {Array.from({ length: need }).map((_, i) => <i key={i} className={i < taps ? 'is-on' : ''} />)}
        </div>
      </div>
      <p className="gs-hint" aria-live="polite">
        {taps === 0 ? <>Box ko <strong>3 baar tap</strong> kijiye. Ghuma bhi sakte hain.</> : left > 0 ? <>Aur <strong>{left}</strong> baar… kuch chamak raha hai!</> : <>Khul raha hai…</>}
      </p>
      <button
        type="button"
        className="go-btn go-btn--primary gs-action-btn"
        disabled={left <= 0}
        onClick={() => boxRef.current?.tap()}
      >
        <Icon name="gift" size={18} /> {left > 0 ? `Tap Box (${left} baaki)` : 'Khul raha hai…'}
      </button>
    </div>
  );
}

function WheelGame({ onGift, reduced }) {
  const { store } = useApp();
  const wheelRef = useRef(null);
  const timerRef = useRef(0);
  const activeRef = useRef(true);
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

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      clearTimeout(timerRef.current);
    };
  }, []);

  const spin = useCallback(async () => {
    if (busy || done) return;
    setBusy(true);
    sfx.unlock();
    track('game_start', { game: 'wheel' });
    const g = await requestGift(store, 'wheel');
    if (!activeRef.current) return;
    giftRef.current = g;
    const matches = segments.map((s, i) => (s.id === g.reward.id ? i : -1)).filter((i) => i >= 0);
    const idx = matches.length ? matches[Math.floor(Math.random() * matches.length)] : 0;
    wheelRef.current?.spinTo(idx);
  }, [busy, done, segments, store]);

  return (
    <div className="gs-game gs-game--wheel">
      <div className={`gs-stage gs-stage--wheel ${busy && !done ? 'is-spinning' : ''}`}>
        <SpinWheel
          ref={wheelRef}
          segments={segments}
          reduced={reduced}
          disabled={busy}
          onRequest={spin}
          onLand={() => {
            if (!activeRef.current) return;
            setDone(true);
            timerRef.current = setTimeout(() => {
              if (activeRef.current) onGift(giftRef.current);
            }, reduced ? 120 : 650);
          }}
        />
        <button type="button" className="wheel__hub" onClick={spin} disabled={busy} aria-label="Wheel ghumaiye">
          {busy ? '' : 'SPIN'}
        </button>
      </div>
      <p className="gs-hint" aria-live="polite">
        {done ? 'Ruk gaya!' : busy ? 'Ghoom raha hai… suniye cut-cut' : <>Beech ka <strong>SPIN</strong> dabaiye ya wheel ko jhatka dijiye</>}
      </p>
      <button
        type="button"
        className="go-btn go-btn--primary gs-action-btn"
        disabled={busy || done}
        onClick={spin}
      >
        {done ? 'Winning prize khul raha hai…' : busy ? 'Ghoom raha hai…' : 'Spin Now'}
      </button>
    </div>
  );
}

function ScratchGame({ onGift }) {
  const { store } = useApp();
  const [gift, setGift] = useState(null);
  const timerRef = useRef(0);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    requestGift(store, 'scratch').then((g) => {
      if (activeRef.current) setGift(g);
    });
    return () => {
      activeRef.current = false;
      clearTimeout(timerRef.current);
    };
  }, [store]);

  return (
    <div className="gs-game gs-game--scratch">
      <div className="gs-stage gs-stage--scratch">
        <ScratchCard
          disabled={!gift}
          onStart={() => track('game_start', { game: 'scratch' })}
          onReveal={() => {
            timerRef.current = setTimeout(() => {
              if (activeRef.current && gift) onGift(gift);
            }, 680);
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
  const { refresh } = useGiftState();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      const wantsDraw = overlay.sku === 'draw';
      const nextGame = GAMES.some((g) => g.id === overlay.sku) ? overlay.sku : normalizeGame(drawTemplate);
      const saved = wantsDraw ? null : readSavedGift(store, nextGame);
      setGame(nextGame);
      setGift(saved ? { ...saved, repeat: true } : null);
      setView(wantsDraw ? 'draw' : saved ? 'reward' : 'play');
      track('gift_open', { from: overlay.sku ?? 'page', game: nextGame, unlocked: Boolean(saved) });
    } else if (!open && wasOpen.current) {
      // Reset transient presentation cleanly so no state bleeds between sessions
      setView('play');
      setGift(null);
    }
    wasOpen.current = open;
  }, [open, overlay.sku, drawTemplate, store]);

  const switchMode = useCallback((nextId) => {
    const cleanId = normalizeGame(nextId);
    sfx.unlock();
    sfx.blip();
    setDrawTemplate?.(cleanId);
    const saved = readSavedGift(store, cleanId);
    setGame(cleanId);
    setGift(saved ? { ...saved, repeat: true } : null);
    setView(saved ? 'reward' : 'play');
  }, [store, setDrawTemplate]);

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
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  const onGift = useCallback((g) => {
    if (!g) return;
    setGift(g);
    setView('reward');
    refresh();
    sfx.fanfare();
    buzz([20, 40, 20, 40, 60]);
    requestAnimationFrame(() => celebrate(panelRef.current?.querySelector('.reward') ?? null));
  }, [refresh]);

  const handleReplay = useCallback(() => {
    clearSavedGift(store, game);
    refresh();
    setGift(null);
    setView('play');
  }, [store, game, refresh]);

  const meta = GAMES.find((g) => g.id === game) ?? GAMES[0];
  const title = view === 'draw'
    ? 'Grand Lucky Draw entry'
    : view === 'reward'
      ? (gift?.repeat ? `${meta.label} gift` : meta.revealTitle)
      : 'Apna opening gift kholiye';

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={`gs gs--${game}`}
          data-game={game}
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

            {view !== 'draw' ? (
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
            ) : null}

            <AnimatePresence mode="wait">
              {view === 'play' ? (
                <motion.div
                  className={`gs__body gs__body--${game}`}
                  key={`play-${game}`}
                  initial={reduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.22, ease: EASE }}
                >
                  {game === 'wheel' ? (
                    <WheelGame onGift={onGift} reduced={reduced} />
                  ) : game === 'scratch' ? (
                    <ScratchGame onGift={onGift} />
                  ) : (
                    <BoxGame onGift={onGift} reduced={reduced} />
                  )}
                </motion.div>
              ) : view === 'reward' && gift ? (
                <motion.div
                  className={`gs__body gs__body--reward gs__body--${game}`}
                  key={`reward-${game}-${gift.code}`}
                  initial={reduced ? false : { y: 24, opacity: 0, scale: 0.97 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={reduced ? undefined : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.42, ease: EASE }}
                >
                  <RewardCard
                    gift={gift}
                    game={game}
                    onDraw={() => setView('draw')}
                    onReplay={handleReplay}
                    onDirections={() => {
                      track('directions_click', { from: 'reward', game });
                      close();
                      navigateToSection('visit');
                    }}
                  />
                </motion.div>
              ) : (
                <motion.div
                  className="gs__body gs__body--draw"
                  key="draw-form"
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.24, ease: EASE }}
                >
                  <LuckyDrawFormBody
                    active={open && view === 'draw'}
                    unlockedLabel={store.luckyBoxModule?.title}
                    onDoneClose={close}
                    onReplay={gift ? () => setView('reward') : undefined}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {view === 'play' ? (
              <p className="gs__foot">Har tareeke ka apna alag gift experience · Code showroom par lagta hai</p>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
