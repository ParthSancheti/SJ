import { useRef, useState } from 'react';
import MIcon from '../icons.jsx';

/**
 * Care Box: a white first-aid tin with a green cross (CSS 3D).
 * Tap 3 times: the tin nudges a little more each time, then the lid hinges back and three
 * care items rise out. Calm motion; no flashes. Keyboard: Enter/Space on the tin.
 */
export default function CareBox({ taps = 3, onTap, onOpen, reduced }) {
  const [n, setN] = useState(0);
  const [state, setState] = useState('idle'); // idle | nudge | open
  const done = useRef(false);

  const tap = () => {
    if (done.current) return;
    const next = n + 1;
    setN(next);
    onTap?.(next);
    if (next >= taps || reduced) {
      done.current = true;
      setState('open');
      setTimeout(() => onOpen?.(), reduced ? 100 : 1100);
    } else {
      setState('idle');
      requestAnimationFrame(() => setState(`nudge${next}`));
    }
  };

  return (
    <div className="m-box">
      <button type="button" className={`m-box__tin is-${state}`} onClick={tap} aria-label={state === 'open' ? 'Care box opened' : `Care box. Tap ${taps - n} more time${taps - n === 1 ? '' : 's'} to open`}>
        <span className="m-box__scene" aria-hidden="true">
          <span className="m-box__items">
            <i><MIcon name="pulse" size={26} /></i>
            <i><MIcon name="truck" size={26} /></i>
            <i><MIcon name="thermo" size={26} /></i>
          </span>
          <span className="m-box__body">
            <span className="m-box__front"><span className="m-box__cross" /></span>
            <span className="m-box__side" />
            <span className="m-box__clasp" />
          </span>
          <span className="m-box__lid">
            <span className="m-box__lidtop" />
            <span className="m-box__lidfront" />
          </span>
          <span className="m-box__shadow" />
        </span>
      </button>
      <ol className="m-box__dots" aria-hidden="true">
        {Array.from({ length: taps }).map((_, i) => <li key={i} className={i < n ? 'is-on' : ''} />)}
      </ol>
    </div>
  );
}
