import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

/** QR for the store page (/S002), copy link, native share. Credits Retobiz once. */
export default function ShareQRModal() {
  const { store, ui, overlay, close } = useApp();
  const open = overlay.name === 'share';
  const sm = store.shareModal;
  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#000';
    import('qrcode')
      .then(({ default: QR }) => QR.toString(sm.qrValue, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: ink, light: '#00000000' } }))
      .then((s) => live && setSvg(s))
      .catch(() => setSvg(''));
    return () => {
      live = false;
    };
  }, [open, sm.qrValue]);

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <Modal open={open} onClose={close} title={sm.title} className="share">
      <p className="share__body">{sm.body}</p>
      <div className="share__qr" role="img" aria-label={fill(ui.share.qrAlt, { url: sm.qrValue })} dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="share__url">{sm.qrValue.replace(/^https?:\/\//, '')}</p>
      <div className="share__actions">
        <Button
          variant="outline"
          icon={copied ? 'check' : 'copy'}
          onClick={async () => {
            const ok = await copy(sm.qrValue);
            if (ok) haptic('success');
            setCopied(ok);
          }}
        >
          <span aria-live="polite">{copied ? sm.copiedLabel : sm.copyLabel}</span>
        </Button>
        {canShare ? (
          <Button
            variant="accent"
            icon="share"
            onClick={() => navigator.share({ title: store.tenantMeta.brandName, text: sm.body, url: sm.qrValue }).catch(() => {})}
          >
            {ui.share.native}
          </Button>
        ) : null}
      </div>
      <p className="share__credit">{sm.poweredByLabel}</p>
    </Modal>
  );
}
