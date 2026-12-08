import { useEffect, useRef, useState } from 'react';

/**
 * Interactive WebGL Three.js 3D Velvet & 24K Gold Luxury Gift Box.
 * - Dynamically imports `three` + `RoundedBoxGeometry` to keep main bundle fast.
 * - Supports pointer drag 360 rotation + tap trigger + 3-phase unboxing (idle / anticipate / burst|revealed).
 * - Renders curved 3D bow loops, golden seam studs, hinged lid, interior point light,
 *   emerging faceted diamond solitaire, and orbiting 3D sparkle particles.
 */
export default function ThreeGiftBox({
  phase = 'idle',
  reduced = false,
  interactive = true,
  onTap,
  className = '',
}) {
  const hostRef = useRef(null);
  const phaseRef = useRef(phase);
  const reducedRef = useRef(reduced);
  const onTapRef = useRef(onTap);

  const [ready, setReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  phaseRef.current = phase;
  reducedRef.current = reduced;
  onTapRef.current = onTap;

  useEffect(() => {
    const container = hostRef.current;
    if (!container || typeof window === 'undefined') return undefined;

    let disposed = false;
    let rafId = 0;
    let renderer = null;
    let ro = null;
    let cleanupEvents = null;
    const geometries = [];
    const materials = [];
    const textures = [];

    const init = async () => {
      try {
        const [THREE, { RoundedBoxGeometry }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
        ]);
        if (disposed || !container) return;

        const w = Math.max(180, container.clientWidth || 280);
        const h = Math.max(180, container.clientHeight || 280);

        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.24;
        renderer.domElement.className = 'three-gbox__canvas';
        renderer.domElement.style.touchAction = 'pan-y';
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
        camera.position.set(0, 1.45, 5.25);
        camera.lookAt(0, 0.25, 0);

        // Warm jewelry showroom lighting + interior golden point light
        const ambient = new THREE.AmbientLight(0xffe7c2, 0.9);
        scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xfff4dc, 2.35);
        keyLight.position.set(3.2, 4.8, 3.8);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xf6c453, 1.5);
        rimLight.position.set(-3.6, 2.4, -2.5);
        scene.add(rimLight);

        const warmBottom = new THREE.DirectionalLight(0x9e2541, 0.85);
        warmBottom.position.set(0, -3.0, 2.2);
        scene.add(warmBottom);

        const coreLight = new THREE.PointLight(0xffd978, 0, 5.2, 1.6);
        coreLight.position.set(0, 0.45, 0);
        scene.add(coreLight);

        // Materials (fast MeshStandardMaterial PBR for smooth mobile & low-end GPU framerates)
        const velvetMat = new THREE.MeshStandardMaterial({
          color: 0x74102a,
          roughness: 0.42,
          metalness: 0.14,
          emissive: 0x26040d,
          emissiveIntensity: 0.28,
        });
        const darkCavityMat = new THREE.MeshStandardMaterial({
          color: 0x26080f,
          roughness: 0.65,
          metalness: 0.15,
          emissive: 0x5c3608,
          emissiveIntensity: 0.35,
        });
        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xf4c752,
          roughness: 0.22,
          metalness: 0.88,
          emissive: 0x452b05,
          emissiveIntensity: 0.24,
        });
        const jewelMat = new THREE.MeshStandardMaterial({
          color: 0xd81c3f,
          roughness: 0.14,
          metalness: 0.3,
          emissive: 0x480614,
          emissiveIntensity: 0.3,
        });
        const diamondMat = new THREE.MeshStandardMaterial({
          color: 0xf6fbff,
          roughness: 0.08,
          metalness: 0.35,
          emissive: 0x5b6c80,
          emissiveIntensity: 0.45,
        });
        materials.push(velvetMat, darkCavityMat, goldMat, jewelMat, diamondMat);

        // Root rig (rotated softly for 3/4 isometric appeal)
        const rig = new THREE.Group();
        rig.rotation.set(0.18, -0.58, 0);
        scene.add(rig);

        // Box Base
        const baseGeo = new RoundedBoxGeometry(1.74, 1.32, 1.74, 4, 0.15);
        const baseMesh = new THREE.Mesh(baseGeo, velvetMat);
        baseMesh.position.y = -0.18;
        rig.add(baseMesh);
        geometries.push(baseGeo);

        // Top inner glow plate visible when lid swings back
        const cavityGeo = new THREE.BoxGeometry(1.52, 0.14, 1.52);
        const cavityMesh = new THREE.Mesh(cavityGeo, darkCavityMat);
        cavityMesh.position.y = 0.44;
        rig.add(cavityMesh);
        geometries.push(cavityGeo);

        // Crossed Gold Straps hugging box base
        const strapVGeo = new RoundedBoxGeometry(0.32, 1.34, 1.79, 2, 0.04);
        const strapV = new THREE.Mesh(strapVGeo, goldMat);
        strapV.position.y = -0.18;
        rig.add(strapV);

        const strapHGeo = new RoundedBoxGeometry(1.79, 1.34, 0.32, 2, 0.04);
        const strapH = new THREE.Mesh(strapHGeo, goldMat);
        strapH.position.y = -0.18;
        rig.add(strapH);

        const beltGeo = new RoundedBoxGeometry(1.78, 0.24, 1.78, 2, 0.04);
        const belt = new THREE.Mesh(beltGeo, goldMat);
        belt.position.y = -0.22;
        rig.add(belt);
        geometries.push(strapVGeo, strapHGeo, beltGeo);

        // Ornate gold studs flanking ribbon straps (like reference jewel box)
        const studGeo = new THREE.SphereGeometry(0.052, 12, 12);
        geometries.push(studGeo);
        [-0.25, 0.25].forEach((offset) => {
          [-0.48, -0.22, 0.08].forEach((yy) => {
            const sFront = new THREE.Mesh(studGeo, goldMat);
            sFront.position.set(offset, yy, 0.89);
            rig.add(sFront);
            const sSide = new THREE.Mesh(studGeo, goldMat);
            sSide.position.set(0.89, yy, offset);
            rig.add(sSide);
          });
        });

        // Hinged 3D Lid pivoted cleanly at rear edge (z = -0.92, y = 0.46)
        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 0.46, -0.92);
        rig.add(lidPivot);

        const lidHolder = new THREE.Group();
        lidHolder.position.set(0, 0, 0.92);
        lidPivot.add(lidHolder);

        const lidGeo = new RoundedBoxGeometry(1.9, 0.38, 1.9, 4, 0.11);
        const lidMesh = new THREE.Mesh(lidGeo, velvetMat);
        lidMesh.position.y = 0.18;
        lidHolder.add(lidMesh);

        const lidStrapVGeo = new RoundedBoxGeometry(0.35, 0.41, 1.94, 2, 0.04);
        const lidStrapV = new THREE.Mesh(lidStrapVGeo, goldMat);
        lidStrapV.position.y = 0.18;
        lidHolder.add(lidStrapV);

        const lidStrapHGeo = new RoundedBoxGeometry(1.94, 0.41, 0.35, 2, 0.04);
        const lidStrapH = new THREE.Mesh(lidStrapHGeo, goldMat);
        lidStrapH.position.y = 0.18;
        lidHolder.add(lidStrapH);
        geometries.push(lidGeo, lidStrapVGeo, lidStrapHGeo);

        // 3D Sculpted Bow Loops + Floating Silk Tails + Ruby Gem Clasp
        const bowGroup = new THREE.Group();
        bowGroup.position.set(0, 0.39, 0);
        lidHolder.add(bowGroup);

        const loopGeo = new THREE.TorusGeometry(0.32, 0.082, 16, 36);
        geometries.push(loopGeo);
        const loopAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
        loopAngles.forEach((ang) => {
          const loop = new THREE.Mesh(loopGeo, goldMat);
          loop.rotation.y = ang;
          loop.rotation.z = Math.PI * 0.22;
          loop.scale.set(1.22, 0.78, 0.92);
          loop.position.set(Math.cos(ang) * 0.22, 0.2, Math.sin(ang) * 0.22);
          bowGroup.add(loop);
        });

        // Flowing ribbon tails
        const makeTail = (sign) => {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(sign * 0.06, 0.08, 0.05),
            new THREE.Vector3(sign * 0.45, 0.22, 0.28),
            new THREE.Vector3(sign * 0.76, -0.02, 0.62),
            new THREE.Vector3(sign * 0.96, -0.2, 0.85),
          ]);
          const tailGeo = new THREE.TubeGeometry(curve, 18, 0.048, 8, false);
          geometries.push(tailGeo);
          return new THREE.Mesh(tailGeo, goldMat);
        };
        bowGroup.add(makeTail(-1), makeTail(1));

        // Central Ruby-Gold Clasp
        const knotRingGeo = new THREE.TorusGeometry(0.16, 0.042, 14, 28);
        const claspGeo = new THREE.SphereGeometry(0.16, 20, 20);
        geometries.push(knotRingGeo, claspGeo);
        const knotRing = new THREE.Mesh(knotRingGeo, goldMat);
        knotRing.rotation.x = Math.PI / 2;
        knotRing.position.y = 0.08;
        const clasp = new THREE.Mesh(claspGeo, jewelMat);
        clasp.position.y = 0.14;
        clasp.scale.set(1, 0.78, 1);
        bowGroup.add(knotRing, clasp);

        // Emerging Jewelry Treasures (Diamond Solitaire + Gold Rings)
        const prizeGroup = new THREE.Group();
        prizeGroup.position.set(0, 0.3, 0);
        prizeGroup.scale.setScalar(0.01);
        rig.add(prizeGroup);

        const crownGeo = new THREE.CylinderGeometry(0.32, 0.44, 0.14, 12);
        const pavilionGeo = new THREE.ConeGeometry(0.44, 0.42, 12);
        const solitaireRingGeo = new THREE.TorusGeometry(0.38, 0.055, 16, 40);
        const orbCoinGeo = new THREE.SphereGeometry(0.12, 16, 16);
        geometries.push(crownGeo, pavilionGeo, solitaireRingGeo, orbCoinGeo);

        const solitaireAssembly = new THREE.Group();
        const ringBand = new THREE.Mesh(solitaireRingGeo, goldMat);
        ringBand.rotation.x = 0.22;
        const gemTop = new THREE.Mesh(crownGeo, diamondMat);
        gemTop.position.set(0, 0.48, 0);
        const gemBot = new THREE.Mesh(pavilionGeo, diamondMat);
        gemBot.rotation.x = Math.PI;
        gemBot.position.set(0, 0.2, 0);
        solitaireAssembly.add(ringBand, gemTop, gemBot);
        prizeGroup.add(solitaireAssembly);

        const miniOrbs = [];
        [
          [-0.78, 0.2, 0.35],
          [0.78, 0.35, 0.22],
          [-0.55, 0.58, -0.35],
          [0.58, -0.05, 0.58],
        ].forEach(([ox, oy, oz], idx) => {
          const m = new THREE.Mesh(orbCoinGeo, idx % 2 === 0 ? goldMat : jewelMat);
          m.position.set(ox, oy, oz);
          prizeGroup.add(m);
          miniOrbs.push({ mesh: m, baseY: oy, phaseOffset: idx * 1.4 });
        });

        // 3D Sparkle Dust Particles
        const sparkleCanvas = document.createElement('canvas');
        sparkleCanvas.width = 64;
        sparkleCanvas.height = 64;
        const sctx = sparkleCanvas.getContext('2d');
        const radGrad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        radGrad.addColorStop(0, 'rgba(255, 250, 224, 1)');
        radGrad.addColorStop(0.35, 'rgba(244, 199, 82, 0.85)');
        radGrad.addColorStop(1, 'rgba(244, 199, 82, 0)');
        sctx.fillStyle = radGrad;
        sctx.fillRect(0, 0, 64, 64);

        const sparkleTex = new THREE.CanvasTexture(sparkleCanvas);
        textures.push(sparkleTex);

        const pCount = 46;
        const pPos = new Float32Array(pCount * 3);
        const pData = [];
        for (let i = 0; i < pCount; i += 1) {
          const r = 1.3 + Math.random() * 1.35;
          const a = Math.random() * Math.PI * 2;
          const yy = (Math.random() - 0.3) * 2.2;
          pPos[i * 3] = Math.cos(a) * r;
          pPos[i * 3 + 1] = yy;
          pPos[i * 3 + 2] = Math.sin(a) * r;
          pData.push({ r, a, yy, speed: 0.4 + Math.random() * 0.7 });
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        const pMat = new THREE.PointsMaterial({
          size: 0.16,
          map: sparkleTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.85,
        });
        geometries.push(pGeo);
        materials.push(pMat);
        const particles = new THREE.Points(pGeo, pMat);
        scene.add(particles);

        // Pointer drag orbit + tap-to-open state
        let targetYaw = -0.58;
        let currentYaw = -0.58;
        let targetPitch = 0.18;
        let currentPitch = 0.18;
        let lidAngle = 0;
        let prizeLift = 0;
        let prizeScale = 0.01;
        let lightPow = 0;

        let dragPointerId = null;
        let dragStart = null;
        let dragMoved = 0;

        const el = renderer.domElement;
        const onPointerDown = (e) => {
          if (!interactive) return;
          dragPointerId = e.pointerId;
          dragStart = { x: e.clientX, y: e.clientY };
          dragMoved = 0;
          el.setPointerCapture?.(e.pointerId);
        };
        const onPointerMove = (e) => {
          if (dragPointerId !== e.pointerId || !dragStart) return;
          const dx = e.clientX - dragStart.x;
          const dy = e.clientY - dragStart.y;
          dragMoved += Math.abs(dx) + Math.abs(dy);
          dragStart = { x: e.clientX, y: e.clientY };
          targetYaw += dx * 0.013;
          targetPitch = Math.max(-0.1, Math.min(0.65, targetPitch + dy * 0.008));
        };
        const onPointerUp = (e) => {
          if (dragPointerId !== e.pointerId) return;
          el.releasePointerCapture?.(e.pointerId);
          dragPointerId = null;
          dragStart = null;
          if (dragMoved < 9) {
            onTapRef.current?.();
          }
        };

        el.addEventListener('pointerdown', onPointerDown);
        el.addEventListener('pointermove', onPointerMove);
        el.addEventListener('pointerup', onPointerUp);
        el.addEventListener('pointercancel', onPointerUp);
        cleanupEvents = () => {
          el.removeEventListener('pointerdown', onPointerDown);
          el.removeEventListener('pointermove', onPointerMove);
          el.removeEventListener('pointerup', onPointerUp);
          el.removeEventListener('pointercancel', onPointerUp);
        };

        // Pause WebGL render loop automatically when scrolled offscreen or tab backgrounded
        let inViewport = true;
        let lastPhaseSeen = '';
        let io = null;
        let throttleTimer = 0;
        let scheduleNext = () => {};
        const onVis = () => {
          if (!document.hidden) scheduleNext();
        };
        document.addEventListener('visibilitychange', onVis);
        if (typeof IntersectionObserver !== 'undefined') {
          io = new IntersectionObserver(
            ([entry]) => {
              inViewport = Boolean(entry?.isIntersecting);
              if (inViewport) scheduleNext();
            },
            { threshold: 0.04 },
          );
          io.observe(container);
        }

        // Handle resize
        ro = new ResizeObserver((entries) => {
          if (!renderer || !entries[0]) return;
          const rect = entries[0].contentRect;
          const nw = Math.max(160, Math.round(rect.width));
          const nh = Math.max(160, Math.round(rect.height));
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh, false);
        });
        ro.observe(container);

        // Animation Loop (adaptive framerate so slow/software GPUs never block main thread)
        const t0 = performance.now();
        let lastFrameCostMs = 0;
        const tick = (now) => {
          rafId = 0;
          if (disposed || !inViewport || document.hidden) return;
          const renderStart = performance.now();
          const sec = (now - t0) * 0.001;
          const ph = phaseRef.current;
          const isOpen = ph === 'burst' || ph === 'revealed';
          const isShaking = ph === 'anticipate';
          lastPhaseSeen = ph;

          // Gentle idle spin when not actively dragging
          if (dragPointerId === null && !reducedRef.current) {
            targetYaw += isOpen ? 0.004 : 0.0025;
          }

          currentYaw += (targetYaw - currentYaw) * 0.12;
          currentPitch += (targetPitch - currentPitch) * 0.12;

          let shakeX = 0;
          let shakeZ = 0;
          let squash = 1;
          if (isShaking && !reducedRef.current) {
            shakeX = Math.sin(sec * 42) * 0.09;
            shakeZ = Math.cos(sec * 37) * 0.08;
            squash = 1 + Math.sin(sec * 24) * 0.05;
          }

          rig.rotation.set(currentPitch + shakeX, currentYaw, shakeZ);
          rig.position.y = (isOpen || reducedRef.current) ? -0.15 : Math.sin(sec * 2.1) * 0.08;
          rig.scale.set(1 / squash, squash, 1 / squash);

          const wantLid = isOpen ? -1.48 : 0;
          const wantLift = isOpen ? 1.05 : 0.15;
          const wantScale = isOpen ? 1 : 0.001;
          const wantLight = isOpen ? 6.5 : isShaking ? 1.8 : 0.4;

          lidAngle += (wantLid - lidAngle) * (reducedRef.current ? 1 : 0.11);
          prizeLift += (wantLift - prizeLift) * (reducedRef.current ? 1 : 0.1);
          prizeScale += (wantScale - prizeScale) * (reducedRef.current ? 1 : 0.11);
          lightPow += (wantLight - lightPow) * 0.12;

          lidPivot.rotation.x = lidAngle;
          coreLight.intensity = lightPow;

          prizeGroup.visible = prizeScale > 0.04;
          prizeGroup.position.y = prizeLift + (isOpen && !reducedRef.current ? Math.sin(sec * 2.6) * 0.07 : 0);
          prizeGroup.scale.setScalar(prizeScale);
          if (!reducedRef.current) {
            solitaireAssembly.rotation.y = sec * 1.15;
          }
          miniOrbs.forEach((o) => {
            o.mesh.position.y = o.baseY + Math.sin(sec * 2.8 + o.phaseOffset) * 0.09;
          });

          if (!reducedRef.current) {
            const attr = pGeo.getAttribute('position');
            for (let i = 0; i < pCount; i += 1) {
              const d = pData[i];
              const a = d.a + sec * d.speed * (isOpen ? 1.5 : 0.45);
              attr.setXYZ(
                i,
                Math.cos(a) * (d.r + (isOpen ? 0.3 : 0)),
                d.yy + Math.sin(sec * 1.4 + i) * 0.25 + (isOpen ? 0.35 : 0),
                Math.sin(a) * (d.r + (isOpen ? 0.3 : 0)),
              );
            }
            attr.needsUpdate = true;
          }

          renderer.render(scene, camera);
          lastFrameCostMs = performance.now() - renderStart;
          if (!reducedRef.current || lastPhaseSeen !== ph || dragPointerId !== null) {
            scheduleNext();
          }
        };

        scheduleNext = () => {
          if (disposed || rafId || throttleTimer || !inViewport || document.hidden) return;
          if (lastFrameCostMs > 24) {
            throttleTimer = window.setTimeout(() => {
              throttleTimer = 0;
              if (!disposed && !rafId && inViewport && !document.hidden) {
                rafId = requestAnimationFrame(tick);
              }
            }, 160);
          } else {
            rafId = requestAnimationFrame(tick);
          }
        };

        const prevCleanup = cleanupEvents;
        cleanupEvents = () => {
          prevCleanup?.();
          if (throttleTimer) window.clearTimeout(throttleTimer);
          document.removeEventListener('visibilitychange', onVis);
          io?.disconnect();
        };

        setReady(true);
        renderer.render(scene, camera);
        scheduleNext();
      } catch {
        if (!disposed) setWebglFailed(true);
      }
    };

    init();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      cleanupEvents?.();
      geometries.forEach((g) => g.dispose?.());
      materials.forEach((m) => m.dispose?.());
      textures.forEach((t) => t.dispose?.());
      renderer?.dispose?.();
    };
  }, [interactive]);

  const isOpen = phase === 'burst' || phase === 'revealed';

  return (
    <div className={`three-gbox ${isOpen ? 'is-open' : ''} ${ready ? 'is-ready' : ''} ${className}`}>
      <div className={`three-gbox__aura ${isOpen ? 'is-open' : ''}`} aria-hidden="true" />
      <div
        ref={hostRef}
        className="three-gbox__canvas-wrap"
        role={onTap ? 'button' : undefined}
        tabIndex={onTap ? 0 : undefined}
        aria-label={onTap ? (isOpen ? '3D Gift Box opened' : 'Interactive 3D Gift Box, drag to rotate or tap to open') : undefined}
        onKeyDown={
          onTap
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTap();
                }
              }
            : undefined
        }
      />
      {webglFailed ? (
        <div className="three-gbox__fallback" onClick={onTap}>
          <svg viewBox="0 0 180 180" width="160" height="160" aria-hidden="true">
            <defs>
              <linearGradient id="fbGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF3C4" />
                <stop offset="55%" stopColor="#F2C95D" />
                <stop offset="100%" stopColor="#B87E1A" />
              </linearGradient>
              <linearGradient id="fbVelvet" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#861530" />
                <stop offset="100%" stopColor="#3B0714" />
              </linearGradient>
            </defs>
            <polygon points="90,154 28,118 28,62 90,98" fill="url(#fbVelvet)" stroke="#F2C95D" strokeWidth="1.5" />
            <polygon points="90,154 152,118 152,62 90,98" fill="#4B0B1A" stroke="#F2C95D" strokeWidth="1.5" />
            <polygon points="90,98 28,62 90,26 152,62" fill="#8C1834" stroke="#FFF0BE" strokeWidth="1.8" />
            <polygon points="56,78 72,88 72,144 56,134" fill="url(#fbGold)" />
            <polygon points="108,88 124,78 124,134 108,144" fill="url(#fbGold)" />
            <polygon points="74,52 90,42 106,52 90,62" fill="#E32245" stroke="#FFF3C4" strokeWidth="1.5" />
          </svg>
        </div>
      ) : null}
    </div>
  );
}
