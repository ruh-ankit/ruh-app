// PO detail (Ankit 30 Nov 2026 10:25: premium look; live viewPO + per-line figures): the PO at a glance —
// number, supplier, dates and status; the big figures (ordered, received, pending, cancelled, on hold, value);
// then each design with its large photo and, per colour, every item with ordered / received / pending.
// The vendor's printed copy stays below (po_doc.js). Look comes from the shell (web/shared/ruh.css); nothing styled here twice.
import { enrich, lineStatus } from './allpos.js';
import { photoFor } from './po_doc.js';
import { esc, fmtN } from '../../shared/core.js';
import { pick } from '../../shared/words.js';

const W = {
  en: { supplier: 'Supplier', ordered: 'Ordered', received: 'Received', pending: 'Pending', cancelled: 'Cancelled', hold: 'On hold', value: 'Value',
    lot: 'Lot', pcs: 'pcs', items: 'items', due: 'Expected', poDate: 'PO date', by: 'Made by', vendorCopy: 'Vendor copy',
    st: { Pending: 'Pending', Partial: 'Partly received', 'Under Review': 'Under review', Received: 'Received', Closed: 'Closed', Cancelled: 'Cancelled',
      Excess: 'Excess', Short: 'Short closed', Dispute: 'Dispute' } },
  hi: { supplier: 'सप्लायर', ordered: 'ऑर्डर', received: 'आया', pending: 'बाकी', cancelled: 'कैंसल', hold: 'रोका', value: 'कीमत',
    lot: 'लॉट', pcs: 'पीस', items: 'आइटम', due: 'आने की तारीख', poDate: 'PO तारीख', by: 'किसने बनाया', vendorCopy: 'सप्लायर की कॉपी',
    st: { Pending: 'बाकी', Partial: 'कुछ आया', 'Under Review': 'जाँच में', Received: 'पूरा आया', Closed: 'बंद', Cancelled: 'कैंसल', Excess: 'ज़्यादा आया', Short: 'कम में बंद', Dispute: 'झगड़ा' } },
  bn: { supplier: 'সাপ্লায়ার', ordered: 'অর্ডার', received: 'এসেছে', pending: 'বাকি', cancelled: 'বাতিল', hold: 'আটকে', value: 'দাম',
    lot: 'লট', pcs: 'পিস', items: 'আইটেম', due: 'আসার তারিখ', poDate: 'PO তারিখ', by: 'কে বানাল', vendorCopy: 'সাপ্লায়ারের কপি',
    st: { Pending: 'বাকি', Partial: 'কিছু এসেছে', 'Under Review': 'যাচাই চলছে', Received: 'পুরো এসেছে', Closed: 'বন্ধ', Cancelled: 'বাতিল', Excess: 'বেশি এসেছে', Short: 'কমে বন্ধ', Dispute: 'বিবাদ' } },
};
const L = pick(W);
const dmy = (v) => { if (!v) return '—'; const [y, m, d] = String(v).slice(0, 10).split('-'); return `${+d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1]} ${y}`; };
/** quantities per unit: "120 MTR · 30 PCS" */
const perUnit = (rows, f) => { const u = {}; rows.forEach((l) => { const q = Number(f(l)) || 0; if (q) u[l.uom || ''] = (u[l.uom || ''] || 0) + q; });
  return Object.keys(u).map((k) => `${fmtN(Math.round(u[k] * 1000) / 1000)} <small>${esc(k)}</small>`).join('<br>') || '0'; };
const tone = (st) => (st === 'Pending' || st === 'Partial' ? 'amber' : st === 'Received' || st === 'Closed' ? 'green' : st === 'Cancelled' ? 'muted' : 'red');

/** the whole PO status (live poStatus): any line pending → Pending / Partial; else the worst flag; else Received */
export function poState(rows) {
  const s = rows.map((l) => l.status || lineStatus(l));
  if (s.includes('Under Review')) return 'Under Review';
  if (s.some((x) => x === 'Pending' || x === 'Partial')) return rows.some((l) => (l.rec || 0) > 0) ? 'Partial' : 'Pending';
  for (const x of ['Dispute', 'Excess', 'Short']) if (s.includes(x)) return x;
  return s.every((x) => x === 'Cancelled') ? 'Cancelled' : s.includes('Closed') ? 'Closed' : 'Received';
}
/** detail HTML for one PO (rows of every line of that PO), rates only when the server sent them */
export function detailHtml(d, po) {
  const rows = enrich(d).filter((l) => l.po === po);
  if (!rows.length) return '';
  const h = rows[0], st = poState(rows), rates = !!d.rates, vendors = d.vendors !== false;
  const value = rows.reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);
  const lot = (() => { const g = {}; rows.forEach((l) => { if (Number(l.lotPcs) > 0) g[l.design + '|' + l.colour] = Number(l.lotPcs); }); return Object.values(g).reduce((a, b) => a + b, 0); })();
  const designs = []; const byD = {};
  rows.forEach((l) => { if (!byD[l.design]) { byD[l.design] = { design: l.design, colours: {}, order: [] }; designs.push(byD[l.design]); }
    const g = byD[l.design]; if (!g.colours[l.colour]) { g.colours[l.colour] = []; g.order.push(l.colour); } g.colours[l.colour].push(l); });
  const fig = (k, v, cls = '') => `<div class="kpi ${cls}"><span class="label">${L(k)}</span><b>${v}</b></div>`;
  return `<style>.po-d{display:grid;gap:18px;border-top:1px solid var(--line);padding-top:18px}.po-d.has-img{grid-template-columns:200px minmax(0,1fr)}
    .po-d .photo{width:100%;aspect-ratio:4/5;cursor:zoom-in}@media(max-width:640px){.po-d.has-img{grid-template-columns:1fr}.po-d .photo{max-height:420px}}</style>
  <section class="card" style="display:grid;gap:18px">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap">
      <div style="display:grid;gap:4px"><span class="label">${L('supplier')}</span><h2>${vendors ? esc(h.sup || h.supplier || '—') : '—'}</h2>
        <span class="muted">${L('poDate')} ${dmy(h.date)} · ${L('due')} ${dmy(h.exp)}${h.by ? ' · ' + L('by') + ' ' + esc(h.by) : ''}</span></div>
      <span class="chip ${tone(st)}" style="pointer-events:none;font-weight:600">${esc((L('st') || {})[st] || st)}</span></div>
    <div class="kpis">${fig('ordered', perUnit(rows, (l) => l.qty))}${fig('received', perUnit(rows, (l) => l.rec), 'green')}
      ${fig('pending', perUnit(rows, (l) => l.pend), rows.some((l) => l.pend > 0) ? 'amber' : '')}
      ${rows.some((l) => l.can) ? fig('cancelled', perUnit(rows, (l) => l.can)) : ''}${rows.some((l) => l.hold) ? fig('hold', perUnit(rows, (l) => l.hold), 'red') : ''}
      ${lot ? fig('lot', fmtN(lot) + ` <small>${L('pcs')}</small>`) : ''}${rates ? fig('value', '₹ ' + fmtN(Math.round(value))) : ''}</div>
    ${designs.map((g) => { const img = photoFor({ design: g.design, colour: g.order[0], img: (g.colours[g.order[0]][0] || {}).img });
      return `<article class="po-d${img ? ' has-img' : ''}">
        ${img ? `<img class="photo" src="${esc(img)}" alt="" data-lb="1">` : ''}
        <div style="display:grid;gap:12px;min-width:0"><h3 style="font-size:26px">${esc(g.design)}</h3>
        ${g.order.map((c) => { const ls = g.colours[c], lp = Math.max(0, ...ls.map((l) => Number(l.lotPcs) || 0));
          return `<div style="display:grid;gap:2px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(c)}</b>${lp ? `<span class="tot">${L('lot')} ${fmtN(lp)} ${L('pcs')}</span>` : ''}</div>
          ${ls.map((l) => `<div class="line" data-line="${esc(l.id)}" style="align-items:baseline"><span style="min-width:0">${esc(l.item)}${l.remark ? ` <small class="muted">${esc(l.remark)}</small>` : ''}
              ${(l.flags || []).length ? `<br><small class="red">${esc(l.flags.join(' · '))}</small>` : ''}</span>
            <span class="num" style="white-space:nowrap"><b>${fmtN(l.rec || 0)}</b><span class="muted"> / ${fmtN(l.qty || 0)} ${esc(l.uom || '')}</span>
              ${l.pend > 0 ? `<br><small class="amber">${fmtN(l.pend)} ${L('pending').toLowerCase()}</small>` : `<br><small class="${tone(l.status)}">${esc((L('st') || {})[l.status] || l.status)}</small>`}</span></div>`).join('')}</div>`; }).join('')}
        </div></article>`; }).join('')}
  </section>
  <div class="label" style="margin-top:6px">${L('vendorCopy')}</div>`;
}
