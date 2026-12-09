import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { haptic } from '../../lib/haptics.js';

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
  const navigate = useNavigate();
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
            <div className="customize-menu__row" role="group" aria-label="Choose business">
              <button type="button" className="customize-menu__pill is-on" aria-pressed="true">
                Jewellery
              </button>
              <button
                type="button"
                className="customize-menu__pill"
                aria-pressed="false"
                onClick={() => {
                  haptic('light');
                  setOpen(false);
                  navigate('/medical');
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
              >
                Medical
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
            <label className="customize-menu__group customize-menu__draw">
              <span className="customize-menu__heading">Active gift game (1 of 3)</span>
              <select
                aria-label="Active gift game"
                value={drawTemplate}
                onChange={(event) => {
                  haptic('light');
                  setDrawTemplate(event.target.value);
                }}
              >
                <option value="box">Lucky Box (3D)</option>
                <option value="wheel">Spin Wheel</option>
                <option value="scratch">Scratch Card</option>
              </select>
            </label>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
