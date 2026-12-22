const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function istNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { day: get('weekday'), minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
}
const toMin = (s) => {
  const [h, m] = String(s).split(':').map(Number);
  return h * 60 + (m || 0);
};
export function fmtTime(s) {
  const m = toMin(s);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${((h + 11) % 12) + 1}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}
export const todayKey = () => istNow().day;

/** Live open / closed status in shop time (IST). */
export function openStatus(week = []) {
  const { day, minutes } = istNow();
  const slotsOf = (d) => (d ? [[d.open, d.close], d.open2 ? [d.open2, d.close2] : null].filter(Boolean) : []);
  const slots = slotsOf(week.find((d) => d.day === day));
  const now = slots.find(([o, c]) => minutes >= toMin(o) && minutes < toMin(c));
  if (now) return { open: true, label: `Open now · till ${fmtTime(now[1])}` };
  const later = slots.find(([o]) => toMin(o) > minutes);
  if (later) return { open: false, label: `Closed · opens ${fmtTime(later[0])}` };
  for (let i = 1; i <= 7; i += 1) {
    const next = week.find((d) => d.day === DAYS[(DAYS.indexOf(day) + i) % 7]);
    if (next) return { open: false, label: `Closed · opens ${i === 1 ? 'tomorrow' : next.day} ${fmtTime(next.open)}` };
  }
  return { open: false, label: 'Closed' };
}

/** Consecutive days with equal timings become one row: "Mon – Sat". */
export function groupedHours(week = []) {
  const key = (d) => [d.open, d.close, d.open2, d.close2].join('|');
  return week.reduce((rows, d) => {
    const last = rows[rows.length - 1];
    if (last && key(last.sample) === key(d)) last.days.push(d.day);
    else rows.push({ days: [d.day], sample: d });
    return rows;
  }, []);
}
