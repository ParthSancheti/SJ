import Icon from './Icon.jsx';

/**
 * One button for links and actions.
 * variant: 'primary' (accent fill) | 'ghost' (hairline) | 'quiet' (text) | 'glass'
 * size:    'md' (48px) | 'sm' (44px, still a full tap target)
 * Pass href for a link, onClick for an action. External links open in a new tab.
 */
export default function Button({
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

  if (href) {
    return (
      <a
        href={href}
        className={cls}
        onClick={onClick}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...rest}
      >
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={cls} onClick={onClick} {...rest}>
      {content}
    </button>
  );
}

/** Square icon-only button with a required accessible name. */
export function IconButton({ icon, label, onClick, className = '', filled = false, ...rest }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} onClick={onClick} {...rest}>
      <Icon name={icon} size={22} filled={filled} />
    </button>
  );
}
