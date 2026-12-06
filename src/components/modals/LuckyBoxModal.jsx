import { useEffect, useId, useRef, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';
import { submitLuckyBoxEntry, validateAll, validateField } from '../../lib/luckyBox.js';

const blank = (fields) => Object.fromEntries(fields.map((f) => [f.name, '']));

/** Lucky Draw entry with inline validation, error summary and a confirmation state. */
export default function LuckyBoxModal() {
  const { store, ui, overlay, close } = useApp();
  const m = store.luckyBoxModule;
  const open = overlay.name === 'luckyBox';
  const fid = useId();
  const sumRef = useRef(null);
  const doneRef = useRef(null);
  const [values, setValues] = useState(() => blank(m.fields));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle');
  const [summary, setSummary] = useState(false);
  const f = ui.luckyBoxForm;

  useEffect(() => {
    if (status === 'done') doneRef.current?.focus();
  }, [status]);

  if (!m?.enabled) return null;

  const check = (field, v) =>
    setErrors((prev) => {
      const next = { ...prev };
      if (validateField(field, v)) delete next[field.name];
      else next[field.name] = field.errorMessage;
      return next;
    });

  const submit = async (e) => {
    e.preventDefault();
    const found = validateAll(m.fields, values);
    setErrors(found);
    setTouched(Object.fromEntries(m.fields.map((x) => [x.name, true])));
    if (Object.keys(found).length) {
      setSummary(true);
      requestAnimationFrame(() => sumRef.current?.focus());
      return;
    }
    setSummary(false);
    setStatus('submitting');
    try {
      await submitLuckyBoxEntry(store.tenantMeta.storeCode, values);
      haptic('success');
      setStatus('done');
    } catch {
      setStatus('failed');
    }
  };

  const onClose = () => {
    if (status === 'done') {
      setValues(blank(m.fields));
      setTouched({});
      setErrors({});
      setStatus('idle');
    }
    close();
  };

  const count = Object.keys(errors).length;

  return (
    <Modal open={open} onClose={onClose} title={m.title} className="lucky-modal">
      {status === 'done' ? (
        <div className="lm-done" role="status" tabIndex={-1} ref={doneRef}>
          <span className="lm-done__seal" aria-hidden="true">
            <Icon name="check" size={30} />
          </span>
          <p className="lm-done__title">{m.confirmation.title}</p>
          <p>{m.confirmation.message}</p>
          <Button onClick={onClose} variant="outline">
            {f.done}
          </Button>
        </div>
      ) : (
        <form className="lm-form" onSubmit={submit} noValidate>
          <p className="lm-form__sub">{m.subtitle}</p>
          {summary && count ? (
            <div className="lm-form__summary" role="alert" tabIndex={-1} ref={sumRef}>
              {fill(f.errorSummary, { count })}
            </div>
          ) : null}
          {m.fields.map((field) => {
            const id = `${fid}-${field.name}`;
            const err = touched[field.name] ? errors[field.name] : null;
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
                  value={values[field.name]}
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
                  aria-describedby={err ? `${id}-e` : undefined}
                />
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
          <p className="lm-form__terms">{m.termsNote}</p>
        </form>
      )}
    </Modal>
  );
}
