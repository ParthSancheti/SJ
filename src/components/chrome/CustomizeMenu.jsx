import { useEffect, useId, useRef, useState } from 'react';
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
            <p className="customize-menu__heading">Layout View</p>
            <div className="customize-menu__seg" role="group" aria-label="Page layout">
              <button
                type="button"
                className={`customize-menu__pill ${mode === 'spotlight' ? 'is-on' : ''}`}
                aria-pressed={mode === 'spotlight'}
                onClick={() => {
                  haptic('light');
                  setMode('spotlight');
                  setOpen(false);
                }}
              >
                Launch Spotlight
              </button>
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
                Full Details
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
                  <>
                    <button
                      type="button"
                      className={`customize-menu__pill ${stage === 'invite' ? 'is-on' : ''}`}
                      onClick={() => {
                        haptic('light');
                        setStage('invite');
                        setOpen(false);
                      }}
                    >
                      Invite
                    </button>
                    <button
                      type="button"
                      className={`customize-menu__pill ${stage === 'opening' ? 'is-on' : ''}`}
                      onClick={() => {
                        haptic('light');
                        setStage('opening');
                        setOpen(false);
                      }}
                    >
                      Opening
                    </button>
                  </>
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

          {allowStagePreview && (
            <label className="customize-menu__group customize-menu__draw">
              <span className="customize-menu__heading">Opening draw</span>
              <select value={drawTemplate} onChange={(event) => setDrawTemplate(event.target.value)}>
                <option value="box">Gift Box</option>
                <option value="wheel">Spin Wheel</option>
                <option value="scratch">Scratch Card</option>
              </select>
            </label>
          )}
        </div>
      ) : null}
    </div>
  );
}
