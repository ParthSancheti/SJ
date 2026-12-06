/**
 * A transparent jewellery cut-out (800w + 400w WebP).
 * Decorative copies (floating pieces) pass decorative so screen readers skip them.
 */
export default function Cutout({ image, sizes = '(min-width: 1024px) 360px, 50vw', className = '', decorative = false, eager = false }) {
  if (!image) return null;
  return (
    <img
      src={image.src}
      srcSet={`${image.srcSmall} 400w, ${image.src} 800w`}
      sizes={sizes}
      alt={decorative ? '' : image.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable="false"
      className={`cutout ${className}`}
    />
  );
}
