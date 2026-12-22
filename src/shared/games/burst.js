/** One burst of paper from both sides, drawn behind the text so the prize stays readable. */
export function burst(canvas, colors) {
  if (!canvas) return () => {};
  const g = canvas.getContext('2d');
  const d = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth; const h = canvas.clientHeight;
  canvas.width = w * d; canvas.height = h * d;
  g.scale(d, d);
  const N = Math.min(130, Math.round(48 + w / 14));
  const bits = Array.from({ length: N }, (_, i) => {
    const left = i % 2 === 0; const a = (left ? -0.95 : -Math.PI + 0.95) + (Math.random() - 0.5) * 0.9; const v = h * (0.75 + Math.random() * 0.95);
    return { x: left ? -10 : w + 10, y: h * 0.62, vx: Math.cos(a) * v * Math.min(1, w / 520 + 0.25), vy: Math.sin(a) * v, s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, c: colors[i % colors.length], k: i % 3, f: Math.random() * 6 };
  });
  let raf; let last = performance.now(); let life = 0;
  const step = (t) => {
    const dt = Math.min(0.04, (t - last) / 1000); last = t; life += dt;
    g.clearRect(0, 0, w, h);
    bits.forEach((b) => {
      b.vy += h * 1.25 * dt; b.vx *= Math.exp(-dt * 1.3); b.vy *= Math.exp(-dt * 0.9); b.x += b.vx * dt + Math.sin(life * 3 + b.f) * 0.5; b.y += b.vy * dt; b.r += b.vr * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(life * 5 + b.f)); g.globalAlpha = Math.max(0, Math.min(1, 2.7 - life)); g.fillStyle = b.c;
      if (b.k === 0) { g.beginPath(); g.arc(0, 0, b.s * 0.55, 0, 7); g.fill(); } else if (b.k === 1) g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); else { g.beginPath(); g.moveTo(-b.s * 0.8, 0); g.quadraticCurveTo(0, -b.s, b.s * 0.8, 0); g.lineWidth = b.s * 0.34; g.strokeStyle = b.c; g.stroke(); }
      g.restore();
    });
    if (life < 2.8) raf = requestAnimationFrame(step); else g.clearRect(0, 0, w, h);
  };
  raf = requestAnimationFrame(step);
  return () => { cancelAnimationFrame(raf); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); };
}
