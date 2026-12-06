import Sheet from './Sheet.jsx';

/**
 * Compact dialog: bottom sheet on mobile, centred card on desktop.
 * Used for Lucky Box and Share; Quick View uses a large Sheet,
 * the Shortlist uses a side Sheet.
 */
export default function Modal({ size = 'sm', ...props }) {
  return <Sheet placement="auto" size={size} {...props} />;
}
