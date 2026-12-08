import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';
import { submitLuckyBoxEntry, validateAll, validateField } from '../../lib/luckyBox.js';

const blank = (fields) => Object.fromEntries(fields.map((f) => [f.name, '']));

function formatReceiptTime(iso) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Shared Lucky Draw registration form & locked session receipt body.
 * Reused inside both LuckyBoxModal and the full-screen DrawTheaterModal.
 */
export function LuckyDrawFormBody({
  active = true,
  unlockedLabel = '',
  onDoneClose,
  onReplay,
}) {
  const { store, ui, drawTemplate, drawReceipt, setDrawReceipt, close, navigateToSection } = useApp();
  const m = store.luckyBoxModule;
  const dt = store.drawTemplates;
  const fid = useId();
  const sumRef = useRef(null);
  const doneRef = useRef(null);

  const seriesPrefix = dt?.seriesPrefix ?? 'SJ-DIA-';
  const seriesDigits = dt?.seriesDigits ?? 6;
  const minBillAmount = m?.minBillAmount ?? 25000;
  const exampleInvoice = `${seriesPrefix}${'0'.repeat(Math.max(0, seriesDigits - 3))}123`;

  const fields = useMemo(() => {
    const base = m?.fields ?? [];
    const out = [];
    const hasEmail = base.some((f) => f.name === 'email');

    for (const f of base) {
      if (f.name === 'invoiceNumber') {
        out.push({
          ...f,
          maxLength: seriesPrefix.length + seriesDigits,
          hint: `Example: ${exampleInvoice} (${seriesPrefix} + ${seriesDigits} digits)`,
          errorMessage: `Enter invoice number starting with ${seriesPrefix} and ${seriesDigits} digits (e.g. ${exampleInvoice}).`,
        });
      } else if (f.name === 'billAmount') {
        out.push({
          ...f,
          min: minBillAmount,
          errorMessage: `Bill amount must be ₹${new Intl.NumberFormat('en-IN').format(minBillAmount)} or more (1 coupon per invoice).`,
        });
      } else {
        out.push(f);
      }
      if (f.name === 'mobileNumber' && !hasEmail) {
        out.push({
          name: 'email',
          label: dt?.emailLabel ?? 'Email (optional)',
          type: 'email',
          inputMode: 'email',
          required: false,
          maxLength: 120,
          autocomplete: 'email',
          errorMessage: 'Enter a valid email address or leave this blank.',
        });
      }
    }
    return out;
  }, [m?.fields, dt?.emailLabel, seriesPrefix, seriesDigits, exampleInvoice, minBillAmount]);

  const [values, setValues] = useState(() => blank(fields));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle');
  const [summary, setSummary] = useState(false);
  const f = ui.luckyBoxForm;

  const isLocked = Boolean(drawReceipt);

  useEffect(() => {
    if (active && isLocked) {
      doneRef.current?.focus();
    }
  }, [active, isLocked]);

  useEffect(() => {
    if (status === 'done') doneRef.current?.focus();
  }, [status]);

  if (!m?.enabled) return null;

  const valConfig = { seriesPrefix, seriesDigits, minBillAmount };

  const check = (field, v) =>
    setErrors((prev) => {
      const next = { ...prev };
      if (validateField(field, v, valConfig)) delete next[field.name];
      else next[field.name] = field.errorMessage;
      return next;
    });

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'submitting' || isLocked) return;

    const found = validateAll(fields, values, valConfig);
    setErrors(found);
    setTouched(Object.fromEntries(fields.map((x) => [x.name, true])));
    if (Object.keys(found).length) {
      setSummary(true);
      requestAnimationFrame(() => sumRef.current?.focus());
      return;
    }

    setSummary(false);
    setStatus('submitting');
    try {
      const receipt = await submitLuckyBoxEntry({
        storeCode: store.tenantMeta.storeCode,
        template: drawTemplate,
        ...values,
      });
      haptic('success');
      setValues(blank(fields));
      setTouched({});
      setErrors({});
      setDrawReceipt(receipt);
      setStatus('done');
    } catch {
      setStatus('failed');
    }
  };

  const finishClose = () => {
    if (onDoneClose) onDoneClose();
    else close();
  };

  if (isLocked) {
    return (
      <div className="lm-done" role="status" tabIndex={-1} ref={doneRef}>
        <span className="lm-done__seal" aria-hidden="true">
          <Icon name="check" size={30} />
        </span>
        <span className="pill pill--soft">Demo entry · no bill sent</span>
        <p className="lm-done__title">Demo receipt saved</p>
        <p>Show your original invoice at the showroom to verify eligibility for a coupon.</p>
        <p className="lm-done__meta">
          Preview saved · {formatReceiptTime(drawReceipt.submittedAt)}
        </p>
        <Button onClick={() => { finishClose(); navigateToSection('visit'); }} variant="accent">
          Showroom par redeem kaise karein
        </Button>
        <Button onClick={finishClose} variant="outline">
          {f.done}
        </Button>
      </div>
    );
  }

  const count = Object.keys(errors).length;
  return (
    <form className="lm-form" onSubmit={submit} noValidate>
      {unlockedLabel ? (
        <div className="lm-form__banner">
          <strong>{unlockedLabel}</strong>
          <span>Just 1 step away — register bill details to lock your entry.</span>
        </div>
      ) : null}
      <p className="lm-form__sub">{m.subtitle} · Demo preview saved locally.</p>
      {summary && count ? (
        <div className="lm-form__summary" role="alert" tabIndex={-1} ref={sumRef}>
          {fill(f.errorSummary, { count })}
        </div>
      ) : null}
      {fields.map((field) => {
        const id = `${fid}-${field.name}`;
        const err = touched[field.name] ? errors[field.name] : null;
        const described = [field.hint ? `${id}-h` : null, err ? `${id}-e` : null].filter(Boolean).join(' ') || undefined;
        return (
          <div key={field.name} className={`field ${err ? 'has-error' : ''}`}>
            <label htmlFor={id}>{field.label}</label>
            <input
              id={id}
              type={field.type === 'number' ? 'text' : field.type}
              inputMode={field.inputMode}
              autoComplete={field.autocomplete ?? 'off'}
              maxLength={field.maxLength}
              required={field.required}
              placeholder={field.name === 'invoiceNumber' ? exampleInvoice : undefined}
              value={values[field.name] ?? ''}
              onChange={(e) => {
                const v = e.target.value;
                setValues((p) => ({ ...p, [field.name]: v }));
                if (touched[field.name]) check(field, v);
              }}
              onBlur={() => {
                setTouched((p) => ({ ...p, [field.name]: true }));
                check(field, values[field.name]);
              }}
              aria-invalid={err ? 'true' : 'false'}
              aria-describedby={described}
            />
            {field.hint ? (
              <p id={`${id}-h`} className="field__hint">
                {field.hint}
              </p>
            ) : null}
            {err ? (
              <p id={`${id}-e`} className="field__error">
                {err}
              </p>
            ) : null}
          </div>
        );
      })}
      {status === 'failed' ? (
        <p className="field__error" role="alert">
          {f.failed}
        </p>
      ) : null}
      <Button type="submit" variant="accent" className="w-full" disabled={status === 'submitting'}>
        {status === 'submitting' ? f.submitting : m.submitLabel}
      </Button>
      {onReplay ? (
        <button type="button" className="btn btn--outline btn--sm w-full" onClick={onReplay}>
          Back to draw experience
        </button>
      ) : null}
      <p className="lm-form__terms">{m.termsNote}</p>
    </form>
  );
}

/**
 * Lucky Draw modal dialog wrapper.
 */
export default function LuckyBoxModal() {
  const { store, overlay, close } = useApp();
  const m = store.luckyBoxModule;
  const open = overlay.name === 'luckyBox';
  if (!m?.enabled) return null;

  return (
    <Modal open={open} onClose={close} title={m.title} className="lucky-modal">
      <LuckyDrawFormBody active={open} onDoneClose={close} />
    </Modal>
  );
}
