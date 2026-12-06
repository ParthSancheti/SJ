import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { IconButton } from './Button.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { haptic } from '../../lib/haptics.js';

/**
 * Accessible overlay built on native <dialog>.showModal():
 * focus trap, Esc to close and an inert page come from the platform.
 *
 * placement:
 *  'auto' → bottom sheet under 1024px, centred modal above
 *  'side' → bottom sheet under 1024px, right-hand drawer above
 * Mobile sheets have a 32px drag handle; swipe down to close.
 */
let lockCount = 0;
function lockScroll(locked) {
  if (locked.current) return;
  locked.current = true;
  lockCount += 1;
  document.documentElement.classList.add('has-overlay');
}
function unlockScroll(locked) {
  if (!locked.current) return;
  locked.current = false;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) document.documentElement.classList.remove('has-overlay');
}

export default function Sheet({
  open,
  onClose,
  title,
  hideTitle = false,
  placement = 'auto',
  size = 'md',
  className = '',
  children,
  footer,
}) {
  const { ui } = useApp();
  const ref = useRef(null);
  const panelRef = useRef(null);
  const returnFocus = useRef(null);
  const drag = useRef({ y: 0, active: false, id: null });
  const locked = useRef(false);
  const [closing, setClosing] = useState(false);
  const titleId = useId();

  // Open / close the native dialog
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus.current = document.activeElement;
      setClosing(false);
      dialog.showModal();
      // Land focus on the panel itself: screen readers announce the title,
      // and touch users don't see a focus ring on the close button.
      panelRef.current?.focus({ preventScroll: true });
      lockScroll(locked);
    } else if (!open && dialog.open) {
      dialog.close();
      setClosing(false);
      unlockScroll(locked);
    }
  }, [open]);

  const finishClose = useCallback(() => {
    const dialog = ref.current;
    if (dialog?.open) dialog.close();
    setClosing(false);
    unlockScroll(locked);
    const el = returnFocus.current;
    if (el && typeof el.focus === 'function' && document.contains(el)) el.focus({ preventScroll: true });
    onClose?.();
  }, [onClose]);

  const requestClose = useCallback(() => {
    haptic('light');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      finishClose();
      return;
    }
    setClosing(true);
  }, [finishClose]);

  // Clean up the scroll lock if unmounted while open
  useEffect(
    () => () => {
      unlockScroll(locked);
    },
    [],
  );

  const onCancel = (e) => {
    e.preventDefault();
    requestClose();
  };

  const onBackdropClick = (e) => {
    if (e.target === ref.current) requestClose();
  };

  const onAnimationEnd = (e) => {
    if (closing && e.target === panelRef.current) finishClose();
  };

  // Swipe-down to close (mobile; disabled on full-screen product view above 1024px)
  const onPointerDown = (e) => {
    if (window.matchMedia('(min-width: 1024px)').matches) return;
    if (e.target.closest('button, a')) return;
    drag.current = { y: e.clientY, active: true, id: e.pointerId, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current.active || e.pointerId !== drag.current.id) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    drag.current.dy = dy;
    if (panelRef.current) panelRef.current.style.transform = `translateY(${dy}px)`;
  };
  const onPointerUp = (e) => {
    if (!drag.current.active || e.pointerId !== drag.current.id) return;
    const { dy } = drag.current;
    drag.current.active = false;
    if (panelRef.current) panelRef.current.style.transform = '';
    if (dy > 110) requestClose();
  };

  return (
    <dialog
      ref={ref}
      className={`sheet sheet--${placement} sheet--${size} ${closing ? 'is-closing' : ''} ${className}`}
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClick={onBackdropClick}
    >
      <div
        ref={panelRef}
        className="sheet__panel"
        tabIndex={-1}
        onAnimationEnd={onAnimationEnd}
      >
        <div
          className="sheet__head"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className="sheet__handle" aria-hidden="true" />
          <h2 id={titleId} className={`sheet__title ${hideTitle ? 'visually-hidden' : ''}`}>
            {title}
          </h2>
          <IconButton icon="close" label={ui.a11y.close} onClick={requestClose} className="sheet__close" />
        </div>
        <div className="sheet__body">{open || closing ? children : null}</div>
        {footer && (open || closing) ? <div className="sheet__foot">{footer}</div> : null}
      </div>
    </dialog>
  );
}
