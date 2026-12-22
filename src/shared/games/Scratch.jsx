import { useEffect, useRef, useState } from 'react';
import ScratchSurface from '../../components/ui/ScratchSurface.jsx';

/** Scratch Card on the shared scratch engine. Each shop brings its own foil and scratcher. */
export default function Scratch({ look, getGift, onWin, snd, scratch }) {
  const [gift, setGift] = useState(null);
  const timer = useRef(0);
  useEffect(() => {
    let on = true;
    getGift().then((g) => on && setGift(g));
    return () => { on = false; clearTimeout(timer.current); };
  }, [getGift]);
  return (
    <div className="gt-scratch">
      <ScratchSurface
        className="gt-scratch__card" paintFoil={scratch.paintFoil} coin={scratch.coin} hint={scratch.hint} revealLabel={scratch.skip ?? 'Ek tap mein kholo'}
        flakeColors={scratch.flakes ?? look.flakes} aspect={scratch.aspect ?? 0.92} threshold={0.46} disabled={!gift}
        onStart={() => snd.unlock()} onStroke={(v) => snd.scratch(v)}
        onReveal={() => { snd.shimmer(1); snd.buzz([14, 30, 18]); timer.current = setTimeout(() => gift && onWin(gift), 1100); }}
      >
        {gift ? <div className="gt-scratch__prize"><img src={gift.reward.art} alt="" /><strong>{gift.reward.big}</strong><span>{gift.reward.small}</span></div> : null}
      </ScratchSurface>
    </div>
  );
}
