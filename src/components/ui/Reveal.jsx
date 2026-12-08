import { useEffect, useRef, useState } from 'react';

/**
 * Scroll-triggered Apple-style spring reveal wrapper.
 * Ensures elements reveal smoothly as they enter or pass into view and never stay stuck hidden.
 */
export default function Reveal({ as: Tag = 'div', delay = 0, variant = 'rise', className = '', children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }
    const check = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98) {
        setShown(true);
        return true;
      }
      return false;
    };
    if (check()) return undefined;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight + 120) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: '140px 0px 40px 0px', threshold: 0 },
    );
    io.observe(el);

    let timer = 0;
    const onScrollOrResize = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        if (check()) {
          io.disconnect();
          window.removeEventListener('scroll', onScrollOrResize);
          window.removeEventListener('resize', onScrollOrResize);
        }
      }, 160);
    };
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (timer) window.clearTimeout(timer);
      io.disconnect();
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal reveal--${variant} ${shown ? 'is-visible' : ''} ${className}`}
      style={delay ? { '--reveal-delay': `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}
