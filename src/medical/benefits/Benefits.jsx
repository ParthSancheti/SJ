import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MIcon from '../icons.jsx';
import { useMed } from '../MedContext.jsx';
import { Dialog } from '../chrome.jsx';
import { medWa } from '../lib.js';
import { readSavedGift, requestGift, rewardPool } from '../../lib/rewards.js';
import { track } from '../../lib/api.js';
import { sfx } from '../../lib/sfx.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import CareBox from './CareBox.jsx';
import MedWheel from './MedWheel.jsx';
import MedScratch from './MedScratch.jsx';

export const GAMES = [
  { id: 'box', label: 'Care Box', line: 'Tap the tin 3 times', icon: 'aid' },
  { id: 'wheel', label: 'Benefit Wheel', line: 'One gentle spin', icon: 'repeat' },
  { id: 'scratch', label: 'Scratch Card', line: 'Scratch the silver foil', icon: 'gift' },
];

/** Plays a sound only when the visitor has turned benefit sounds on (off by default). */
function useSound() {
  const { sound } = useMed();
  return useMemo(() => {
    const go = (fn) => (...a) => {
      if (!sound || sfx.isMuted()) return;
      fn(...a);
    };
    return {
      unlock: () => sound && sfx.unlock(),
      tick: go(() => sfx.tick(0.15)),
      pop: go(() => sfx.blip()),
      done: go(() => sfx.shimmer(0.8)),
      scratch: go(() => sfx.scratch(0.3)),
    };
  }, [sound]);
}

/* ------------------------------------------------------------ reveal cards (one per game) */

function CopyCode({ code }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="m-code" onClick={async () => {
      try { await navigator.clipboard.writeText(code); } catch { /* ignore */ }
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }} aria-label={`Benefit code ${code}, copy`}>
      <span className="m-code__v">{code}</span>
      <span className="m-code__c"><MIcon name="copy" size={16} /> {copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function RevealActions({ gift }) {
  const { store, close, goToSection } = useMed();
  return (
    <div className="m-reveal__actions">
      <a className="m-btn m-btn--wa m-btn--block" href={medWa(store, 'reward', { rewardTitle: gift.reward.title, code: gift.code })} target="_blank" rel="noopener noreferrer" onClick={() => track('med_reward_wa', { id: gift.reward.id })}>
        <MIcon name="whatsapp" size={20} /> Save on WhatsApp
      </a>
      <button type="button" className="m-btn m-btn--outline m-btn--block" onClick={() => { close(); goToSection('visit'); }}>
        <MIcon name="map" size={18} /> Store timings &amp; directions
      </button>
    </div>
  );
}

function Reveal({ gift }) {
  const { store } = useMed();
  const r = gift.reward;
  const cfg = store.openingRewards;
  const kind = gift.game === 'wheel' ? 'ticket' : gift.game === 'scratch' ? 'coupon' : 'slip';
  return (
    <div className={`m-reveal m-reveal--${kind}`}>
      {kind === 'ticket' ? (
        <div className="m-ticket">
          <div className="m-ticket__main">
            <p className="m-ticket__k">Benefit ticket · {store.tenantMeta.shortName}</p>
            <h3 className="m-ticket__t">{r.title}</h3>
            <p className="m-ticket__d">{r.detail}</p>
          </div>
          <div className="m-ticket__stub">
            <span className="m-ticket__big">{r.big}</span>
            <span className="m-ticket__small">{r.small}</span>
          </div>
        </div>
      ) : kind === 'coupon' ? (
        <div className="m-coupon">
          <span className="m-coupon__icon"><MIcon name={r.icon} size={28} /></span>
          <div>
            <p className="m-coupon__k">Privilege coupon</p>
            <h3 className="m-coupon__t">{r.title}</h3>
            <p className="m-coupon__d">{r.detail}</p>
          </div>
        </div>
      ) : (
        <div className="m-slipcard">
          <p className="m-slipcard__k"><MIcon name="aid" size={16} /> From your care box</p>
          <h3 className="m-slipcard__t">{r.title}</h3>
          <dl className="m-ledger">
            <div><dt>Benefit</dt><dd>{r.big} {r.small}</dd></div>
            <div><dt>Details</dt><dd>{r.detail}</dd></div>
            <div><dt>Valid</dt><dd>{cfg.validity.replace(/\.$/, '')}</dd></div>
          </dl>
        </div>
      )}
      <CopyCode code={gift.code} />
      <RevealActions gift={gift} />
      <p className="m-fine">{cfg.terms}{gift.source === 'preview' ? ' Preview code: the store system issues the final code at launch.' : ''}</p>
    </div>
  );
}

/* ------------------------------------------------------------ the three games */

function BoxGame({ onGift, reduced, snd }) {
  const { store } = useMed();
  const p = useRef(null);
  return (
    <div className="m-game">
      <CareBox
        reduced={reduced}
        onTap={(n) => {
          snd.unlock();
          snd.pop();
          if (n === 1) {
            track('med_game_start', { game: 'box' });
            p.current = requestGift(store, 'box');
          }
        }}
        onOpen={async () => {
          snd.done();
          onGift(await (p.current ?? requestGift(store, 'box')));
        }}
      />
      <p className="m-game__hint">Tap the tin three times.</p>
    </div>
  );
}

function WheelGame({ onGift, reduced, snd }) {
  const { store } = useMed();
  const w = useRef(null);
  const g = useRef(null);
  const [busy, setBusy] = useState(false);
  const pool = rewardPool(store);
  const segments = useMemo(
    () => (store.openingRewards.wheel ?? pool.map((x) => x.id)).map((id) => pool.find((x) => x.id === id)).filter(Boolean),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store],
  );
  const spin = async () => {
    if (busy) return;
    setBusy(true);
    snd.unlock();
    track('med_game_start', { game: 'wheel' });
    g.current = await requestGift(store, 'wheel');
    const idxs = segments.map((s, i) => (s.id === g.current.reward.id ? i : -1)).filter((i) => i >= 0);
    w.current?.spinTo(idxs[Math.floor(Math.random() * idxs.length)] ?? 0);
  };
  return (
    <div className="m-game">
      <MedWheel ref={w} segments={segments} reduced={reduced} onTick={snd.tick} onLand={() => { snd.done(); setTimeout(() => onGift(g.current), reduced ? 50 : 500); }} />
      <button type="button" className="m-btn m-btn--brand m-btn--lg" onClick={spin} disabled={busy}>{busy ? 'Spinning…' : 'Spin once'}</button>
    </div>
  );
}

function ScratchGame({ onGift, snd }) {
  const { store } = useMed();
  const [gift, setGift] = useState(null);
  useEffect(() => {
    let alive = true;
    requestGift(store, 'scratch').then((x) => alive && setGift(x));
    return () => { alive = false; };
  }, [store]);
  return (
    <div className="m-game">
      <MedScratch disabled={!gift} onStart={() => { snd.unlock(); track('med_game_start', { game: 'scratch' }); }} onScratch={snd.scratch} onReveal={() => { snd.done(); setTimeout(() => gift && onGift(gift), 600); }}>
        {gift ? (
          <div className="m-scratch-prize">
            <MIcon name={gift.reward.icon} size={30} />
            <strong>{gift.reward.big}</strong>
            <span>{gift.reward.small}</span>
          </div>
        ) : null}
      </MedScratch>
      <p className="m-game__hint">Scratch about half the foil.</p>
    </div>
  );
}

/* ------------------------------------------------------------ studio dialog */

export function BenefitStudio() {
  const { store, overlay, close, sound, setSound } = useMed();
  const reduced = useReducedMotion();
  const isOpen = overlay.name === 'benefit';
  const [game, setGame] = useState('box');
  const [gift, setGift] = useState(null);
  const [skipping, setSkipping] = useState(false);
  const snd = useSound();
  const was = useRef(false);

  useEffect(() => {
    if (isOpen && !was.current) {
      const saved = readSavedGift(store);
      setGame(GAMES.some((x) => x.id === overlay.data?.game) ? overlay.data.game : store.openingRewards.defaultGame);
      setGift(saved ? { ...saved, repeat: true } : null);
      track('med_benefit_open', { unlocked: Boolean(saved) });
    }
    was.current = isOpen;
  }, [isOpen, overlay.data, store]);

  const onGift = useCallback((g) => {
    if (g) setGift(g);
  }, []);

  const skip = async () => {
    setSkipping(true);
    const g = await requestGift(store, game);
    setSkipping(false);
    track('med_game_skip', { game });
    setGift(g);
  };

  return (
    <Dialog open={isOpen} onClose={close} title={gift ? (gift.repeat ? 'Your benefit' : 'Your benefit is ready') : store.openingRewards.title} variant="center">
      {gift ? (
        <Reveal gift={gift} />
      ) : (
        <div className="m-studio">
          <p className="m-studio__sub"><MIcon name="check" size={16} /> {store.openingRewards.sub}</p>
          <div className="m-tabs" role="tablist" aria-label="Choose how to open your benefit">
            {GAMES.map((x) => (
              <button key={x.id} type="button" role="tab" aria-selected={game === x.id} className={`m-tab ${game === x.id ? 'is-on' : ''}`} onClick={() => setGame(x.id)}>
                <MIcon name={x.icon} size={18} /> {x.label}
              </button>
            ))}
          </div>
          <div className="m-studio__stage" key={game}>
            {game === 'wheel' ? <WheelGame onGift={onGift} reduced={reduced} snd={snd} /> : game === 'scratch' ? <ScratchGame onGift={onGift} snd={snd} /> : <BoxGame onGift={onGift} reduced={reduced} snd={snd} />}
          </div>
          <div className="m-studio__foot">
            <button type="button" className="m-link" onClick={skip} disabled={skipping}>Skip, just show my benefit</button>
            <button type="button" className="m-link" onClick={() => setSound(!sound)} aria-pressed={sound}>
              <MIcon name={sound ? 'sound' : 'mute'} size={16} /> Sound {sound ? 'on' : 'off'}
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

/* ------------------------------------------------------------ page section */

export function BenefitsSection() {
  const { store, open } = useMed();
  const cfg = store.openingRewards;
  const saved = readSavedGift(store);
  const pool = rewardPool(store);
  return (
    <section className="m-section" id="benefits" tabIndex={-1} aria-labelledby="m-ben-title">
      <div className="m-wrap">
        <div className="m-benefits">
          <header className="m-benefits__head">
            <p className="m-kicker">Opening week</p>
            <h2 id="m-ben-title" className="m-h2">{cfg.title}</h2>
            <p className="m-lead">{cfg.sub} Pick any one way to open it; everyone gets a benefit.</p>
            <ul className="m-benefits__list" role="list">
              {pool.map((p) => <li key={p.id}><MIcon name={p.icon} size={18} /> {p.title}</li>)}
            </ul>
          </header>
          <ul className="m-games" role="list">
            {GAMES.filter((x) => cfg.games.includes(x.id)).map((x) => (
              <li key={x.id}>
                <button type="button" className={`m-gamecard m-gamecard--${x.id}`} onClick={() => open('benefit', { game: x.id })}>
                  <span className="m-gamecard__art" aria-hidden="true"><span /></span>
                  <span className="m-gamecard__txt"><strong>{x.label}</strong><small>{x.line}</small></span>
                  <MIcon name="arrow" />
                </button>
              </li>
            ))}
          </ul>
          {saved ? (
            <p className="m-benefits__mine"><MIcon name="check" size={18} /> Your benefit: <strong>{saved.reward.title}</strong> · code <code>{saved.code}</code></p>
          ) : null}
          <p className="m-fine">{cfg.terms}</p>
        </div>
      </div>
    </section>
  );
}
