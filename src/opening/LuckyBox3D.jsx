import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { sfx, buzz } from '../lib/sfx.js';

/**
 * Real-time 3D velvet gift box (three.js).
 * Tap it `taps` times: each tap shakes harder (anticipation), the last one pops the lid,
 * pours light out and throws gold sparks. Drag sideways to turn it.
 * Falls back to a photographic box with CSS motion when WebGL is unavailable.
 */

const W = 1.5;
const H = 1.12;
const D = 1.5;
const LID_H = 0.3;
const LID_PAD = 0.08;

function canvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeVelvetBump() {
  const t = canvasTexture(256, (g, s) => {
    const img = g.createImageData(s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 110 + Math.random() * 60;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

function makeSatinStripes() {
  const t = canvasTexture(128, (g, s) => {
    for (let x = 0; x < s; x += 1) {
      const v = 200 + Math.sin(x * 0.9) * 18 + Math.random() * 14;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, 0, 1, s);
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 4);
  return t;
}

function spriteTexture() {
  return canvasTexture(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.18, 'rgba(255,236,190,0.95)');
    r.addColorStop(0.45, 'rgba(255,196,110,0.35)');
    r.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,248,225,0.9)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(s / 2, 4);
    g.lineTo(s / 2, s - 4);
    g.moveTo(4, s / 2);
    g.lineTo(s - 4, s / 2);
    g.stroke();
  });
}

function shadowTexture() {
  return canvasTexture(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(0,0,0,0.55)');
    r.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });
}

function beamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uOpacity;
      uniform float uTime;
      void main() {
        float fade = pow(1.0 - vUv.y, 1.6);
        float rays = 0.65 + 0.35 * sin(vUv.x * 40.0 + uTime * 1.3) * sin(vUv.x * 17.0 - uTime * 0.7);
        vec3 col = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.95, 0.82), fade);
        gl_FragColor = vec4(col, fade * rays * uOpacity * 0.55);
      }
    `,
  });
}

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

const LuckyBox3D = forwardRef(function LuckyBox3D(
  { taps = 3, reduced = false, onProgress, onOpen, opened = false, className = '' },
  ref,
) {
  const hostRef = useRef(null);
  const apiRef = useRef(null);
  const tapsRef = useRef(0);
  const doneRef = useRef(opened);
  const timersRef = useRef([]);
  const [fallback, setFallback] = useState(() => typeof window !== 'undefined' && !webglOk());
  const [fbState, setFbState] = useState(opened ? 'open' : 'idle');
  const cbRef = useRef({ onProgress, onOpen });
  cbRef.current = { onProgress, onOpen };

  const schedule = useCallback((fn, ms) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const handleTap = useCallback(() => {
    if (doneRef.current) return;
    sfx.unlock();
    tapsRef.current += 1;
    const n = tapsRef.current;
    cbRef.current.onProgress?.(n);
    if (n >= taps || reduced) {
      doneRef.current = true;
      sfx.pop();
      schedule(() => sfx.whoosh(0.7), 40);
      schedule(() => sfx.shimmer(1.3), 160);
      buzz([18, 40, 26]);
      apiRef.current?.open();
      setFbState('open');
      schedule(() => cbRef.current.onOpen?.(), reduced ? 150 : 950);
    } else {
      sfx.thump(n);
      buzz(10 + n * 8);
      apiRef.current?.shake(n);
      setFbState(`shake${n}`);
      schedule(() => setFbState('idle'), 520);
    }
  }, [reduced, schedule, taps]);
  useImperativeHandle(ref, () => ({ tap: handleTap }), [handleTap]);
  const tapRef = useRef(handleTap);
  tapRef.current = handleTap;

  useEffect(() => {
    if (fallback) return undefined;
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFallback(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.domElement.className = 'lb3d__canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    const target = new THREE.Vector3(0, 0.62, 0);

    scene.add(new THREE.HemisphereLight(0xfff1dc, 0x1a0508, 0.55));
    const key = new THREE.DirectionalLight(0xffe2b5, 2.4);
    key.position.set(-2.5, 4, 3.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff9a7a, 1.6);
    rim.position.set(3, 2, -3);
    scene.add(rim);

    // ---------- materials
    const bump = makeVelvetBump();
    const velvet = new THREE.MeshPhysicalMaterial({
      color: 0x22030a,
      roughness: 0.9,
      sheen: 0.85,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0x8a1e2e),
      bumpMap: bump,
      bumpScale: 0.6,
      envMapIntensity: 0.12,
    });
    const velvetInside = new THREE.MeshPhysicalMaterial({ color: 0x3a0610, roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color(0xff9a7a) });
    const satin = makeSatinStripes();
    const gold = new THREE.MeshPhysicalMaterial({
      color: 0xe3b45c,
      metalness: 0.9,
      roughness: 0.26,
      roughnessMap: satin,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.35,
    });

    // ---------- box
    const root = new THREE.Group();
    scene.add(root);
    const body = new THREE.Group();
    root.add(body);

    const base = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, 0.06), velvet);
    base.position.y = H / 2;
    body.add(base);

    // dark interior visible when open
    const inner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.02, D - 0.1), velvetInside);
    inner.position.y = H - 0.04;
    body.add(inner);
    const glowPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.14, D - 0.14),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    glowPlate.rotation.x = -Math.PI / 2;
    glowPlate.position.y = H - 0.02;
    body.add(glowPlate);

    const band = 0.26;
    const ribbonGeoV = new RoundedBoxGeometry(band, H - 0.02, 0.02, 2, 0.008);
    [
      [0, H / 2, D / 2 + 0.008, 0],
      [0, H / 2, -D / 2 - 0.008, 0],
      [W / 2 + 0.008, H / 2, 0, Math.PI / 2],
      [-W / 2 - 0.008, H / 2, 0, Math.PI / 2],
    ].forEach(([x, y, z, ry]) => {
      const m = new THREE.Mesh(ribbonGeoV, gold);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      body.add(m);
    });

    // lid on a hinge at the back edge
    const lidW = W + LID_PAD;
    const lidD = D + LID_PAD;
    const hinge = new THREE.Group();
    hinge.position.set(0, H - 0.1, -lidD / 2);
    body.add(hinge);
    const lid = new THREE.Group();
    lid.position.set(0, 0, lidD / 2);
    hinge.add(lid);
    const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(lidW, LID_H, lidD, 5, 0.06), velvet);
    lidMesh.position.y = LID_H / 2;
    lid.add(lidMesh);
    const lidUnder = new THREE.Mesh(new THREE.PlaneGeometry(lidW - 0.1, lidD - 0.1), velvetInside);
    lidUnder.rotation.x = Math.PI / 2;
    lidUnder.position.y = 0.002;
    lid.add(lidUnder);

    const lidBandX = new RoundedBoxGeometry(lidW + 0.02, 0.02, band, 2, 0.008);
    const lidBandZ = new RoundedBoxGeometry(band, 0.02, lidD + 0.02, 2, 0.008);
    const lb1 = new THREE.Mesh(lidBandX, gold);
    lb1.position.y = LID_H + 0.008;
    const lb2 = new THREE.Mesh(lidBandZ, gold);
    lb2.position.y = LID_H + 0.008;
    lid.add(lb1, lb2);
    const lidSideGeo = new RoundedBoxGeometry(band, LID_H, 0.02, 2, 0.008);
    [
      [0, lidD / 2 + 0.008, 0],
      [0, -lidD / 2 - 0.008, 0],
    ].forEach(([x, z]) => {
      const m = new THREE.Mesh(lidSideGeo, gold);
      m.position.set(x, LID_H / 2, z);
      lid.add(m);
    });
    [
      [lidW / 2 + 0.008, 0],
      [-lidW / 2 - 0.008, 0],
    ].forEach(([x]) => {
      const m = new THREE.Mesh(lidSideGeo, gold);
      m.position.set(x, LID_H / 2, 0);
      m.rotation.y = Math.PI / 2;
      lid.add(m);
    });

    // bow
    const bow = new THREE.Group();
    bow.position.set(0, LID_H + 0.02, 0);
    lid.add(bow);
    const loopGeo = new THREE.TorusGeometry(0.27, 0.028, 18, 64);
    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(loopGeo, gold);
      loop.scale.set(1.0, 0.78, 4.6);
      loop.position.set(0.26 * s, 0.16, 0);
      loop.rotation.set(-0.25, 0.55 * s, -0.38 * s);
      bow.add(loop);
      const tail = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.018, 0.2, 2, 0.008), gold);
      tail.position.set(0.3 * s, 0.01, 0.2);
      tail.rotation.set(0.05, 0.55 * s, -0.12 * s);
      bow.add(tail);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), gold);
    knot.scale.set(1, 0.85, 1.25);
    knot.position.y = 0.09;
    bow.add(knot);

    // contact shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    root.add(shadow);

    // light beam + inner light
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 3.4, 48, 1, true), beamMaterial());
    beam.position.y = H + 1.7;
    beam.visible = false;
    body.add(beam);
    const innerLight = new THREE.PointLight(0xffc979, 0, 7, 1.6);
    innerLight.position.set(0, H + 0.15, 0);
    body.add(innerLight);

    // sparks
    const COUNT = 260;
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    const life = new Float32Array(COUNT);
    const maxLife = new Float32Array(COUNT);
    const AMBIENT = 36;
    const seedAmbient = (i) => {
      const a = Math.random() * Math.PI * 2;
      const r = 1.1 + Math.random() * 1.2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 2.4;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.6;
      vel[i * 3] = 0;
      vel[i * 3 + 1] = 0.08 + Math.random() * 0.12;
      vel[i * 3 + 2] = 0;
      maxLife[i] = 3 + Math.random() * 3;
      life[i] = Math.random() * maxLife[i];
    };
    for (let i = 0; i < COUNT; i += 1) {
      if (i < AMBIENT) seedAmbient(i);
      else {
        life[i] = 0;
        maxLife[i] = 0;
        pos[i * 3 + 1] = -50;
      }
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        size: 0.09,
        map: spriteTexture(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    );
    root.add(points);

    const burst = () => {
      for (let i = AMBIENT; i < COUNT; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.5;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = H + 0.05;
        pos[i * 3 + 2] = Math.sin(a) * r;
        const sp = 0.9 + Math.random() * 2.6;
        vel[i * 3] = Math.cos(a) * (0.4 + Math.random() * 1.4);
        vel[i * 3 + 1] = sp;
        vel[i * 3 + 2] = Math.sin(a) * (0.4 + Math.random() * 1.4);
        maxLife[i] = 1.4 + Math.random() * 1.8;
        life[i] = maxLife[i];
      }
    };

    // ---------- state
    const st = {
      shake: 0,
      shakeT: 0,
      shakeLevel: 0,
      open: doneRef.current ? 1 : 0,
      openT: doneRef.current ? 10 : -1,
      yaw: -0.5,
      yawVel: 0,
      dragging: false,
      squash: 0,
    };
    if (doneRef.current) {
      beam.visible = true;
    }

    apiRef.current = {
      shake(level) {
        st.shakeLevel = level;
        st.shakeT = 0;
        st.shake = 1;
      },
      open() {
        st.openT = 0;
        st.shake = 0;
        beam.visible = true;
        burst();
      },
    };

    // ---------- sizing
    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const dist = camera.aspect < 0.75 ? 8.2 : camera.aspect < 1.1 ? 6.9 : 6.2;
      camera.position.set(0, 2.55, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(host);

    // ---------- pointer: drag to turn, tap to shake/open
    let down = null;
    const el = renderer.domElement;
    const onDown = (e) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now(), lastX: e.clientX, moved: false };
      st.dragging = true;
    };
    const onMove = (e) => {
      if (!down) return;
      const dx = e.clientX - down.lastX;
      down.lastX = e.clientX;
      if (Math.abs(e.clientX - down.x) > 8) down.moved = true;
      st.yaw += dx * 0.012;
      st.yawVel = dx * 0.012;
    };
    const onUp = () => {
      if (!down) return;
      const wasTap = !down.moved && performance.now() - down.t < 450;
      down = null;
      st.dragging = false;
      if (wasTap) tapRef.current();
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    el.style.touchAction = 'pan-y';

    // ---------- loop
    const clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; this.elapsedTime += Math.min(d, 0.05); return d; } };
    let raf = 0;
    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(tick);
      })
      : null;
    io?.observe(host);

    const easeOutBack = (x) => {
      const c1 = 1.9;
      const c3 = c1 + 1;
      return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
    };

    function tick() {
      raf = 0;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // idle float + turn
      if (!st.dragging) {
        st.yawVel *= 0.94;
        st.yaw += st.yawVel;
        const home = -0.5 + Math.sin(t * 0.45) * 0.28;
        st.yaw += (home - st.yaw) * (reduced ? 1 : 0.02);
      }
      root.rotation.y = st.yaw;
      const floatY = reduced ? 0 : Math.sin(t * 1.4) * 0.035;

      // shake: damped oscillation, stronger each tap
      let sx = 0;
      let sz = 0;
      let hop = 0;
      if (st.shake > 0) {
        st.shakeT += dt;
        const k = st.shakeLevel;
        const decay = Math.exp(-st.shakeT * 5.5);
        sz = Math.sin(st.shakeT * (34 + k * 6)) * 0.09 * k * decay;
        sx = Math.sin(st.shakeT * (27 + k * 5)) * 0.04 * k * decay;
        hop = Math.abs(Math.sin(st.shakeT * 14)) * 0.07 * k * decay;
        if (decay < 0.01) st.shake = 0;
      }
      body.rotation.set(sx, 0, sz);
      body.position.y = floatY + hop;

      // open
      if (st.openT >= 0) {
        st.openT += dt;
        const p = Math.min(1, st.openT / 0.75);
        const e = reduced ? 1 : easeOutBack(p);
        hinge.rotation.x = -1.95 * e;
        hinge.position.y = H - 0.1 + Math.sin(Math.min(1, p) * Math.PI) * 0.22;
        const sq = st.openT < 0.12 ? 1 - st.openT * 0.7 : 1 + Math.sin(Math.min(1, (st.openT - 0.12) / 0.4) * Math.PI) * 0.05;
        base.scale.y = sq;
        base.position.y = (H * sq) / 2;
        const glow = Math.min(1, st.openT / 0.5);
        glowPlate.material.opacity = 0.85 * glow;
        innerLight.intensity = (5.5 + Math.sin(t * 3) * 0.6) * glow;
        beam.material.uniforms.uOpacity.value = glow * (0.85 + Math.sin(t * 2.1) * 0.15);
        beam.material.uniforms.uTime.value = t;
        beam.rotation.y = t * 0.2;
      }

      // particles
      for (let i = 0; i < COUNT; i += 1) {
        if (life[i] <= 0 && i >= AMBIENT) continue;
        if (i < AMBIENT) {
          life[i] += dt;
          if (life[i] > maxLife[i]) {
            seedAmbient(i);
            life[i] = 0;
          }
          pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
          const a = Math.sin((life[i] / maxLife[i]) * Math.PI) * 0.55;
          col[i * 3] = a;
          col[i * 3 + 1] = a * 0.82;
          col[i * 3 + 2] = a * 0.55;
        } else {
          life[i] -= dt;
          vel[i * 3 + 1] -= 1.1 * dt;
          vel[i * 3] *= 0.985;
          vel[i * 3 + 2] *= 0.985;
          pos[i * 3] += vel[i * 3] * dt;
          pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
          pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          const a = Math.max(0, life[i] / maxLife[i]);
          const tw = 0.6 + 0.4 * Math.sin(t * 20 + i);
          col[i * 3] = a * tw;
          col[i * 3 + 1] = a * 0.85 * tw;
          col[i * 3 + 2] = a * 0.55 * tw;
        }
      }
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.color.needsUpdate = true;

      renderer.render(scene, camera);
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    const onVis = () => {
      if (!document.hidden && visible && !raf) {
        clock.last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
      ro?.disconnect();
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      apiRef.current = null;
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach((m) => {
          Object.values(m).forEach((v) => v?.isTexture && v.dispose());
          m.dispose();
        });
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      el.remove();
    };
  }, [fallback, reduced]);

  if (fallback) {
    return (
      <button
        type="button"
        className={`lb3d lb3d--fallback is-${fbState} ${className}`}
        onClick={handleTap}
        aria-label="Gift box. Tap to open."
      >
        <img src="/assets/opening/gift-box-800.webp" alt="" />
        <span className="lb3d__fb-glow" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div className={`lb3d ${className}`} ref={hostRef}>
      <button type="button" className="sr-only" onClick={handleTap}>
        Tap the gift box
      </button>
    </div>
  );
});

export default LuckyBox3D;
