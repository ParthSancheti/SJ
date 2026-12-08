import { haptic } from '../../lib/haptics.js';

/**
 * Floating view/stage switcher pill below header:
 * - Spotlight / Details view toggle (cross-theme compatible)
 * - Offers showcase toggle (when allowOffersControl is true)
 * - Invite / Opening preview stage switch (for stakeholder testing)
 */
export default function ModeDock({
  mode = 'spotlight',
  onModeChange,
  offersVisible = true,
  onOffersChange,
  allowOffersControl = true,
  stage = 'invite',
  onStageChange,
  allowStagePreview = false,
}) {
  return (
    <div className="mode-dock-wrap">
      <nav className="mode-dock" aria-label="View and preview controls">
        <div className="mode-dock__seg" role="group" aria-label="Page view">
          <button
            type="button"
            className={`mode-dock__btn ${mode === 'spotlight' ? 'is-active' : ''}`}
            aria-pressed={mode === 'spotlight'}
            onClick={() => {
              if (mode === 'spotlight') return;
              haptic('light');
              onModeChange?.('spotlight');
            }}
          >
            Launch Spotlight
          </button>
          <button
            type="button"
            className={`mode-dock__btn ${mode === 'details' ? 'is-active' : ''}`}
            aria-pressed={mode === 'details'}
            onClick={() => {
              if (mode === 'details') return;
              haptic('light');
              onModeChange?.('details');
            }}
          >
            Full Details
          </button>
        </div>

        {allowOffersControl ? (
          <button
            type="button"
            className={`mode-dock__switch ${offersVisible ? 'is-on' : ''}`}
            aria-pressed={offersVisible}
            onClick={() => {
              haptic('light');
              onOffersChange?.(!offersVisible);
            }}
          >
            <span className="mode-dock__switch-dot" aria-hidden="true" />
            <span>Offers</span>
          </button>
        ) : null}

        {allowStagePreview ? (
          <div className="mode-dock__stage" role="group" aria-label="Invite / Opening preview">
            <span className="mode-dock__stage-label">Preview</span>
            <button
              type="button"
              className={`mode-dock__stage-btn ${stage === 'invite' ? 'is-on' : ''}`}
              aria-pressed={stage === 'invite'}
              onClick={() => {
                if (stage === 'invite') return;
                haptic('light');
                onStageChange?.('invite');
              }}
            >
              Invite
            </button>
            <button
              type="button"
              className={`mode-dock__stage-btn ${stage === 'opening' ? 'is-on' : ''}`}
              aria-pressed={stage === 'opening'}
              onClick={() => {
                if (stage === 'opening') return;
                haptic('light');
                onStageChange?.('opening');
              }}
            >
              Opening
            </button>
          </div>
        ) : null}
      </nav>
    </div>
  );
}
