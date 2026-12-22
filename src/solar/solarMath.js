/** Every number on the solar page comes from here and from solarData.json → calculator. */

/** Monthly bill in rupees for `units`, using telescopic slabs, wheeling, fixed charge and duty. */
export function billFor(units, t) {
  let energy = 0;
  let from = 0;
  for (const s of t.slabs) {
    const to = s.upTo ?? Infinity;
    if (units > from) energy += (Math.min(units, to) - from) * s.rate;
    from = to;
  }
  return (t.fixed + energy + units * t.wheeling) * (1 + t.dutyPercent / 100);
}

/** Units that produce a given bill (the slabs are monotonic, so bisection is exact enough). */
export function unitsFor(bill, t) {
  let lo = 0;
  let hi = 3000;
  if (bill <= billFor(0, t)) return 0;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (billFor(mid, t) < bill) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function subsidyFor(kw) {
  if (kw >= 3) return 78000;
  return Math.round(Math.min(kw, 2) * 30000 + Math.max(0, kw - 2) * 18000);
}

export function planFor(bill, cfg) {
  const units = unitsFor(bill, cfg.tariff);
  const perKw = cfg.unitsPerKwDay * 30;
  const wanted = Math.max(1, Math.ceil(units / perKw - 0.05));
  const kw = Math.min(wanted, cfg.maxHomeKw);
  const made = kw * perKw;
  const newBill = billFor(Math.max(0, units - made), cfg.tariff);
  return {
    units: Math.round(units), kw, capped: wanted > kw, made: Math.round(made),
    panels: Math.ceil((kw * 1000) / cfg.panelWatt), area: kw * cfg.areaPerKwSqft,
    newBill: Math.round(newBill), saving: Math.max(0, Math.round((bill - newBill) * 12)), subsidy: subsidyFor(kw),
  };
}

export const DAY = { start: 6.5, end: 18.25 };

/** Output of a system on a clear winter day, in kW (bell curve, 80% of rating at solar noon). */
export function outputAt(hour, kw) {
  const x = (hour - DAY.start) / (DAY.end - DAY.start);
  return x <= 0 || x >= 1 ? 0 : kw * 0.8 * Math.sin(Math.PI * x) ** 1.35;
}

export function clock(hour) {
  const total = Math.round(hour * 12) * 5;
  const h = Math.floor(total / 60);
  return `${((h + 11) % 12) + 1}:${String(total % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Appliances that fit under the current output, smallest first. */
export function canRun(kw, loads) {
  let left = kw * 1000;
  return [...loads].sort((a, b) => a.w - b.w).filter((l) => (l.w <= left ? ((left -= l.w), true) : false));
}

const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const SKY = [
  [6.5, [214, 205, 208], [250, 205, 150]], [8.5, [168, 204, 232], [240, 232, 218]], [12.4, [84, 158, 218], [200, 228, 244]],
  [16, [140, 186, 218], [246, 226, 190]], [17.6, [196, 142, 140], [250, 168, 96]], [18.25, [92, 72, 116], [232, 122, 90]],
];
export function skyAt(hour) {
  const i = Math.max(1, SKY.findIndex((s) => s[0] >= hour) === -1 ? SKY.length - 1 : SKY.findIndex((s) => s[0] >= hour));
  const [h0, t0, b0] = SKY[i - 1];
  const [h1, t1, b1] = SKY[i];
  const k = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0)));
  return { top: `rgb(${mix(t0, t1, k)})`, low: `rgb(${mix(b0, b1, k)})` };
}

/* ---------------------------------------------------------------- a full day at home, for the hero */

/** Typical home load in kW by hour: a morning rise, a quiet noon, a busy evening. */
export function loadAt(h) {
  const bump = (c, w, a) => a * Math.exp(-(((h - c) / w) ** 2));
  return 0.28 + bump(7.5, 1.5, 0.75) + bump(13.5, 2.4, 0.3) + bump(20.2, 2.2, 1.15);
}

const STEP = 0.25;
/** Runs the day once: roof, home, a 5 kWh battery and the grid. Demo figures, not a quote. */
export function simulateDay(kw, battery = 5) {
  const rows = [];
  let soc = 0.35;
  let made = 0;
  for (let h = 5; h <= 23.001; h += STEP) {
    const sun = outputAt(h, kw);
    const load = loadAt(h);
    const spare = sun - load;
    let bat = 0;
    if (spare > 0 && soc < 1) bat = Math.min(spare, 2.2, ((1 - soc) * battery) / STEP);
    else if (spare < 0 && soc > 0.12) bat = -Math.min(-spare, 2.2, ((soc - 0.12) * battery) / STEP);
    soc = Math.min(1, Math.max(0, soc + (bat * STEP) / battery));
    made += sun * STEP;
    rows.push({ h, sun, load, bat, soc, grid: load + bat - sun, made });
  }
  return rows;
}
export const atHour = (rows, h) => rows[Math.min(rows.length - 1, Math.max(0, Math.round((h - 5) / STEP)))];

const NIGHT = [[5, [38, 46, 92], [190, 148, 160]], [6.2, [142, 158, 214], [255, 206, 170]], [7.8, [150, 202, 245], [255, 240, 214]], [12.4, [96, 176, 245], [222, 242, 255]], [16.2, [136, 190, 240], [255, 238, 200]], [17.8, [150, 130, 196], [255, 176, 124]], [18.8, [56, 48, 110], [206, 112, 126]], [20, [16, 24, 62], [46, 52, 108]], [23, [8, 13, 38], [24, 32, 76]]];
export function daySky(h) {
  let i = NIGHT.findIndex((s) => s[0] >= h);
  if (i < 1) i = i === 0 ? 1 : NIGHT.length - 1;
  const [h0, t0, b0] = NIGHT[i - 1];
  const [h1, t1, b1] = NIGHT[i];
  const k = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
  return { top: `rgb(${mix(t0, t1, k)})`, low: `rgb(${mix(b0, b1, k)})` };
}
/** 0 in full daylight, 1 after dark. */
export const nightness = (h) => Math.min(1, Math.max(0, h < 12 ? (6.6 - h) / 1.1 : (h - 17.7) / 1.3));
