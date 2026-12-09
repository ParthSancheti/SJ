import ScratchSurface from '../components/ui/ScratchSurface.jsx';
import { sfx, buzz } from '../lib/sfx.js';
import '../styles/scratch.css';

/**
 * Jewellery 24K-foil scratch card on the shared ScratchSurface engine.
 * Brushed gold foil with SJ monogram, gold-coin cursor, gold flakes, foil "singing" while scratching,
 * dissolve-from-finger reveal. Sounds come from the jewellery sound kit (mutable in the studio).
 */

function paintGoldFoil(g, w, h) {
  const lg = g.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, '#A9772F');
  lg.addColorStop(0.22, '#F3DFA9');
  lg.addColorStop(0.42, '#D4A85A');
  lg.addColorStop(0.62, '#F8E7BC');
  lg.addColorStop(0.82, '#B98A3E');
  lg.addColorStop(1, '#E9CB86');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);
  // brushed lines
  g.globalAlpha = 0.14;
  for (let i = -h; i < w; i += 3) {
    g.strokeStyle = Math.random() > 0.5 ? '#FFF7DE' : '#7A4F17';
    g.lineWidth = Math.random() * 0.9;
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + h * 0.6, h);
    g.stroke();
  }
  g.globalAlpha = 1;
  // monogram lattice
  const display = getComputedStyle(document.documentElement).getPropertyValue('--go-font-display') || 'Georgia, serif';
  const body = getComputedStyle(document.documentElement).getPropertyValue('--go-font-body') || 'system-ui, sans-serif';
  g.globalAlpha = 0.09;
  g.fillStyle = '#5A3510';
  g.font = `600 13px ${display}`;
  for (let y = 14; y < h; y += 30) {
    for (let x = (y / 30) % 2 ? 0 : 22; x < w; x += 44) g.fillText('SJ', x, y);
  }
  g.globalAlpha = 1;
  // embossed centre plate
  const pw = Math.min(w * 0.7, 280);
  const ph = Math.min(h * 0.34, 74);
  const px = (w - pw) / 2;
  const py = h * 0.36 - ph / 2;
  g.fillStyle = 'rgba(255,248,226,0.28)';
  g.beginPath();
  g.roundRect(px, py, pw, ph, ph / 2);
  g.fill();
  g.strokeStyle = 'rgba(120,80,25,0.35)';
  g.lineWidth = 1;
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fs = Math.round(Math.min(w * 0.068, 24));
  g.font = `800 ${fs}px ${body}`;
  g.fillStyle = 'rgba(255,248,226,0.9)';
  g.fillText('GHISIYE · JEETIYE', w / 2 + 1, py + ph / 2 + 1);
  g.fillStyle = 'rgba(92,56,14,0.85)';
  g.fillText('GHISIYE · JEETIYE', w / 2, py + ph / 2);
  // bevel
  g.strokeStyle = 'rgba(255,246,214,0.75)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, w - 2, h - 2);
}

export function GoldCoin() {
  return (
    <svg viewBox="0 0 56 56">
      <defs>
        <radialGradient id="gc" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#FFF6D6" />
          <stop offset="0.45" stopColor="#E7C27C" />
          <stop offset="1" stopColor="#8A5A1F" />
        </radialGradient>
      </defs>
      <circle cx="28" cy="28" r="25" fill="url(#gc)" stroke="#7A4A16" strokeWidth="1.5" />
      <circle cx="28" cy="28" r="19" fill="none" stroke="#FFF3CF" strokeOpacity="0.7" strokeWidth="1.2" strokeDasharray="2 3" />
      <text x="28" y="33" textAnchor="middle" fontSize="15" fontWeight="700" fill="#5A3510" fontFamily="Georgia, serif">SJ</text>
    </svg>
  );
}

export default function ScratchCard({ children, onStart, onReveal, threshold = 0.48, disabled = false }) {
  return (
    <ScratchSurface
      className="scr--gold"
      paintFoil={paintGoldFoil}
      threshold={threshold}
      coin={<GoldCoin />}
      hint="Sikke se ghisiye"
      revealLabel="Ek tap mein kholiye"
      flakeColors={['#F3DFA9', '#D4A85A', '#FFF6DC', '#B98A3E', '#E9CB86']}
      disabled={disabled}
      onStart={() => {
        sfx.unlock();
        onStart?.();
      }}
      onStroke={(speed) => sfx.scratch(speed)}
      onReveal={() => {
        sfx.shimmer(1);
        buzz([14, 30, 18]);
        onReveal?.();
      }}
    >
      {children}
    </ScratchSurface>
  );
}
