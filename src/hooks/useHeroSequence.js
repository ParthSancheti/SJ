import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const CACHE_LIMIT = 20;
const IN_FLIGHT_LIMIT = 3;
const PREFETCH_RADIUS = 4;

function buildFrameUrl(pattern, index) {
  if (!pattern) return '';
  const clean = pattern.replace(/^\/+/, '');
  const prefix = clean.startsWith('assets/') ? `/${clean}` : `/assets/special/${clean}`;
  return prefix.replace(/%0(\d+)d/, (_, width) => String(index).padStart(Number(width), '0'));
}

function getSaveData() {
  try {
    return Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData);
  } catch {
    return false;
  }
}

function isTouchViewport() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
}

function decodeImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const fail = () => {
      if (settled) return;
      settled = true;
      reject(new Error(`Invalid frame: ${url}`));
    };
    const succeed = async () => {
      if (settled) return;
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
        if (!img.naturalWidth || !img.naturalHeight) {
          fail();
          return;
        }
        settled = true;
        resolve(img);
      } catch {
        if (!settled && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
          settled = true;
          resolve(img);
        } else {
          fail();
        }
      }
    };
    img.onload = succeed;
    img.onerror = fail;
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      succeed();
    }
  });
}

/**
 * Probes first & last frames and drives canvas scroll scrubbing with bounded cache,
 * prefetching, DPR capping, ResizeObserver measurement, and focal cover crop.
 *
 * @returns {'poster'|'sequence'|'fallback'}
 */
export function useHeroSequence({ stageRef, canvasRef, pattern, count = 60, reduced = false, active = true }) {
  const [status, setStatus] = useState('poster');
  const brokenMountRef = useRef(false);

  useEffect(() => {
    brokenMountRef.current = false;
  }, [pattern, count]);

  useEffect(() => {
    const saveData = getSaveData();
    if (!active || reduced || saveData || !pattern || !count || count < 2) {
      setStatus('poster');
      return undefined;
    }
    if (brokenMountRef.current) {
      setStatus('fallback');
      return undefined;
    }

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;
    const isTouch = isTouchViewport();
    const inFlightLimit = isTouch ? 1 : 3;
    const prefetchRadius = isTouch ? 2 : 4;
    const mediaPlane = canvas.parentElement || stage;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      setStatus('fallback');
      return undefined;
    }

    let mounted = true;
    const cache = new Map();
    const loading = new Set();
    const queue = [];
    let inFlight = 0;
    let desiredIndex = 1;
    let lastIndex = 1;
    let direction = 1;
    let drawnIndex = -1;
    let drawnW = 0;
    let drawnH = 0;
    let rafId = 0;
    let trigger = null;
    let ro = null;

    const evictCache = (anchor) => {
      if (cache.size <= CACHE_LIMIT) return;
      const keys = Array.from(cache.keys()).sort(
        (a, b) => Math.abs(b - anchor) - Math.abs(a - anchor),
      );
      while (cache.size > CACHE_LIMIT && keys.length) {
        const drop = keys.shift();
        if (drop !== anchor) cache.delete(drop);
      }
    };

    const drawCover = (img) => {
      if (!mounted || !img || !img.naturalWidth || !img.naturalHeight) return;
      const rect = mediaPlane.getBoundingClientRect();
      const cssW = Math.max(1, Math.round(rect.width));
      const cssH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 2);
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const targetAspect = targetW / targetH;
      const srcAspect = iw / ih;

      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;

      if (srcAspect > targetAspect) {
        // Narrow/portrait canvas: focus on the velvet box without clipping its right wall.
        sw = ih * targetAspect;
        const focalX = cssW < 768 ? 0.77 : 0.83;
        sx = Math.max(0, Math.min(iw - sw, focalX * iw - sw / 2));
      } else {
        // Wide/ultrawide canvas: keep vertical headroom so open lid stays unclipped.
        sh = iw / targetAspect;
        sy = Math.max(0, Math.min(ih - sh, (ih - sh) * 0.42));
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
      canvas.classList.add('is-ready');
      drawnW = targetW;
      drawnH = targetH;
    };

    const nearestCached = (target) => {
      if (cache.has(target)) return { index: target, img: cache.get(target) };
      let bestIdx = -1;
      let bestDist = Infinity;
      for (const idx of cache.keys()) {
        const d = Math.abs(idx - target);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      }
      return bestIdx !== -1 ? { index: bestIdx, img: cache.get(bestIdx) } : null;
    };

    const scheduleDraw = () => {
      if (!mounted || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (!mounted) return;
        const rect = mediaPlane.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 2);
        const targetW = Math.max(1, Math.round(rect.width * dpr));
        const targetH = Math.max(1, Math.round(rect.height * dpr));
        const candidate = nearestCached(desiredIndex);
        if (!candidate) return;
        if (candidate.index === drawnIndex && targetW === drawnW && targetH === drawnH) return;
        drawnIndex = candidate.index;
        drawCover(candidate.img);
      });
    };

    const pumpQueue = () => {
      if (!mounted) return;
      while (inFlight < inFlightLimit && queue.length) {
        // Prioritise frames closest to latest desired pose
        queue.sort((a, b) => Math.abs(a - desiredIndex) - Math.abs(b - desiredIndex));
        const idx = queue.shift();
        if (cache.has(idx) || loading.has(idx)) continue;
        loading.add(idx);
        inFlight += 1;
        decodeImage(buildFrameUrl(pattern, idx))
          .then((img) => {
            loading.delete(idx);
            inFlight -= 1;
            if (!mounted) return;
            if (Math.abs(idx - desiredIndex) <= CACHE_LIMIT) {
              cache.set(idx, img);
              evictCache(desiredIndex);
              if (idx === desiredIndex || !cache.has(desiredIndex)) {
                scheduleDraw();
              }
            }
            pumpQueue();
          })
          .catch(() => {
            loading.delete(idx);
            inFlight -= 1;
            if (!mounted) return;
            pumpQueue();
          });
      }
    };

    const updateFrame = (self) => {
      const next = Math.max(1, Math.min(count, Math.round(self.progress * (count - 1)) + 1));
      if (next === desiredIndex) return;
      direction = next >= lastIndex ? 1 : -1;
      lastIndex = next;
      desiredIndex = next;
      requestWindow(next, direction);
      scheduleDraw();
    };

    const requestWindow = (center, dir) => {
      const want = [center];
      for (let i = 1; i <= prefetchRadius; i += 1) {
        const ahead = center + dir * i;
        if (ahead >= 1 && ahead <= count) want.push(ahead);
      }
      const behind = center - dir;
      if (behind >= 1 && behind <= count) want.push(behind);

      queue.length = 0;
      for (const idx of want) {
        if (!cache.has(idx) && !loading.has(idx) && !queue.includes(idx)) {
          queue.push(idx);
        }
      }
      pumpQueue();
    };

    const firstUrl = buildFrameUrl(pattern, 1);
    const lastUrl = buildFrameUrl(pattern, count);

    Promise.all([decodeImage(firstUrl), decodeImage(lastUrl)])
      .then(([firstImg, lastImg]) => {
        if (!mounted) return;
        cache.set(1, firstImg);
        cache.set(count, lastImg);
        setStatus('sequence');
        drawCover(firstImg);
        drawnIndex = 1;

        ro = new ResizeObserver(() => {
          scheduleDraw();
        });
        ro.observe(mediaPlane);

        const triggerSection = stage.closest('section') || stage;
        trigger = ScrollTrigger.create({
          trigger: triggerSection,
          start: () => `top ${parseFloat(getComputedStyle(stage.parentElement).top) || 0}px`,
          end: () => `+=${Math.max(1, triggerSection.offsetHeight - stage.parentElement.offsetHeight)}`,
          onUpdate: updateFrame,
        });
        requestWindow(desiredIndex, direction);
      })
      .catch(() => {
        if (!mounted) return;
        brokenMountRef.current = true;
        setStatus('fallback');
      });

    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      trigger?.kill();
      cache.clear();
      queue.length = 0;
    };
  }, [stageRef, canvasRef, pattern, count, reduced, active]);

  return status;
}
