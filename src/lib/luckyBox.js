/**
 * Lucky Draw form validation and local mock submission (no network POST).
 * Persists only a session-scoped non-editable receipt flag + timestamp per storeCode.
 */

const RECEIPT_PREFIX = 'retobiz:draw-receipt:';
let devSyntheticLogged = false;

export function receiptStorageKey(storeCode) {
  return `${RECEIPT_PREFIX}${storeCode || 'S002'}`;
}

export function readSessionReceipt(storeCode) {
  try {
    const raw = sessionStorage.getItem(receiptStorageKey(storeCode));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.submittedAt && parsed.status === 'pending_verification') {
      return parsed;
    }
  } catch {
    // Storage blocked: provider memory holds the receipt.
  }
  return null;
}

function writeSessionReceipt(storeCode, receipt) {
  try {
    sessionStorage.setItem(receiptStorageKey(storeCode), JSON.stringify(receipt));
  } catch {
    // Storage blocked: provider memory holds the receipt.
  }
}

export function validateInvoiceSeries(rawValue, prefix = 'SJ-DIA-', digits = 6) {
  const value = String(rawValue ?? '').trim().toUpperCase();
  const cleanPrefix = String(prefix || 'SJ-DIA-').toUpperCase();
  const width = Number(digits) > 0 ? Number(digits) : 6;
  if (!value.startsWith(cleanPrefix)) return false;
  const suffix = value.slice(cleanPrefix.length);
  if (suffix.length !== width) return false;
  for (let i = 0; i < suffix.length; i += 1) {
    const code = suffix.charCodeAt(i);
    if (code < 48 || code > 57) return false;
  }
  return true;
}

export function validateField(field, rawValue, config = {}) {
  const raw = String(rawValue ?? '');
  const value = raw.trim();

  if (field.required && value === '') return false;
  if (value === '') return true;

  if (field.name === 'fullName') {
    if (value.length < 2 || value.length > (field.maxLength ?? 60)) return false;
    return /^[A-Za-z .'-]+$/.test(value);
  }

  if (field.name === 'mobileNumber') {
    return /^[6-9][0-9]{9}$/.test(value);
  }

  if (field.name === 'email') {
    if (value.length > (field.maxLength ?? 120)) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  if (field.name === 'invoiceNumber') {
    return validateInvoiceSeries(
      value,
      config.seriesPrefix ?? 'SJ-DIA-',
      config.seriesDigits ?? 6,
    );
  }

  if (field.type === 'number' || field.name === 'billAmount') {
    const n = Number(value.replace(/[,\s]/g, ''));
    if (!Number.isFinite(n)) return false;
    const min = config.minBillAmount ?? field.min ?? 25000;
    return n >= min;
  }

  if (field.maxLength && value.length > field.maxLength) return false;
  if (field.pattern && !new RegExp(field.pattern).test(value)) return false;
  return true;
}

export function validateAll(fields, values, config = {}) {
  const errors = {};
  for (const f of fields) {
    if (!validateField(f, values[f.name], config)) errors[f.name] = f.errorMessage;
  }
  return errors;
}

/**
 * Local mock submit adapter for DiamondLuckyDrawEntry.
 * Never triggers a network POST and never writes personal fields to localStorage/console in prod.
 *
 * @param {object} entry
 * @returns {Promise<{submittedAt:string, status:'pending_verification', template:string}>}
 */
export async function submitLuckyBoxEntry(entry) {
  const payload = {
    storeCode: entry.storeCode,
    template: entry.template ?? 'box',
    fullName: String(entry.fullName ?? '').trim(),
    mobileNumber: String(entry.mobileNumber ?? '').trim(),
    email: entry.email && String(entry.email).trim() ? String(entry.email).trim() : null,
    invoiceNumber: String(entry.invoiceNumber ?? '').trim().toUpperCase(),
    billAmount: Number(String(entry.billAmount ?? '').replace(/[,\s]/g, '')),
    submittedAt: entry.submittedAt || new Date().toISOString(),
    status: 'pending_verification',
  };

  if (import.meta.env.DEV && !devSyntheticLogged) {
    devSyntheticLogged = true;
    // Log structured adapter shape with synthetic placeholder values only (no personal fields).
    console.info('[DiamondLuckyDrawEntry adapter]', {
      storeCode: payload.storeCode,
      template: payload.template,
      fullName: 'Synthetic Demo Guest',
      mobileNumber: '9000000000',
      email: null,
      invoiceNumber: 'SJ-DIA-000123',
      billAmount: 25000,
      submittedAt: payload.submittedAt,
      status: payload.status,
    });
  }

  await new Promise((r) => setTimeout(r, 420));

  const receipt = {
    submittedAt: payload.submittedAt,
    status: 'pending_verification',
    template: payload.template,
  };
  writeSessionReceipt(payload.storeCode, receipt);
  return receipt;
}
