import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { haptic } from '../../lib/haptics.js';

/**
 * One rounded pill button for links, router navigation and actions.
 * Tactile spring press + haptic pulse on click.
 */
export default function Button({
  to,
  state,
  href,
  onClick,
  external = false,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'start',
  className = '',
  children,
  type = 'button',
  ...rest
}) {
  const cls = `btn btn--${variant} btn--${size} ${className}`;
  const content = (
    <>
      {icon && iconPosition === 'start' ? <Icon name={icon} size={20} /> : null}
      <span className="btn__label">{children}</span>
      {icon && iconPosition === 'end' ? <Icon name={icon} size={20} /> : null}
    </>
  );

  const handleClick = (e) => {
    haptic('light');
    onClick?.(e);
  };

  if (to) {
    return (
      <Link to={to} state={state} className={cls} onClick={handleClick} {...rest}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a
        href={href}
        className={cls}
        onClick={handleClick}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...rest}
      >
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={cls} onClick={handleClick} {...rest}>
      {content}
    </button>
  );
}

/** Round icon-only button with a required accessible name and tactile haptic press. */
export function IconButton({ icon, label, onClick, className = '', filled = false, ...rest }) {
  return (
    <button
      type="button"
      className={`icon-btn ${className}`}
      aria-label={label}
      onClick={(e) => {
        haptic('light');
        onClick?.(e);
      }}
      {...rest}
    >
      <Icon name={icon} size={22} filled={filled} />
    </button>
  );
}
