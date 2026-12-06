/**
 * Lucky Box entry submission.
 * - If VITE_LUCKYBOX_ENDPOINT is set at build time, entries are POSTed there as JSON.
 * - Otherwise (prototype mode) entries are kept in this browser's localStorage,
 *   so the confirmation flow can be demonstrated without a backend.
 */

const STORAGE_KEY = 'retobiz:luckybox:entries';

export function validateField(field, rawValue) {
  const value = String(rawValue ?? '').trim();
  if (field.required && value === '') return false;
  if (value === '') return true;
  if (field.maxLength && value.length > field.maxLength) return false;
  if (field.pattern && !new RegExp(field.pattern).test(value)) return false;
  if (field.type === 'number') {
    const n = Number(value.replace(/[,\s]/g, ''));
    if (!Number.isFinite(n)) return false;
    if (field.min !== undefined && n < field.min) return false;
  }
  return true;
}

export function validateAll(fields, values) {
  const errors = {};
  for (const f of fields) {
    if (!validateField(f, values[f.name])) errors[f.name] = f.errorMessage;
  }
  return errors;
}

export async function submitLuckyBoxEntry(storeCode, values) {
  const entry = {
    storeCode,
    ...values,
    billAmount: values.billAmount ? Number(String(values.billAmount).replace(/[,\s]/g, '')) : undefined,
    submittedAt: new Date().toISOString(),
  };

  const endpoint = import.meta.env.VITE_LUCKYBOX_ENDPOINT;
  if (endpoint) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (!res.ok) throw new Error(`Lucky Box endpoint returned ${res.status}`);
    return entry;
  }

  // Prototype mode: short delay so the submitting state is visible, then store locally.
  await new Promise((r) => setTimeout(r, 700));
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    list.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage blocked (private mode): the entry still counts as submitted for the demo.
  }
  return entry;
}
