import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useApp } from '../context/AppContext.jsx';
import { GiftBox3D } from './DrawExperience.jsx';
import { useHeroSequence } from '../hooks/useHeroSequence.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { haptic } from '../lib/haptics.js';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';

gsap.registerPlugin(ScrollTrigger);

function getSaveData() {
  try {
    return Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData);
  } catch {
    return false;
  }
}

function resolveSpecialAsset(val, fallback) {
  if (!val) return fallback;
  return val.startsWith('/') ? val : `/assets/special/${val}`;
}

export default function SpecialHero() {
  const { store, themeData, stage, openDrawTheater, navigateToSection } = useApp();
  const se = store.specialEdition ?? {};
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const soundVideoRef = useRef(null);
  const dragStartRef = useRef(null);

  const reduced = useReducedMotion();
  const saveData = getSaveData();

  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [posterFallback, setPosterFallback] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [dragging, setDragging] = useState(false);

  const headline = stage === 'opening' ? 'Grand Opening, 30 December.' : 'Sinnar, you’re invited.';
  const subheadline = se.deck ?? se.subheadline ?? themeData.hero.subheadline;
  const framePattern = se.frames?.pattern ?? null;
  const frameCount = se.frames?.count ?? 60;
  const videoSrc = se.loop ? resolveSpecialAsset(se.loop, null) : null;
  const soundSrc = se.soundInvite ? resolveSpecialAsset(se.soundInvite, null) : null;

  const wideSrc = posterFallback
    ? themeData.hero.image.desktop
    : resolveSpecialAsset(se.wide, themeData.hero.image.desktop);
  const portraitSrc = posterFallback
    ? themeData.hero.image.mobile
    : resolveSpecialAsset(se.portrait, themeData.hero.image.mobile);
  const openPoseSrc =
    reduced && framePattern && !posterFallback
      ? resolveSpecialAsset(framePattern.replace('%03d', String(frameCount).padStart(3, '0')), wideSrc)
      : wideSrc;

  const seqStatus = useHeroSequence({
    stageRef,
    canvasRef,
    pattern: framePattern,
    count: frameCount,
    reduced,
    active: !soundOpen,
  });

  // Track visibility & offscreen state to pause ambient motion and video loops.
  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    const el = sectionRef.current;
    let io = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => setInView(entry.isIntersecting),
        { threshold: 0.05 },
      );
      io.observe(el);
    }
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
    };
  }, []);

  // Optional Lenis smooth scroll on desktop wheel devices only; killed on unmount.
  useEffect(() => {
    if (reduced || saveData || typeof window === 'undefined' || !window.matchMedia) return undefined;
    const wheelDevice =
      window.matchMedia('(pointer: fine)').matches && window.matchMedia('(hover: hover)').matches;
    if (!wheelDevice) return undefined;

    const prevScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';

    const lenis = new Lenis({ autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    const onTick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(onTick);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      document.documentElement.style.scrollBehavior = prevScrollBehavior;
    };
  }, [reduced, saveData]);

  // Video fallback playback control (only when frames fell back and video exists).
  const isFallbackVideoMode = seqStatus === 'fallback' && Boolean(videoSrc) && !videoFailed;
  const shouldPlayFallbackVideo =
    isFallbackVideoMode && !reduced && !saveData && inView && !tabHidden && !userPaused && !soundOpen;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !isFallbackVideoMode) return;
    if (shouldPlayFallbackVideo) {
      vid.play().catch(() => {
        setVideoReady(false);
        setVideoFailed(true);
      });
    } else {
      vid.pause();
    }
  }, [isFallbackVideoMode, shouldPlayFallbackVideo]);

  // Layered still fallback scroll progress (only when sequence AND video are unavailable).
  const isLayeredStillMode =
    !reduced && (seqStatus === 'fallback' && (!videoSrc || videoFailed));

  useEffect(() => {
    if (!isLayeredStillMode || userPaused || !inView || tabHidden) return undefined;
    const sec = sectionRef.current;
    const stg = stageRef.current;
    if (!sec || !stg) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = sec.getBoundingClientRect();
      const total = Math.max(1, rect.height - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / total));
      stg.style.setProperty('--se-scroll-p', p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isLayeredStillMode, userPaused, inView, tabHidden]);

  // Horizontal touch drag tilts layered still up to +-7 deg without blocking vertical pan.
  const onStagePointerDown = (e) => {
    if (!isLayeredStillMode) return;
    dragStartRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    setDragging(true);
  };
  const onStagePointerMove = (e) => {
    if (!dragStartRef.current || dragStartRef.current.id !== e.pointerId) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) * 0.8) {
      const deg = Math.max(-7, Math.min(7, (dx / 120) * 7));
      setTiltDeg(deg);
    }
  };
  const onStagePointerEnd = (e) => {
    if (!dragStartRef.current || dragStartRef.current.id !== e.pointerId) return;
    dragStartRef.current = null;
    setDragging(false);
    setTiltDeg(0);
  };

  const showPauseControl =
    !reduced && (isFallbackVideoMode || isLayeredStillMode || (saveData && Boolean(videoSrc) && !videoFailed));

  const toggleMotion = () => {
    haptic('light');
    if (saveData && videoSrc && !videoFailed && videoRef.current) {
      if (userPaused || videoRef.current.paused) {
        setUserPaused(false);
        videoRef.current.play().catch(() => setVideoFailed(true));
      } else {
        setUserPaused(true);
        videoRef.current.pause();
      }
      return;
    }
    setUserPaused((p) => !p);
  };

  const openSoundInvite = () => {
    if (!soundSrc) return;
    haptic('light');
    setSoundOpen(true);
  };

  const closeSoundInvite = () => {
    haptic('light');
    soundVideoRef.current?.pause();
    setSoundOpen(false);
  };

  return (
    <section
      className={`special-hero ${reduced ? 'is-reduced' : ''} ${isLayeredStillMode ? 'is-layered' : ''} ${userPaused || tabHidden || !inView ? 'is-paused' : ''}`}
      ref={sectionRef}
      id="top"
      aria-labelledby="special-title"
    >
      <div className="special-hero__sticky">
        <div
          className="special-hero__stage"
          ref={stageRef}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={onStagePointerEnd}
          onPointerCancel={onStagePointerEnd}
        >
          <div
            className={`special-hero__media-plane ${dragging ? 'is-dragging' : ''}`}
            style={tiltDeg ? { transform: `perspective(900px) rotateY(${tiltDeg.toFixed(2)}deg)` } : undefined}
          >
            <picture className="special-hero__picture">
              {!reduced ? <source media="(max-width: 767px)" srcSet={portraitSrc} /> : null}
              <img
                className="special-hero__poster"
                src={openPoseSrc}
                alt="Graphite velvet ring box with a six-prong white-gold solitaire diamond ring"
                fetchpriority="high"
                decoding="async"
                onError={() => {
                  if (!posterFallback) setPosterFallback(true);
                }}
              />
            </picture>

            {isLayeredStillMode ? (
              <>
                <img
                  className="special-hero__diamond-layer"
                  src="/assets/cutouts/loose-diamond-400.webp"
                  alt=""
                  aria-hidden="true"
                />
                <span className="special-hero__foil-sweep" aria-hidden="true" />
              </>
            ) : null}

            {!reduced && framePattern && !soundOpen ? (
              <canvas
                className={`special-hero__canvas ${seqStatus === 'sequence' ? 'is-ready' : ''}`}
                ref={canvasRef}
                aria-hidden="true"
              />
            ) : null}

            {isFallbackVideoMode ? (
              <video
                ref={videoRef}
                className={`special-hero__video ${videoReady ? 'is-ready' : ''}`}
                src={videoSrc}
                poster={wideSrc}
                playsInline
                muted
                loop
                preload={saveData ? 'none' : 'metadata'}
                aria-hidden="true"
                onCanPlay={() => setVideoReady(true)}
                onPlaying={() => setVideoReady(true)}
                onError={() => {
                  setVideoReady(false);
                  setVideoFailed(true);
                }}
              />
            ) : null}
          </div>

          <div className="special-hero__veil" aria-hidden="true" />

          <div className="special-hero__content">
            <p className="special-hero__eyebrow">{themeData.hero.eyebrow || 'Sinnar ka pehla Diamond Showroom'}</p>
            <h1 id="special-title" className="special-hero__title">
              {headline}
            </h1>
            <p className="special-hero__intro">{subheadline}</p>
            <dl className="special-hero__dates">
              {store.launchDates.map((date) => (
                <div key={date.id} className="special-hero__date">
                  <dt>{date.label}</dt>
                  <dd>{date.displayDate}</dd>
                </div>
              ))}
            </dl>
            <div className="special-hero__actions">
              <a
                className="special-hero__primary"
                href={buildWhatsAppUrl(store, { kind: 'launch' })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => haptic('medium')}
              >
                WhatsApp Karein
              </a>
              <a
                className="special-hero__secondary"
                href="#collection"
                onClick={(e) => {
                  e.preventDefault();
                  haptic('light');
                  navigateToSection('collection');
                }}
              >
                Collection Dekhein
              </a>
            </div>
            {(showPauseControl || soundSrc) ? (
              <div className="special-hero__media-controls">
                {showPauseControl ? (
                  <button type="button" className="special-hero__control" onClick={toggleMotion}>
                    {userPaused ? 'Play ambient motion' : 'Pause motion'}
                  </button>
                ) : null}
                {soundSrc ? (
                  <button type="button" className="special-hero__control" onClick={openSoundInvite}>
                    Invitation suniye (with sound)
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="opening-gift-link"
            onClick={() => {
              haptic('medium');
              openDrawTheater('box');
            }}
            aria-label="Open 3D Gift Box, Spin Wheel & Scratch Card Draw"
          >
            <GiftBox3D compact size="xs" />
            <span>{stage === 'opening' ? 'Play Lucky Draw ✦' : 'Unlock Gift ✦'}</span>
          </button>
          <p className="special-hero__scroll" aria-hidden="true">
            SCROLL TO OPEN <span>↓</span>
          </p>

          {soundOpen && soundSrc ? (
            <div className="special-hero__sound-overlay" role="dialog" aria-modal="true" aria-label="Showroom invitation video">
              <div className="special-hero__sound-box">
                <video
                  ref={soundVideoRef}
                  src={soundSrc}
                  controls
                  autoPlay
                  playsInline
                  className="special-hero__sound-video"
                />
                <p className="special-hero__transcript">{headline} {subheadline}</p>
                <button type="button" className="special-hero__sound-close" onClick={closeSoundInvite}>
                  Video band karein
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
