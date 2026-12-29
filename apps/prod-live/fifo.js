// First in, first out (Ankit 27 Dec 2026): the job card is the mother, everything else attaches to it by itself, oldest first.
// Pure functions only (no screen, no server): the same code runs in tests and on every screen that needs it.
//   fabricFifo — common-stock fabric: each Give uses the oldest received metres first, which gives the lot its fabric rate.
//   salesFifo  — sold pieces of a SKU (design + colour + size) are taken from the oldest lot that still has finished stock of it.
// Nothing here ever stops work: a Give with no receipt behind it is "old stock"; a sale with no lot stock behind it is "older stock".
const r3 = (n) => Math.round(n * 1000) / 1000, r2 = (n) => Math.round(n * 100) / 100;
const up = (s) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const byDate = (a, c) => String(a.date || '').localeCompare(String(c.date || '')) || String(a.id || '').localeCompare(String(c.id || ''));

/** key of one fabric in one unit */
export const fabKey = (fabric, uom) => up(fabric) + '|' + (up(uom) || 'MTR');

/** FABRIC. receipts: [{ id, fabric, uom, date, qty, rate, po }] · gives: [{ id, fabric, uom, date, qty, job }]
 *  → { gives: [{ id, job, fabric, uom, date, qty, parts: [{ rid, po, qty, rate }], old, cost, rate, noRate }], left: { key: [{ rid, po, date, qty, rate }] }, byJob: { job: { cost, old, noRate } } }
 *  A receipt can be used only by a Give on or after its own day. old = the part of a Give with no receipt behind it (old stock).
 *  rate of a Give = cost ÷ the quantity that has a rate; noRate = quantity taken from receipts that carry no rate. */
export function fabricFifo(receipts, gives) {
  const layers = {};
  (receipts || []).filter((r) => num(r.qty) > 0).slice().sort(byDate).forEach((r) => { (layers[fabKey(r.fabric, r.uom)] = layers[fabKey(r.fabric, r.uom)] || []).push({ rid: r.id, po: r.po || '', date: String(r.date || ''), qty: num(r.qty), rate: r.rate == null || r.rate === '' ? null : num(r.rate) }); });
  const out = [], byJob = {};
  (gives || []).filter((g) => num(g.qty) > 0).slice().sort(byDate).forEach((g) => {
    const L = layers[fabKey(g.fabric, g.uom)] || []; let need = num(g.qty), cost = 0, rated = 0, noRate = 0; const parts = [];
    for (const l of L) { if (need <= 0) break; if (l.qty <= 0 || (l.date && g.date && l.date > g.date)) continue;
      const t = Math.min(l.qty, need); l.qty = r3(l.qty - t); need = r3(need - t); parts.push({ rid: l.rid, po: l.po, qty: t, rate: l.rate });
      if (l.rate != null && l.rate > 0) { cost += t * l.rate; rated += t; } else noRate = r3(noRate + t); }
    const row = { id: g.id, job: g.job || '', fabric: g.fabric, uom: g.uom, date: g.date, qty: num(g.qty), parts, old: r3(need), cost: r2(cost), rate: rated > 0 ? r2(cost / rated) : null, noRate };
    out.push(row);
    const j = (byJob[row.job] = byJob[row.job] || { cost: 0, old: 0, noRate: 0 }); j.cost = r2(j.cost + row.cost); j.old = r3(j.old + row.old); j.noRate = r3(j.noRate + noRate); });
  const left = {}; Object.keys(layers).forEach((k) => { const l = layers[k].filter((x) => x.qty > 0); if (l.length) left[k] = l; });
  return { gives: out, left, byJob };
}

/** key of one SKU: design + colour + size */
export const skuKey = (design, colour, size) => [up(design).replace(/^RUH\s*/, ''), up(colour), up(size)].join('|');

/** SALES. made: [{ job, date, design, colour, size, qty }] (finished pieces of a lot, by size; date = the day the lot was started) ·
 *  sold: [{ design, colour, size, qty, date }] (returns come as a negative qty)
 *  → { byJob: { job: { made, sold, left, first, last } }, older: { sku: qty } (sold with no lot stock behind it), bySku: { sku: [{ job, made, sold, left }] } }
 *  Net sale of each SKU (sales − returns) is taken from the oldest lot first. */
export function salesFifo(made, sold) {
  const lots = {}, net = {}, first = {}, last = {};
  (made || []).filter((m) => num(m.qty) > 0).forEach((m) => { const k = skuKey(m.design, m.colour, m.size), a = (lots[k] = lots[k] || []);
    const hit = a.find((x) => x.job === m.job); if (hit) hit.made = r3(hit.made + num(m.qty)); else a.push({ job: m.job, date: String(m.date || ''), made: num(m.qty), sold: 0 }); });
  (sold || []).forEach((s) => { const k = skuKey(s.design, s.colour, s.size), q = num(s.qty); net[k] = r3((net[k] || 0) + q);
    if (q > 0 && s.date) { if (!first[k] || s.date < first[k]) first[k] = s.date; if (!last[k] || s.date > last[k]) last[k] = s.date; } });
  const byJob = {}, older = {}, bySku = {};
  const J = (job) => (byJob[job] = byJob[job] || { made: 0, sold: 0, left: 0, first: '', last: '' });
  Object.keys(lots).forEach((k) => { const a = lots[k].sort((x, y) => String(x.date).localeCompare(String(y.date)) || String(x.job).localeCompare(String(y.job))); let need = Math.max(0, net[k] || 0);
    a.forEach((l) => { const t = Math.min(l.made, need); l.sold = r3(t); need = r3(need - t); const j = J(l.job); j.made = r3(j.made + l.made); j.sold = r3(j.sold + l.sold);
      if (l.sold > 0) { if (first[k] && (!j.first || first[k] < j.first)) j.first = first[k]; if (last[k] && last[k] > j.last) j.last = last[k]; } });
    if (need > 0) older[k] = need;
    bySku[k] = a.map((l) => ({ job: l.job, made: l.made, sold: l.sold, left: r3(l.made - l.sold) })); });
  Object.keys(net).forEach((k) => { if (!lots[k] && net[k] > 0) older[k] = net[k]; });
  Object.values(byJob).forEach((j) => { j.left = r3(j.made - j.sold); });
  return { byJob, older, bySku };
}

/** GIVE SCREEN (Ankit 29 Dec 2026): the Actual lot of a colour is changed (116 -> 120) — every To give of that colour is re-worked in the same ratio, decimals kept.
 *  A To give that staff change by hand AFTER that (r.tgHand) is theirs: a later lot change does not touch it. A pieces row with no typed To give follows the lot box by itself.
 *  n = { lot, rows: [{ tg, tgAuto, tgHand, tgWas }] } · → how many rows were re-worked. Sets n.lotWas and r.tgWas (the first numbers, to show "was 139"). */
export function lotScale(n, oldLot, newLot) {
  const a = Number(oldLot) || 0, b = Number(newLot) || 0; if (!(a > 0) || !(b > 0) || a === b) return 0;
  let c = 0; n.lotWas = n.lotWas || String(a);
  (n.rows || []).forEach((r) => { if (r.tgHand || !(Number(r.tg) > 0)) return;
    if (r.tgWas == null) r.tgWas = String(r.tg);
    r.tg = String(r3(Number(r.tg) * b / a)); r.tgAuto = false; c++; });
  return c;
}
