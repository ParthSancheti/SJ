import { useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import Icon from '../ui/Icon.jsx';
import { GAMES } from '../../opening/giftState.jsx';
import { art } from '../../shared/games/meta.js';
import { haptic } from '../../lib/haptics.js';
import { VERTICALS } from '../../shared/verticals.js';
import { prefetchVertical, useSwitchVertical } from '../../shared/useSwitchVertical.js';

/**
 * Compact 3-dot customize drawer in the top header holding layout mode,
 * stage preview (Invite / Opening), offers visibility, and quick Draw/Share triggers
 * so the main page stays uncluttered on mobile.
 */
export default function CustomizeMenu() {
  const {
    store,
    theme,
    setTheme,
    mode,
    setMode,
    stage,
    setStage,
    offersVisible,
    setOffersVisible,
    allowOffersControl,
    allowStagePreview,
    drawTemplate,
    setDrawTemplate,
  } = useApp();
  const [open, setOpen] = useState(false);
  const switchTo = useSwitchVertical();
  const wrapRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="customize-menu" ref={wrapRef}>
      <button
        type="button"
        className="icon-pill customize-menu__btn"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Website settings"
        onClick={() => {
          haptic('light');
          setOpen((v) => !v);
        }}
      >
        <span className="customize-menu__dots" aria-hidden="true"><i /><i /><i /></span>
      </button>

      {open ? (
        <div id={menuId} className="customize-menu__pop" role="region" aria-label="Customize website options">
          <div className="customize-menu__group">
            <p className="customize-menu__heading">Business</p>
            <div className="customize-menu__biz" role="group" aria-label="Choose business">
              {VERTICALS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={v.id === 'jewellery' ? 'is-on' : ''}
                  aria-pressed={v.id === 'jewellery'}
                  onPointerEnter={() => prefetchVertical(v.id)}
                  onClick={() => {
                    haptic('light');
                    setOpen(false);
                    if (v.id !== 'jewellery') switchTo(v.id);
                  }}
                >
                  <img src={v.thumb} alt="" width="72" height="62" loading="lazy" />{v.name}
                </button>
              ))}
              <button type="button" onClick={() => { haptic('light'); setOpen(false); switchTo(null); }}>
                <span className="customize-menu__home"><Icon name="store" size={26} /></span>Home
              </button>
            </div>
          </div>

          <div className="customize-menu__group">
            <p className="customize-menu__heading">Showroom view</p>
            <div className="customize-menu__row" role="group" aria-label="Page layout">
              {(allowStagePreview ? [['opening', 'Grand Opening']] : [['spotlight', 'Spotlight']]).map(([value, label]) => {
                const active = mode === 'spotlight' && (value === 'spotlight' || stage === value);
                return (
                  <button
                    key={value}
                    type="button"
                    className={`customize-menu__pill ${active ? 'is-on' : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      haptic('light');
                      if (value === 'spotlight') setMode('spotlight');
                      else setStage(value);
                      setOpen(false);
                    }}
                  >{label}</button>
                );
              })}
              <button
                type="button"
                className={`customize-menu__pill ${mode === 'details' ? 'is-on' : ''}`}
                aria-pressed={mode === 'details'}
                onClick={() => {
                  haptic('light');
                  setMode('details');
                  setOpen(false);
                }}
              >
                Normal Showroom
              </button>
            </div>
          </div>

          <div className="customize-menu__group">
            <p className="customize-menu__heading">Theme</p>
            <div className="customize-menu__themes" role="radiogroup" aria-label="Choose theme">
              {store.themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={t.id === theme}
                  className={`customize-menu__theme ${t.id === theme ? 'is-on' : ''}`}
                  onClick={() => {
                    haptic('medium');
                    setTheme(t.id);
                    setOpen(false);
                  }}
                >
                  <span className="swatch" style={{ '--a': t.swatch[0], '--b': t.swatch[1] }} aria-hidden="true" />
                  <span>{t.name}</span>
                </button>
              ))}
            </div>
          </div>

          {allowStagePreview || allowOffersControl ? (
            <div className="customize-menu__group">
              <p className="customize-menu__heading">Showroom Controls</p>
              <div className="customize-menu__row">
                {allowStagePreview ? (
                  <button
                    type="button"
                    className={`customize-menu__pill ${mode === 'spotlight' && stage === 'invite' ? 'is-on' : ''}`}
                    aria-pressed={mode === 'spotlight' && stage === 'invite'}
                    onClick={() => {
                      haptic('light');
                      setStage(mode === 'spotlight' && stage === 'invite' ? 'opening' : 'invite');
                      setOpen(false);
                    }}
                  >
                    Invite preview
                  </button>
                ) : null}
                {allowOffersControl ? (
                  <button
                    type="button"
                    className={`customize-menu__pill ${offersVisible ? 'is-on' : ''}`}
                    aria-pressed={offersVisible}
                    onClick={() => {
                      haptic('light');
                      setOffersVisible(!offersVisible);
                    }}
                  >
                    Offers: {offersVisible ? 'On' : 'Off'}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {store.drawTemplates ? (
            <div className="customize-menu__group customize-menu__draw">
              <p className="customize-menu__heading">Gift game</p>
              <div className="customize-menu__games" role="radiogroup" aria-label="Gift game">
                {GAMES.filter((g) => store.drawTemplates.options.includes(g.id)).map((g) => (
                  <button key={g.id} type="button" role="radio" aria-checked={drawTemplate === g.id} className={drawTemplate === g.id ? 'is-on' : ''} onClick={() => { haptic('light'); setDrawTemplate(g.id); }}>
                    <img src={art(theme, `t-${g.id}`)} alt="" width="56" height="56" /><span>{g.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
