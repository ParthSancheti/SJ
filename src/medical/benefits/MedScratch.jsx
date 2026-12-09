import ScratchSurface from '../../components/ui/ScratchSurface.jsx';
import '../../styles/scratch.css';

/** Medical privilege card: matte silver foil with a soft plus pattern, on the shared scratch engine. */
function paintSilverFoil(g, w, h) {
  const lg = g.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, '#C3CACE');
  lg.addColorStop(0.35, '#E9EDEF');
  lg.addColorStop(0.6, '#D3D9DC');
  lg.addColorStop(1, '#B7BFC4');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(60,74,80,0.13)';
  for (let y = 16; y < h; y += 28) {
    for (let x = (y / 28) % 2 ? 8 : 22; x < w; x += 28) {
      g.beginPath();
      g.roundRect(x - 5, y - 1.5, 10, 3, 1.5);
      g.roundRect(x - 1.5, y - 5, 3, 10, 1.5);
      g.fill();
    }
  }
  const font = getComputedStyle(document.querySelector('.m-app') ?? document.body).getPropertyValue('--m-font') || 'sans-serif';
  const pw = Math.min(w * 0.68, 260);
  const ph = Math.min(h * 0.3, 64);
  const px = (w - pw) / 2;
  const py = h * 0.38 - ph / 2;
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.roundRect(px, py, pw, ph, ph / 2);
  g.fill();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#26343A';
  g.font = `800 ${Math.round(Math.min(w * 0.058, 20))}px ${font}`;
  g.fillText('Scratch for your benefit', w / 2, py + ph / 2);
}

export function CareCoin() {
  return (
    <svg viewBox="0 0 56 56">
      <defs>
        <radialGradient id="cc" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor="#D9E0E3" />
          <stop offset="1" stopColor="#7D898F" />
        </radialGradient>
      </defs>
      <circle cx="28" cy="28" r="25" fill="url(#cc)" stroke="#5D6A70" strokeWidth="1.5" />
      <path d="M24 17h8v7h7v8h-7v7h-8v-7h-7v-8h7z" fill="#1A8A4D" />
    </svg>
  );
}

export default function MedScratch({ children, onStart, onReveal, onScratch, threshold = 0.45, disabled }) {
  return (
    <ScratchSurface
      className="scr--med"
      paintFoil={paintSilverFoil}
      threshold={threshold}
      aspect={1.6}
      coin={<CareCoin />}
      hint="Coin se scratch kijiye"
      revealLabel="Show without scratching"
      flakeColors={['#DDE3E6', '#B7BFC4', '#FFFFFF', '#9AA6AB']}
      disabled={disabled}
      onStart={onStart}
      onStroke={() => onScratch?.()}
      onReveal={onReveal}
    >
      {children}
    </ScratchSurface>
  );
}
