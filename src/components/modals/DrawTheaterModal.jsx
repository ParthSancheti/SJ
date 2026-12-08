import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { haptic } from '../../lib/haptics.js';
import { isSoundMuted, setSoundMuted } from '../../lib/soundFx.js';
import {
  DRAW_TEMPLATE_LABELS,
  GiftBoxStage10x,
  ScratchCardStage10x,
  SpinWheelStage10x,
} from '../../sections/DrawExperience.jsx';
import { LuckyDrawFormBody } from './LuckyBoxModal.jsx';

function formatInr(n) {
  return new Intl.NumberFormat('en-IN').format(Number(n) || 0);
}

/**
 * Full-screen (mobile) / centered theater popup (desktop) gamification overlay:
 * - Animated bottom-up radial champagne-gold & crimson backdrop gradients
 * - Switchable 3D Gift Box, 10x Spin Wheel ("Spin Now" + tick audio), & Tilt Scratch Card
 * - Seamless transition from prize reveal -> "1 step away" bill registration -> locked receipt
 */
export default function DrawTheaterModal() {
  const { store, overlay, close, drawTemplate, setDrawTemplate, drawReceipt } = useApp();
  const reduced = useReducedMotion();
  const dt = store.drawTemplates ?? { options: ['box', 'wheel', 'scratch'], giftMin: 90000, giftMax: 100000 };

  const open = overlay.name === 'drawTheater';
  const initialTemplate = overlay.sku || drawTemplate || 'box';

  const [activeTab, setActiveTab] = useState(initialTemplate);
  const [step, setStep] = useState('play'); // 'play' | 'claim'
  const [revealedMap, setRevealedMap] = useState({});
  const [mutedUI, setMutedUI] = useState(() => isSoundMuted());
  const closeBtnRef = useRef(null);
  const wasOpenRef = useRef(false);

  const giftLabel = useMemo(
    () => `₹${formatInr(dt.giftMin ?? 90000)}–₹${formatInr(dt.giftMax ?? 100000)} Grand Gift`,
    [dt.giftMin, dt.giftMax],
  );

  // Sync initial tab and start on 'play' whenever opened so users can replay any game template.
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setActiveTab(overlay.sku || drawTemplate || 'box');
      setStep('play');
    }
    wasOpenRef.current = open;
  }, [open, overlay.sku, drawTemplate]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => closeBtnRef.current?.focus());

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  const markRevealed = (tab) => {
    setRevealedMap((prev) => ({ ...prev, [tab]: true }));
  };

  const selectTab = (tab) => {
    haptic('light');
    setActiveTab(tab);
    setDrawTemplate?.(tab);
    setStep('play');
  };

  const toggleSound = () => {
    const next = !mutedUI;
    setSoundMuted(next);
    setMutedUI(next);
    haptic('light');
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="draw-theater-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="draw-theater-heading"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.24 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          {/* Animated bottom-up golden aurora & conic sunburst rays */}
          <motion.div
            className="draw-theater-gradients"
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="draw-theater-rays" />
          </motion.div>

          <motion.div
            className="draw-theater-panel"
            initial={reduced ? false : { opacity: 0, y: 36, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: reduced ? 0 : 0.36, delay: reduced ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="draw-theater__top">
              <div className="draw-theater__brand">
                <span className="draw-theater__eyebrow">Krishna Diamond · Shubham Sinnar</span>
                <h2 id="draw-theater-heading" className="draw-theater__title">
                  {step === 'claim' ? 'Register Your Privilege' : DRAW_TEMPLATE_LABELS[activeTab] || 'Opening Lucky Draw'}
                </h2>
              </div>
              <div className="draw-theater__controls">
                <button
                  type="button"
                  className="draw-theater__ctrl"
                  onClick={toggleSound}
                  aria-pressed={mutedUI}
                  aria-label={mutedUI ? 'Unmute game sound' : 'Mute game sound'}
                >
                  {mutedUI ? 'Sound Off' : 'Sound On'}
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  className="draw-theater__close"
                  onClick={() => {
                    haptic('light');
                    close();
                  }}
                  aria-label="Close Lucky Draw popup"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>
            </div>

            {step === 'play' ? (
              <>
                <div className="draw-theater__tabs" role="tablist" aria-label="Choose interactive draw experience">
                  {(dt.options ?? ['box', 'wheel', 'scratch']).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab}
                      className={`draw-theater__tab ${activeTab === tab ? 'is-active' : ''}`}
                      onClick={() => selectTab(tab)}
                    >
                      {DRAW_TEMPLATE_LABELS[tab] || tab}
                    </button>
                  ))}
                </div>

                <div className="draw-theater__stage-wrap">
                  {activeTab === 'wheel' ? (
                    <SpinWheelStage10x
                      key="wheel"
                      reduced={reduced}
                      revealed={Boolean(revealedMap.wheel)}
                      onReveal={() => markRevealed('wheel')}
                      onClaim={() => setStep('claim')}
                      giftLabel={giftLabel}
                    />
                  ) : activeTab === 'scratch' ? (
                    <ScratchCardStage10x
                      key="scratch"
                      reduced={reduced}
                      revealed={Boolean(revealedMap.scratch)}
                      onReveal={() => markRevealed('scratch')}
                      onClaim={() => setStep('claim')}
                      giftLabel={giftLabel}
                    />
                  ) : (
                    <GiftBoxStage10x
                      key="box"
                      reduced={reduced}
                      revealed={Boolean(revealedMap.box)}
                      onReveal={() => markRevealed('box')}
                      onClaim={() => setStep('claim')}
                      giftLabel={giftLabel}
                    />
                  )}
                </div>
              </>
            ) : (
              <motion.div
                className="draw-theater__claim-wrap"
                initial={reduced ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                <LuckyDrawFormBody
                  active={open && step === 'claim'}
                  unlockedLabel={giftLabel}
                  onDoneClose={close}
                  onReplay={drawReceipt ? undefined : () => setStep('play')}
                />
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
