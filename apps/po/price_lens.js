// Price intelligence for PO (19 Dec, Ankit: compare order price vs receive price, and compare item-to-item AND same design same item).
// Pure engine — no DOM, no network. Feed it ruh_po_prices() = { ordered:[...], received:[...] }, each row { po, design, item, sup, uom, rate, date, ... }.
// It answers two "cheaper before" lenses as the user types a rate, and builds the cross-PO price-difference report. Rates already gated server-side.

const canon = (s) => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
const num = (x) => { const n = Number(x); return n > 0 ? n : 0; };
const dOf = (r) => String(r.date || '').slice(0, 10);

// Build fast lookups once from the server payload. Ordered rows and received rows are tagged with kind so the hint can say which.
export function index(prices) {
  const rows = []
    .concat((prices && prices.ordered || []).map((r) => ({ ...r, kind: 'ordered' })))
    .concat((prices && prices.received || []).map((r) => ({ ...r, kind: 'received' })));
  const byItem = {}, byDesignItem = {};
  rows.forEach((r) => { const rate = num(r.rate); if (!rate || !r.item) return;
    const ik = canon(r.item), dik = canon(r.design) + '||' + ik, rec = { sup: r.sup || '', rate, date: dOf(r), uom: r.uom || '', po: r.po || '', kind: r.kind, item: r.item, design: r.design };
    (byItem[ik] = byItem[ik] || []).push(rec);
    (byDesignItem[dik] = byDesignItem[dik] || []).push(rec);
  });
  return { byItem, byDesignItem, has: rows.length > 0 };
}

// Item-to-item: the cheapest prior rate for this item from ANY OTHER supplier (same unit), when it is below the rate being typed.
// Returns { sup, rate, date, kind } or null. Looks across ordered AND received.
export function cheaperItem(idx, item, uom, sup, typedRate) {
  const list = (idx.byItem[canon(item)] || []).filter((r) => canon(r.uom) === canon(uom) && canon(r.sup) !== canon(sup));
  if (!list.length) return null;
  let best = null; list.forEach((r) => { if (!best || r.rate < best.rate || (r.rate === best.rate && r.date > best.date)) best = r; });
  const tr = num(typedRate);
  return best && (!tr || best.rate < tr) ? best : null;
}

// Same design + same item: the last prior rate for exactly this design+item (any supplier, same unit), for "this design was ₹X last time".
// Returns { sup, rate, date, kind, up:boolean } where up = the typed rate is higher than last time. null if never bought before.
export function lastDesignItem(idx, design, item, uom, typedRate) {
  const list = (idx.byDesignItem[canon(design) + '||' + canon(item)] || []).filter((r) => canon(r.uom) === canon(uom));
  if (!list.length) return null;
  let last = null; list.forEach((r) => { if (!last || r.date > last.date || (r.date === last.date && r.rate > last.rate)) last = r; });
  const tr = num(typedRate);
  return { ...last, up: tr > 0 && tr > last.rate, down: tr > 0 && tr < last.rate };
}

// Cross-PO report: one row per (item), with its suppliers' latest rates, the cheapest, and a flag where a supplier is dearer than the cheapest.
// Each item row also carries its design+item breakdown so the report can show "same design, same item" underneath. Sorted by biggest spread first.
export function report(idx) {
  const rows = Object.keys(idx.byItem).map((ik) => {
    const all = idx.byItem[ik]; const name = all[0] && all[0].item || ik;
    // latest rate per supplier (+ whether that latest came from an order or a receipt)
    const bySup = {}; all.forEach((r) => { const s = r.sup || '—'; if (!bySup[s] || r.date > bySup[s].date) bySup[s] = r; });
    const sups = Object.values(bySup).sort((a, b) => a.rate - b.rate);
    const min = sups[0] ? sups[0].rate : 0, max = sups.length ? sups[sups.length - 1].rate : 0;
    return { item: all[0] ? all[0].item : ik, key: ik, uom: all[0] ? all[0].uom : '', sups, min, max, spread: max - min, nSup: sups.length };
  }).filter((r) => r.nSup >= 1);
  rows.sort((a, b) => b.spread - a.spread || (b.max - a.max));
  return rows;
}

// Per PO line on the GRN: ordered vs received, one object { diff, pct, dir } for the saved comparison; null when no received rate.
export function orderVsReceive(ordered, received) {
  const o = num(ordered), r = num(received); if (!r) return null;
  const diff = r - o; return { ordered: o, received: r, diff, dir: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same' };
}
