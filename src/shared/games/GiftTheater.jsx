import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sfx, buzz } from '../../lib/sfx.js';
import Box from './Box.jsx';
import Wheel from './Wheel.jsx';
import Slot from './Slot.jsx';
import Scratch from './Scratch.jsx';
import { burst } from './burst.js';
import { GAME_IDS, GAME_TEXT, art, calm, lookOf, lookVars } from './meta.js';

const GAME = { box: Box, wheel: Wheel, slot: Slot, scratch: Scratch };
const COPY = {
  title: 'Gift kholo', won: 'Yeh aapka hai', busy: 'Ruko, aa raha hai', skip: 'Seedha gift dikhao', code: 'Gift code', copy: 'Copy', copied: 'Copy ho gaya',
  again: 'Phir se khelo', fresh: 'Demo: naya gift', foot: 'Ek phone, ek gift. Game koi bhi chuno.', close: 'Band karo', soundOn: 'Sound chalu karo', soundOff: 'Sound band karo',
};

function useMuted() {
  const [m, set] = useState(sfx.isMuted());
  useEffect(() => sfx.subscribe(set), []);
  return m;
}

const Svg = ({ d }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

function Ticket({ code, copy }) {
  const [ok, setOk] = useState(false);
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button type="button" className="gt-ticket" aria-label={`${copy.code} ${code}. ${copy.copy}`} onClick={async () => { try { await navigator.clipboard.writeText(code); } catch { /* clipboard blocked */ } setOk(true); buzz(8); clearTimeout(t.current); t.current = setTimeout(() => setOk(false), 1600); }}>
      <span><small>{copy.code}</small><strong>{code}</strong></span><em aria-live="polite">{ok ? copy.copied : copy.copy}</em>
    </button>
  );
}

/**
 * Full-screen room for the four gift games, shared by every shop. The shop passes its look (colours and
 * renders), prizes, scratch foil and action buttons; rules and codes stay in lib/rewards.js.
 */
export default function GiftTheater({
  open, onClose, look: lookId, games = GAME_IDS, game, onGame, labels = {}, copy: own, prizes, order, getGift, saved = null, startWon = false,
  onReveal, renderActions, detail, fine, onFresh, scratch, quiet = false, onQuiet = null, panel = null, panelTitle, className = '',
}) {
  const look = useMemo(() => lookOf(lookId), [lookId]);
  const copy = useMemo(() => ({ ...COPY, ...own }), [own]);
  const text = (g) => ({ ...GAME_TEXT[g], ...labels[g] });
  const muted = useMuted();
  const off = muted || quiet;
  const [gift, setGift] = useState(null);
  const [round, setRound] = useState(0);
  const [skipping, setSkipping] = useState(false);
  const root = useRef(null);
  const paper = useRef(null);
  const back = useRef(null);
  const reduced = calm();
  const savedRef = useRef(saved);
  savedRef.current = saved;

  useEffect(() => {
    if (!open) return undefined;
    setGift(startWon ? savedRef.current : null); setRound((n) => n + 1);
    back.current = document.activeElement;
    const o = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
    return () => { document.documentElement.style.overflow = o; back.current?.focus?.({ preventScroll: true }); };
  }, [open, startWon]);

  const key = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    if (e.key !== 'Tab') return;
    const f = [...root.current.querySelectorAll('button:not([disabled]), a[href], input, select')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const a = document.activeElement;
    if (e.shiftKey && (a === f[0] || a === root.current)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };

  const snd = useMemo(() => {
    const go = (fn) => (...a) => { if (!quiet) fn(...a); };
    return { unlock: go(() => sfx.unlock()), tick: go(sfx.tick), thump: go(sfx.thump), pop: go(sfx.pop), whoosh: go(sfx.whoosh), shimmer: go(sfx.shimmer), scratch: go(sfx.scratch), fanfare: go(sfx.fanfare), buzz };
  }, [quiet]);

  const win = useCallback((g) => {
    setGift(g); onReveal?.(g);
    snd.fanfare(); buzz([20, 40, 20, 40, 60]);
  }, [onReveal, snd]);
  useEffect(() => (gift && !gift.shown && !reduced && !startWon ? burst(paper.current, look.flakes) : undefined), [gift, look, reduced, startWon]);
  const ask = useCallback(() => getGift(game), [game, getGift]);
  const again = () => { setGift(null); setRound((n) => n + 1); };
  const skip = async () => { setSkipping(true); const g = await getGift(game); setSkipping(false); win(g); };

  if (!open) return null;
  const Game = GAME[game] ?? Box;
  const t = text(game);
  const r = gift?.reward;
  const state = panel ? 'panel' : gift ? 'won' : 'play';
  return createPortal(
    <div className={`gt gt--${game} is-${state} ${className}`} data-look={look.id} style={lookVars(look)} role="dialog" aria-modal="true" aria-label={panel ? panelTitle : gift ? copy.won : copy.title} tabIndex={-1} ref={root} onKeyDown={key}>
      <div className="gt__room" aria-hidden="true" />
      <canvas className="gt__paper" ref={paper} aria-hidden="true" />
      <header className="gt__top">
        <p className="gt__title">{panel ? panelTitle : gift ? copy.won : copy.title}</p>
        <button type="button" className="gt__icon" onClick={() => { if (off) { onQuiet?.(false); sfx.setMuted(false); sfx.unlock(); sfx.blip(); } else if (onQuiet) onQuiet(true); else sfx.setMuted(true); }} aria-pressed={!off} aria-label={off ? copy.soundOn : copy.soundOff}><Svg d={off ? 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM16 9.500l5 5M21 9.500l-5 5' : 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11'} /></button>
        <button type="button" className="gt__icon" onClick={onClose} aria-label={copy.close}><Svg d="M6 6l12 12M18 6 6 18" /></button>
      </header>

      {state === 'play' && games.length > 1 ? (
        <div className="gt__pick" role="group" aria-label="Game chuno">
          {games.map((g) => <button key={g} type="button" className={g === game ? 'is-on' : ''} aria-pressed={g === game} onClick={() => { snd.unlock(); if (g !== game) { onGame(g); setRound((x) => x + 1); } }}><img src={art(look.id, `t-${g}`)} alt="" width="56" height="56" /><span>{text(g).label}</span></button>)}
        </div>
      ) : null}

      {state === 'panel' ? <div className="gt__panel">{panel}</div> : null}
      {state === 'play' ? (
        <div className="gt__stage" key={`${game}-${round}`}>
          <p className="gt__line">{t.line}</p>
          <Game look={look} prizes={prizes} order={order} getGift={ask} onWin={win} snd={snd} reduced={reduced} cta={t.cta} label={t.label} busyText={copy.busy} scratch={scratch} />
          <p className="gt__foot">{copy.foot} <button type="button" onClick={skip} disabled={skipping}>{copy.skip}</button></p>
        </div>
      ) : null}
      {state === 'won' ? (
        <div className="gt__won">
          <div className="gt__art"><img src={r.art} alt="" /></div>
          <div className="gt__card">
            <p className="gt__big" style={{ '--k': r.big.length > 6 ? 0.76 : 1 }}><strong>{r.big}</strong> <span>{r.small}</span></p>
            <h2 className="gt__name">{r.title}</h2>
            <p className="gt__detail">{r.detail}</p>
            <Ticket code={gift.code} copy={copy} />
            {detail ? <p className="gt__valid">{detail}</p> : null}
            <div className="gt__acts">{renderActions?.(gift)}</div>
            <div className="gt__more"><button type="button" onClick={again}>{copy.again}</button>{onFresh ? <button type="button" onClick={() => { onFresh(); again(); }}>{copy.fresh}</button> : null}</div>
            {fine ? <p className="gt__fine">{fine}</p> : null}
          </div>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
