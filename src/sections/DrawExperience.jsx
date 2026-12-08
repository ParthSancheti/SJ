import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext.jsx';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { haptic } from '../lib/haptics.js';
import { playBoxUnlock, playScratchGrain, playWheelTick, playWinFanfare } from '../lib/soundFx.js';

const DEFAULT_CONFIG = {
  selected: 'box',
  options: ['box', 'wheel', 'scratch'],
  partner: 'Krishna Diamond',
  giftMin: 90000,
  giftMax: 100000,
  couponTarget: 500,
  durationMonths: [4, 5],
};

export const DRAW_TEMPLATE_LABELS = {
  box: '3D Gift Box',
  wheel: 'Spin & Win',
  scratch: 'Scratch & Win',
};

const WHEEL_SLICES = [
  { label: '₹1L Grand Gift', tier: 'gold' },
  { label: '20% Making Off', tier: 'ruby' },
  { label: 'Gold Coin Pool', tier: 'dark' },
  { label: 'IGI Cert Pass', tier: 'bronze' },
  { label: 'Bridal VIP', tier: 'ruby' },
  { label: '₹25k Coupon', tier: 'dark' },
  { label: 'Free Sizing', tier: 'bronze' },
  { label: '1 Coupon/Bill', tier: 'ruby' },
  { label: '500 Winners', tier: 'dark' },
  { label: '4–5 Months', tier: 'bronze' },
  { label: 'Showroom Check', tier: 'ruby' },
  { label: 'Solitaire Entry', tier: 'dark' },
];

const SLICE_COUNT = WHEEL_SLICES.length;
const SLICE_DEG = 360 / SLICE_COUNT;

function formatInr(n) {
  return new Intl.NumberFormat('en-IN').format(Number(n) || 0);
}

function burstGoldConfetti(reduced) {
  if (reduced || typeof window === 'undefined') return;
  try {
    confetti({
      particleCount: 54,
      spread: 74,
      origin: { y: 0.56 },
      colors: ['#FFE8A8', '#D6AF67', '#FFF6DC', '#B4384C'],
      disableForReducedMotion: true,
    });
  } catch {
    // non-fatal if canvas-confetti is unavailable
  }
}

/**
 * Tactile 3D crimson-velvet & satin-gold Gift Box visual used both in the
 * corner promo badge and full-scale inside the Draw Theater modal.
 */
export function GiftBox3D({ phase = 'idle', size = 'lg', compact = false }) {
  const isOpen = phase === 'burst' || phase === 'revealed';
  const isShaking = phase === 'anticipate';

  return (
    <div
      className={`gbox3d gbox3d--${size} ${isShaking ? 'is-shaking' : ''} ${isOpen ? 'is-open' : ''} ${compact ? 'is-compact' : ''}`}
      aria-hidden="true"
    >
      <div className="gbox3d__pedestal-glow" />
      <div className="gbox3d__beam" />

      {!compact && isOpen ? (
        <div className="gbox3d__popouts">
          <span className="gbox3d__orb gbox3d__orb--ring">
            <img src="/assets/cutouts/SJ-DIA-001-400.webp" alt="" />
          </span>
          <span className="gbox3d__orb gbox3d__orb--gem">
            <img src="/assets/cutouts/loose-diamond-400.webp" alt="" />
          </span>
          <span className="gbox3d__orb gbox3d__orb--mini1" />
          <span className="gbox3d__orb gbox3d__orb--mini2" />
          <span className="gbox3d__orb gbox3d__orb--coin1">₹</span>
          <span className="gbox3d__orb gbox3d__orb--coin2">✦</span>
          <span className="gbox3d__orb gbox3d__orb--spark1">✧</span>
          <span className="gbox3d__orb gbox3d__orb--spark2">✦</span>
          <span className="gbox3d__ribbon-curl gbox3d__ribbon-curl--l" />
          <span className="gbox3d__ribbon-curl gbox3d__ribbon-curl--r" />
        </div>
      ) : null}

      <div className="gbox3d__rig">
        <div className="gbox3d__lid">
          <div className="gbox3d__bow">
            <span className="gbox3d__loop gbox3d__loop--l" />
            <span className="gbox3d__loop gbox3d__loop--r" />
            <span className="gbox3d__knot" />
          </div>
          <div className="gbox3d__lid-lip" />
        </div>
        <div className="gbox3d__seam-glow" />
        <div className="gbox3d__base">
          <span className="gbox3d__rim-shine" />
          <span className="gbox3d__ribbon-v" />
          <span className="gbox3d__ribbon-h" />
        </div>
      </div>
    </div>
  );
}

/**
 * 10x Full-Stage 3D Gift Box unboxing with anticipation tremble, flying lid,
 * orbiting 3D jewellery/coin elements, fanfare, and 1-step Claim CTA.
 */
export function GiftBoxStage10x({ reduced, revealed, onReveal, onClaim, giftLabel }) {
  const [phase, setPhase] = useState(revealed || reduced ? 'revealed' : 'idle');
  const timerRef = useRef(0);

  useEffect(() => {
    if (revealed || reduced) setPhase('revealed');
  }, [revealed, reduced]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const triggerOpen = () => {
    if (phase !== 'idle') return;
    haptic('medium');
    playBoxUnlock();

    if (reduced) {
      setPhase('revealed');
      onReveal?.();
      return;
    }

    setPhase('anticipate');
    timerRef.current = window.setTimeout(() => {
      setPhase('burst');
      haptic('success');
      playWinFanfare();
      burstGoldConfetti(reduced);
      onReveal?.();
      timerRef.current = window.setTimeout(() => setPhase('revealed'), 900);
    }, 360);
  };

  const isRevealed = phase === 'burst' || phase === 'revealed';

  return (
    <motion.div
      className="theater-stage theater-stage--box"
      initial={reduced ? false : { opacity: 0, scale: 0.9, y: 26 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
    >
      <button
        type="button"
        className="theater-box-trigger"
        onClick={isRevealed ? undefined : triggerOpen}
        disabled={isRevealed || phase === 'anticipate'}
        aria-label={isRevealed ? 'Gift box opened' : 'Tap to open 3D gift box'}
      >
        <GiftBox3D phase={phase} size="lg" />
      </button>

      <div className="theater-stage__status" aria-live="polite">
        {isRevealed ? (
          <motion.div
            className="theater-win-card"
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="theater-win-card__kicker">Privilege Unlocked · 1 Step Away</p>
            <p className="theater-win-card__prize">{giftLabel}</p>
            <p className="theater-win-card__note">Register your ₹25,000+ Diamond invoice to lock your draw entry.</p>
          </motion.div>
        ) : (
          <p className="theater-stage__hint">Tap the 3D Gift Box to reveal your Grand Opening Privilege</p>
        )}
      </div>

      <div className="theater-stage__cta-row">
        {isRevealed ? (
          <button
            type="button"
            className="theater-primary-btn"
            onClick={() => {
              haptic('medium');
              onClaim?.();
            }}
          >
            Claim &amp; Register →
          </button>
        ) : (
          <button
            type="button"
            className="theater-primary-btn"
            disabled={phase === 'anticipate'}
            onClick={triggerOpen}
          >
            {phase === 'anticipate' ? 'Unlocking…' : 'Open Gift Box'}
          </button>
        )}
      </div>
    </motion.div>
  );
}

/**
 * 10x Wheel of Fortune inspired by classic gold-bezel crown wheels, rendered in
 * dark ruby-obsidian-gold with synchronized mechanical "cut-cut-cut" peg ticks.
 */
export function SpinWheelStage10x({ reduced, revealed, onReveal, onClaim, giftLabel }) {
  const [spinning, setSpinning] = useState(false);
  const [done, setDone] = useState(Boolean(reduced || revealed));
  const [angleDeg, setAngleDeg] = useState(0);
  const [pointerKick, setPointerKick] = useState(0);

  const angleRef = useRef(0);
  const rafRef = useRef(0);
  const pointerSpringRef = useRef(0);

  useEffect(() => {
    if (reduced || revealed) setDone(true);
  }, [reduced, revealed]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // Index 0 ("₹1L Grand Gift") starts centered at -90deg (12 o'clock).
  // Rotating wheel +90deg puts Index 0 squarely under 3 o'clock flapper pointer!
  const handleSpin = () => {
    if (spinning) return;
    haptic('medium');

    if (reduced) {
      setDone(true);
      onReveal?.();
      return;
    }

    setSpinning(true);
    const startAngle = angleRef.current;
    const baseTurns = 6 * 360;
    const currentAligned = Math.floor(startAngle / 360) * 360;
    const targetAngle = currentAligned + baseTurns + 90;
    const distance = targetAngle - startAngle;
    const durationMs = 4600;
    const t0 = performance.now();
    let prevPeg = Math.floor((startAngle + SLICE_DEG / 2) / SLICE_DEG);

    const step = (now) => {
      const elapsed = now - t0;
      const t = Math.min(1, elapsed / durationMs);
      // Quintic ease-out creates strong initial acceleration + tense near-miss crawl
      const eased = 1 - Math.pow(1 - t, 4.3);
      const nextAngle = startAngle + distance * eased;
      const speedNorm = Math.pow(1 - t, 3.3);

      angleRef.current = nextAngle;
      setAngleDeg(nextAngle);

      const curPeg = Math.floor((nextAngle + SLICE_DEG / 2) / SLICE_DEG);
      if (curPeg !== prevPeg) {
        prevPeg = curPeg;
        playWheelTick(speedNorm);
        haptic('light');
        pointerSpringRef.current = -26 - Math.min(10, speedNorm * 10);
      } else {
        pointerSpringRef.current *= 0.72;
        if (Math.abs(pointerSpringRef.current) < 0.4) pointerSpringRef.current = 0;
      }
      setPointerKick(pointerSpringRef.current);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setPointerKick(0);
        setSpinning(false);
        setDone(true);
        playWinFanfare();
        haptic('success');
        burstGoldConfetti(reduced);
        onReveal?.();
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const sliceFill = (tier) => {
    if (tier === 'gold') return 'url(#wheelGoldSlice)';
    if (tier === 'ruby') return 'url(#wheelRubySlice)';
    if (tier === 'bronze') return 'url(#wheelBronzeSlice)';
    return '#1A1108';
  };

  return (
    <motion.div
      className="theater-stage theater-stage--wheel"
      initial={reduced ? false : { opacity: 0, scale: 0.9, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.44, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={`fortune-wheel ${spinning ? 'is-spinning' : ''} ${done ? 'is-won' : ''}`}>
        {/* Top Royal Crown Crest */}
        <svg className="fortune-wheel__crown" viewBox="0 0 120 44" aria-hidden="true">
          <defs>
            <linearGradient id="crownGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF5D4" />
              <stop offset="50%" stopColor="#FFE08A" />
              <stop offset="100%" stopColor="#B88228" />
            </linearGradient>
          </defs>
          <path
            d="M18,40 L8,14 L34,26 L60,4 L86,26 L112,14 L102,40 Z"
            fill="url(#crownGold)"
            stroke="#593B12"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="12" r="4.5" fill="#FFF3CF" />
          <circle cx="60" cy="4" r="5" fill="#FFF6DB" />
          <circle cx="112" cy="12" r="4.5" fill="#FFF3CF" />
        </svg>

        {/* Main Wheel Drum + 3 o'clock Flapper Pointer */}
        <div className="fortune-wheel__drum">
          <div className="fortune-wheel__disk" style={{ transform: `rotate(${angleDeg}deg)` }}>
            <svg viewBox="0 0 320 320" className="fortune-wheel__svg" role="img" aria-label="Krishna Diamond Spin Wheel">
              <defs>
                <linearGradient id="rimGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF7D6" />
                  <stop offset="32%" stopColor="#F2C95D" />
                  <stop offset="68%" stopColor="#9A6717" />
                  <stop offset="100%" stopColor="#FFE9A3" />
                </linearGradient>
                <linearGradient id="wheelGoldSlice" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF7D4" />
                  <stop offset="52%" stopColor="#F2C95D" />
                  <stop offset="100%" stopColor="#BA821E" />
                </linearGradient>
                <linearGradient id="wheelRubySlice" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#85172C" />
                  <stop offset="100%" stopColor="#460914" />
                </linearGradient>
                <linearGradient id="wheelBronzeSlice" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#5C3B14" />
                  <stop offset="100%" stopColor="#2F1C07" />
                </linearGradient>
                <radialGradient id="hubGloss" cx="40%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#4A3418" />
                  <stop offset="65%" stopColor="#1B1107" />
                  <stop offset="100%" stopColor="#0D0804" />
                </radialGradient>
              </defs>

              {WHEEL_SLICES.map((slice, i) => {
                const start = i * SLICE_DEG - 90 - SLICE_DEG / 2;
                const end = start + SLICE_DEG;
                const mid = (start + end) / 2;
                const rad = (d) => (d * Math.PI) / 180;
                const x1 = 160 + 136 * Math.cos(rad(start));
                const y1 = 160 + 136 * Math.sin(rad(start));
                const x2 = 160 + 136 * Math.cos(rad(end));
                const y2 = 160 + 136 * Math.sin(rad(end));
                const tx = 160 + 91 * Math.cos(rad(mid));
                const ty = 160 + 91 * Math.sin(rad(mid));
                const normMid = ((mid % 360) + 360) % 360;
                const labelRot = normMid > 90 && normMid < 270 ? mid + 180 : mid;
                const isGold = slice.tier === 'gold';
                return (
                  <g key={slice.label}>
                    <path
                      d={`M160,160 L${x1.toFixed(2)},${y1.toFixed(2)} A136,136 0 0,1 ${x2.toFixed(2)},${y2.toFixed(2)} Z`}
                      fill={sliceFill(slice.tier)}
                      stroke="#E9C26D"
                      strokeWidth="1.4"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill={isGold ? '#171113' : '#FAF3E7'}
                      fontSize="9.2"
                      fontWeight="700"
                      fontFamily="Manrope, sans-serif"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${labelRot}, ${tx}, ${ty})`}
                    >
                      {slice.label}
                    </text>
                  </g>
                );
              })}

              {/* Double Metallic Beveled Outer Ring */}
              <circle cx="160" cy="160" r="144" fill="none" stroke="url(#rimGold)" strokeWidth="18" />
              <circle cx="160" cy="160" r="135" fill="none" stroke="#614013" strokeWidth="1.5" />
              <circle cx="160" cy="160" r="153" fill="none" stroke="#614013" strokeWidth="1.5" />

              {/* 12 Metallic Boundary Pegs */}
              {WHEEL_SLICES.map((_, i) => {
                const deg = i * SLICE_DEG - 90 - SLICE_DEG / 2;
                const px = 160 + 135 * Math.cos((deg * Math.PI) / 180);
                const py = 160 + 135 * Math.sin((deg * Math.PI) / 180);
                return (
                  <circle
                    key={`peg-${i}`}
                    cx={px}
                    cy={py}
                    r="3.2"
                    fill="#FFF4CE"
                    stroke="#754D14"
                    strokeWidth="1"
                  />
                );
              })}

              {/* 16 Chase Bulbs Around Outer Bezel */}
              {Array.from({ length: 16 }, (_, idx) => {
                const a = (idx * 360) / 16;
                const bx = 160 + 144 * Math.cos((a * Math.PI) / 180);
                const by = 160 + 144 * Math.sin((a * Math.PI) / 180);
                return (
                  <circle
                    key={`bulb-${idx}`}
                    cx={bx}
                    cy={by}
                    r="4"
                    className={`fortune-wheel__bulb ${idx % 2 === 0 ? 'is-even' : 'is-odd'}`}
                  />
                );
              })}

              {/* Center Obsidian + Gold Star Hub */}
              <circle cx="160" cy="160" r="32" fill="url(#rimGold)" />
              <circle cx="160" cy="160" r="27" fill="url(#hubGloss)" stroke="#FFE8A8" strokeWidth="1.6" />
              <polygon
                points="160,143 165,154 177,155 168,163 170,175 160,169 150,175 152,163 143,155 155,154"
                fill="url(#crownGold)"
              />
            </svg>
          </div>

          {/* 3 o'clock Spring-Loaded Flapper Pointer */}
          <div
            className="fortune-wheel__flapper"
            style={{ transform: `translateY(-50%) rotate(${pointerKick.toFixed(1)}deg)` }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 46 34" width="44" height="32">
              <path
                d="M2,17 L32,3 C39,3 43,9 43,17 C43,25 39,31 32,31 Z"
                fill="#FFE08B"
                stroke="#5F3C11"
                strokeWidth="2.5"
              />
              <path d="M9,17 L31,8 L31,26 Z" fill="#8E1B2E" />
            </svg>
          </div>
        </div>

        {/* Grounded 24K Gold Ambient Floor Reflection */}
        <div className="fortune-wheel__floor-glow" aria-hidden="true" />
      </div>

      <div className="theater-stage__status" aria-live="polite">
        {done ? (
          <motion.div
            className="theater-win-card"
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34 }}
          >
            <p className="theater-win-card__kicker">Jackpot Landed · 1 Step Away</p>
            <p className="theater-win-card__prize">{giftLabel}</p>
            <p className="theater-win-card__note">Register your ₹25,000+ Diamond invoice to lock your Grand Draw entry.</p>
          </motion.div>
        ) : (
          <p className="theater-stage__hint">Tap Spin Now and follow the mechanical wheel stops</p>
        )}
      </div>

      <div className="theater-stage__cta-row">
        <button
          type="button"
          className="theater-primary-btn"
          disabled={spinning}
          onClick={handleSpin}
        >
          {spinning ? 'Spinning…' : done ? 'Spin Again' : 'Spin Now'}
        </button>
        {done ? (
          <button
            type="button"
            className="theater-secondary-btn"
            onClick={() => {
              haptic('medium');
              onClaim?.();
            }}
          >
            Claim &amp; Register →
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}

/**
 * 10x 3D Perspective Tilt VIP Scratch Card in dark obsidian, crimson & brushed foil.
 */
export function ScratchCardStage10x({ reduced, revealed, onReveal, onClaim, giftLabel }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef(null);
  const rafRef = useRef(0);
  const [done, setDone] = useState(Boolean(reduced || revealed));
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (reduced || revealed) setDone(true);
  }, [reduced, revealed]);

  useEffect(() => {
    if (done || reduced) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const w = 340;
    const h = 152;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    ctx.clearRect(0, 0, w, h);
    ctx.save();

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#D9A238');
    grad.addColorStop(0.28, '#FFF2BE');
    grad.addColorStop(0.55, '#E8BA4A');
    grad.addColorStop(0.82, '#B67D1B');
    grad.addColorStop(1, '#F7D777');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Brushed metallic foil grain lines
    ctx.strokeStyle = 'rgba(255, 252, 232, 0.24)';
    ctx.lineWidth = 1.2;
    for (let x = -40; x < w + 40; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 28, h);
      ctx.stroke();
    }

    // Subtle engraved inner frame
    ctx.strokeStyle = 'rgba(43, 27, 8, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#241606';
    ctx.font = '800 16px Manrope, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCRATCH GOLD FOIL', w / 2, h / 2 - 4);
    ctx.font = '700 12px Manrope, sans-serif';
    ctx.fillText('✦ REVEAL GRAND PRIZE ✦', w / 2, h / 2 + 18);
    ctx.restore();

    return () => cancelAnimationFrame(rafRef.current);
  }, [done, reduced]);

  const computeCoverage = useCallback(() => {
    rafRef.current = 0;
    const canvas = canvasRef.current;
    if (!canvas || done) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const data = ctx.getImageData(0, 0, w, h).data;

    let inside = 0;
    let cleared = 0;
    for (let r = 1; r < 15; r += 1) {
      const py = Math.floor((r / 16) * h);
      for (let c = 1; c < 19; c += 1) {
        const px = Math.floor((c / 20) * w);
        inside += 1;
        const alpha = data[(py * w + px) * 4 + 3];
        if (alpha < 64) cleared += 1;
      }
    }

    if (inside > 0 && cleared / inside >= 0.38) {
      haptic('success');
      playWinFanfare();
      burstGoldConfetti(reduced);
      setDone(true);
      onReveal?.();
    }
  }, [done, onReveal, reduced]);

  const eraseAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || done) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 30;
    ctx.beginPath();
    if (lastPtRef.current) {
      ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    lastPtRef.current = { x, y };
    playScratchGrain();

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(computeCoverage);
    }
  };

  return (
    <motion.div
      className="theater-stage theater-stage--scratch"
      initial={reduced ? false : { opacity: 0, rotateX: 24, rotateY: -18, scale: 0.84, y: 36 }}
      animate={{ opacity: 1, rotateX: tilt.rx, rotateY: tilt.ry, scale: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.56, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1000 }}
      onPointerMove={(e) => {
        if (reduced || drawingRef.current) return;
        const r = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
        const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        setTilt({ rx: -ny * 8, ry: nx * 10 });
      }}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      <div className={`vip-scratch ${done ? 'is-revealed' : ''}`}>
        <div className="vip-scratch__head">
          <div className="vip-scratch__head-row">
            <span className="vip-scratch__kicker">Shubham Diamond Privilege</span>
            <span className="vip-scratch__badge">24K VIP PASS</span>
          </div>
          <h3 className="vip-scratch__title">
            SCRATCH <span>&amp;</span> WIN
          </h3>
        </div>

        <div className="vip-scratch__foil-zone">
          <div className="vip-scratch__prize-under">
            <span className="vip-scratch__star" aria-hidden="true">✦</span>
            <strong>{giftLabel}</strong>
            <span>Grand Opening Draw Privilege</span>
          </div>
          {!done && !reduced ? (
            <canvas
              ref={canvasRef}
              className="vip-scratch__canvas"
              aria-label="Scratch metallic foil zone to reveal gift"
              onPointerDown={(e) => {
                haptic('light');
                drawingRef.current = true;
                lastPtRef.current = null;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                eraseAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                eraseAt(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                drawingRef.current = false;
                lastPtRef.current = null;
                e.currentTarget.releasePointerCapture?.(e.pointerId);
              }}
              onPointerCancel={() => {
                drawingRef.current = false;
                lastPtRef.current = null;
              }}
            />
          ) : null}
        </div>

        <p className="vip-scratch__sub">Valid on single Diamond invoice ₹25,000+ · Sinnar Grand Opening</p>
      </div>

      <div className="theater-stage__status" aria-live="polite">
        {done ? (
          <p className="theater-stage__hint">
            Privilege unlocked — just 1 step away to lock your draw entry.
          </p>
        ) : (
          <p className="theater-stage__hint">Swipe across the 24K gold foil plate to uncover your prize</p>
        )}
      </div>

      <div className="theater-stage__cta-row">
        {done ? (
          <button
            type="button"
            className="theater-primary-btn"
            onClick={() => {
              haptic('medium');
              onClaim?.();
            }}
          >
            Claim &amp; Register →
          </button>
        ) : (
          <button
            type="button"
            className="theater-secondary-btn"
            onClick={() => {
              haptic('light');
              setDone(true);
              onReveal?.();
            }}
          >
            Skip &amp; Reveal Now
          </button>
        )}
      </div>
    </motion.div>
  );
}

/**
 * Rich launcher section rendered inside #lucky-draw and /offer/krishna-diamond-draw.
 * Tapping any experience card launches the full-screen / popup DrawTheaterModal.
 */
export default function DrawExperience({ config, onClaim }) {
  const { openDrawTheater } = useApp();
  const cfg = { ...DEFAULT_CONFIG, ...(config ?? {}) };
  const giftLabel = useMemo(
    () => `₹${formatInr(cfg.giftMin)}–₹${formatInr(cfg.giftMax)} Grand Gift`,
    [cfg.giftMin, cfg.giftMax],
  );

  const cards = [
    {
      id: 'box',
      title: '3D Gift Box',
      desc: 'Unbox floating solitaire & gold surprises in full screen',
      cta: 'Open Box',
    },
    {
      id: 'wheel',
      title: 'Spin & Win Wheel',
      desc: 'Gold crown wheel with mechanical ratchet ticks',
      cta: 'Spin Now',
    },
    {
      id: 'scratch',
      title: '3D Scratch & Win',
      desc: 'Tilt & scratch the champagne foil card to unlock',
      cta: 'Scratch Card',
    },
  ].filter((c) => cfg.options.includes(c.id));

  return (
    <div className="draw-exp">
      <div className="draw-choices">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            className={`draw-choice draw-choice--${card.id}`}
            onClick={() => {
              haptic('medium');
              openDrawTheater(card.id);
            }}
          >
            <span className={`draw-choice__preview draw-choice__preview--${card.id}`} aria-hidden="true">
              {card.id === 'box' ? <GiftBox3D compact size="xs" /> : null}
            </span>
            <span className="draw-choice__meta">
              <strong>{card.title}</strong>
              <span>{card.desc}</span>
            </span>
            <span className="draw-choice__cta">{card.cta} →</span>
          </button>
        ))}
      </div>

      <ul className="draw-exp__facts">
        <li>₹25,000+ Diamond purchase = 1 coupon per eligible invoice</li>
        <li>
          {cfg.partner} Grand Gift: {giftLabel}
        </li>
        <li>
          Target {cfg.couponTarget} coupons · {cfg.durationMonths?.join('–')} months · Sirf staff bill verification ke baad coupon activate hoga
        </li>
      </ul>

      {onClaim ? (
        <div className="draw-exp__direct">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => {
              haptic('light');
              onClaim(cfg.selected);
            }}
          >
            Sidha Registration Form Kholein
          </button>
        </div>
      ) : null}
    </div>
  );
}
