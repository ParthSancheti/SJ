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

/**
 * QR for canonical store page (https://retobiz.in/S002): strictly black on white with a
 * four-module quiet zone, copy link, native share, optional static inviteDownload, and Retobiz credit.
 */
export default function ShareQRModal() {
  const { store, ui, overlay, close } = useApp();
  const open = overlay.name === 'share';
  const sm = store.shareModal;
  const qrTarget = sm.qrValue || store.tenantMeta.shareUrl;
  const inviteDownload = store.specialEdition?.inviteDownload;
  const creditLabel = store.specialEdition?.credit ?? sm.poweredByLabel;

  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    import('qrcode')
      .then(({ default: QR }) =>
        QR.toString(qrTarget, {
          type: 'svg',
          margin: 4,
          errorCorrectionLevel: 'M',
          color: { dark: '#000000', light: '#FFFFFF' },
        }),
      )
      .then((s) => live && setSvg(s))
      .catch(() => setSvg(''));
    return () => {
      live = false;
    };
  }, [open, qrTarget]);

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <Modal open={open} onClose={close} title={sm.title} className="share">
      <p className="share__body">{sm.body}</p>
      <div className="share__qr share__qr--print" role="img" aria-label={fill(ui.share.qrAlt, { url: qrTarget })} dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="share__url">{qrTarget.replace(/^https?:\/\//, '')}</p>
      <div className="share__actions">
        <Button
          variant="outline"
          icon={copied ? 'check' : 'copy'}
          onClick={async () => {
            const ok = await copy(qrTarget);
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
            onClick={() => navigator.share({ title: store.tenantMeta.brandName, text: sm.body, url: qrTarget }).catch(() => {})}
          >
            {ui.share.native}
          </Button>
        ) : null}
        {inviteDownload ? (
          <Button href={inviteDownload} external variant="outline" icon="arrowDown" download>
            Invite Download
          </Button>
        ) : null}
      </div>
      <p className="share__credit">{creditLabel}</p>
    </Modal>
  );
}
