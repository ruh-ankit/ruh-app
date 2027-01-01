// PO detail (Ankit 30 Nov 2026 10:25: premium look; live viewPO + per-line figures): the PO at a glance —
// number, supplier, dates and status; the big figures (ordered, received, pending, cancelled, on hold, value);
// then each design with its large photo and, per colour, every item with ordered / received / pending.
// The vendor's printed copy stays below (po_doc.js). Look comes from the shell (web/shared/ruh.css); nothing styled here twice.
import { enrich, lineStatus, poStatus, lotFigures } from './allpos.js';
import { photoFor } from './po_doc.js';
import { esc } from '../../shared/core.js';
import { fmtNum as fmtN, fmtDate, fmtMoney, unitText, fmtName } from '../../shared/format.js';
import { pick } from '../../shared/words.js';
import { card, grid, tabs } from '../../shared/dash.js';
import { qtyBlock, statusChip } from '../../shared/clean.js';

const W = {
  en: { supplier: 'Supplier', ordered: 'Ordered', received: 'Received', pending: 'Pending', cancelled: 'Cancelled', hold: 'On hold', value: 'Value',
    lot: 'Lot', pcs: 'pcs', items: 'items', due: 'Expected', poDate: 'PO date', by: 'Made by', vendorCopy: 'Vendor copy', figures: 'Figures',
    st: { Pending: 'Pending', Partial: 'Partly received', 'Under Review': 'Under review', Received: 'Received', Closed: 'Closed', Cancelled: 'Cancelled',
      Excess: 'Excess', Short: 'Short closed', Dispute: 'Dispute' } },
  hi: { supplier: 'सप्लायर', ordered: 'ऑर्डर', received: 'आया', pending: 'बाकी', cancelled: 'कैंसल', hold: 'रोका', value: 'कीमत',
    lot: 'लॉट', pcs: 'पीस', items: 'आइटम', due: 'आने की तारीख', poDate: 'PO तारीख', by: 'किसने बनाया', vendorCopy: 'सप्लायर की कॉपी', figures: 'आँकड़े',
    st: { Pending: 'बाकी', Partial: 'कुछ आया', 'Under Review': 'जाँच में', Received: 'पूरा आया', Closed: 'बंद', Cancelled: 'कैंसल', Excess: 'ज़्यादा आया', Short: 'कम में बंद', Dispute: 'झगड़ा' } },
  bn: { supplier: 'সাপ্লায়ার', ordered: 'অর্ডার', received: 'এসেছে', pending: 'বাকি', cancelled: 'বাতিল', hold: 'আটকে', value: 'দাম',
    lot: 'লট', pcs: 'পিস', items: 'আইটেম', due: 'আসার তারিখ', poDate: 'PO তারিখ', by: 'কে বানাল', vendorCopy: 'সাপ্লায়ারের কপি', figures: 'হিসাব',
    st: { Pending: 'বাকি', Partial: 'কিছু এসেছে', 'Under Review': 'যাচাই চলছে', Received: 'পুরো এসেছে', Closed: 'বন্ধ', Cancelled: 'বাতিল', Excess: 'বেশি এসেছে', Short: 'কমে বন্ধ', Dispute: 'বিবাদ' } },
};
const L = pick(W);
const dmy = (v) => (v ? fmtDate(v) : '—');
/** quantities per unit: "120 MTR · 30 PCS" */
const perUnit = (rows, f) => { const u = {}; rows.forEach((l) => { const q = Number(f(l)) || 0; if (q) u[l.uom || ''] = (u[l.uom || ''] || 0) + q; });
  const b = qtyBlock(u); return b.big + (b.more ? `<i class="ovm2">${b.more}</i>` : ''); };   // one big number + unit, others small (clean-screen rule 3)
const tone = (st) => (st === 'Pending' || st === 'Partial' ? 'amber' : st === 'Received' || st === 'Closed' ? 'green' : st === 'Cancelled' ? 'muted' : 'red');

/** the whole PO status (live poStatus): any line pending → Pending / Partial; else the worst flag; else Received */
export function poState(rows, closed) {
  // audit #6: one rule for the list and the detail (allpos poStatus); a flagged closed PO shows its worst flag here
  const rs = rows.map((l) => (l.status ? l : { ...l, status: lineStatus(l) })), st = poStatus(rs, closed);
  if (st !== 'Closed ⚑') return st;
  const s = rs.map((l) => l.status);
  for (const x of ['Dispute', 'Excess', 'Short']) if (s.includes(x)) return x;
  return 'Closed';
}
/** detail HTML for one PO (rows of every line of that PO), rates only when the server sent them */
// SKUs made by themselves from the PO (Ankit 4 Dec): shown on screen only, never on the vendor copy
const SKW = { en: ['SKU', 'Colour code needed', 'Add the ERP code for this colour in Master Links.'], hi: ['SKU', 'रंग का कोड चाहिए', 'मास्टर लिंक्स में इस रंग का ERP कोड जोड़ें।'], bn: ['SKU', 'রঙের কোড দরকার', 'মাস্টার লিংকসে এই রঙের ERP কোড যোগ করুন।'] };
export function skuHtml(skus, design, colour, lg = 'en') { const w = SKW[lg] || SKW.en, k = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const x = (skus || []).find((y) => k(y.design) === k(design) && k(y.colour) === k(colour)); if (!x) return '';
  if (x.code && !(x.skus || []).length) return '';   // the colour has its code but no SKU exists (undyed fabric — RFD / Dyable, common stock): nothing to ask for
  if (!x.code) return `<div class="po-sku need" data-sku-need><b class="amber">${esc(w[1])}</b><br><small class="muted">${esc(w[2])}</small></div>`;
  const base = String(x.skus[0].sku).replace(/_[^_]*$/, '_');
  return `<div class="po-sku" data-sku="${esc(base)}"><small class="muted">${esc(w[0])}</small> <span class="num">${esc(base)}</span><div class="po-sku-z">${x.skus.map((y) => `<span class="${y.stock ? 'on' : ''}">${esc(y.size)}</span>`).join('')}</div></div>`; }
export const SKU_CSS = '<style>.po-sku{margin-top:8px;padding:8px 10px;border-radius:12px;background:var(--gold-soft);font-size:13px;line-height:1.5}.po-sku .num{font-weight:600}.po-sku-z{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}.po-sku-z span{padding:1px 8px;border-radius:999px;background:var(--card);font-size:12px;color:var(--mute)}.po-sku-z span.on{color:var(--green);font-weight:600}.po-sku.need{background:var(--gold-tint)}</style>';
export function detailHtml(d, po, skus, lg) {
  const rows = enrich(d).filter((l) => l.po === po);
  if (!rows.length) return '';
  const h = rows[0], st = poState(rows, (d.closures || []).find((c) => c.po === po) || rows.some((l) => l.dispute)), rates = !!d.rates, vendors = d.vendors !== false;
  const value = rows.reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);
  const lot = lotFigures(rows).map((o) => `${fmtN(o.qty)} <small>${String(o.u || '').toUpperCase() === 'PCS' ? L('pcs') : esc(unitText(o.u || ''))}</small>`).join(' · ');   // audit #17: the same Lot figure as All POs and Home (single-item POs too)
  const designs = []; const byD = {};
  rows.forEach((l) => { if (!byD[l.design]) { byD[l.design] = { design: l.design, colours: {}, order: [] }; designs.push(byD[l.design]); }
    const g = byD[l.design]; if (!g.colours[l.colour]) { g.colours[l.colour] = []; g.order.push(l.colour); } g.colours[l.colour].push(l); });
  const fig = (k, v, cls = '') => `<div class="kpi ${cls}"><span class="label">${L(k)}</span><b>${v}</b></div>`;
  // every part is a small card (Ankit 30 Nov 11:49: one topic per card, icon + title, numbers first)
  const head = card('po-sup', 'truck', L('supplier'), `<div style="display:grid;gap:6px"><h2>${vendors ? esc(fmtName(h.sup || h.supplier || '—')) : '—'}</h2>
      <span class="muted">${L('poDate')} ${dmy(h.date)} · ${L('due')} ${dmy(h.exp)}${h.by ? '<br>' + L('by') + ' ' + esc(fmtName(h.by)) : ''}</span>
      <span style="justify-self:start">${statusChip((L('st') || {})[st] || st, tone(st) === 'muted' ? '' : tone(st))}</span></div>`);
  const figs = card('po-fig', 'chart', L('figures'), `<div class="kpis">${fig('ordered', perUnit(rows, (l) => l.qty))}${fig('received', perUnit(rows, (l) => l.rec), 'green')}
      ${fig('pending', perUnit(rows, (l) => l.pend), rows.some((l) => l.pend > 0) ? 'amber' : '')}
      ${rows.some((l) => l.can) ? fig('cancelled', perUnit(rows, (l) => l.can)) : ''}${rows.some((l) => l.hold) ? fig('hold', perUnit(rows, (l) => l.hold), 'red') : ''}
      ${lot ? fig('lot', lot) : ''}${rates ? fig('value', fmtMoney(Math.round(value))) : ''}</div>`, ' style="grid-column:span 2"');
  const des = designs.map((g) => { const img = photoFor({ design: g.design, colour: g.order[0], img: (g.colours[g.order[0]][0] || {}).img });
    const colourHtml = (c) => { const ls = g.colours[c], lp = Math.max(0, ...ls.map((l) => Number(l.lotPcs) || 0));
      return `${lp ? `<div class="tot">${L('lot')} ${fmtN(lp)} ${L('pcs')}</div>` : ''}
        ${ls.map((l) => `<div class="line" data-line="${esc(l.id)}" style="align-items:baseline"><span style="min-width:0">${esc(fmtName(l.item))}${l.remark ? ` <small class="muted">${esc(l.remark)}</small>` : ''}
          ${(l.flags || []).length ? `<br><small class="red">${esc(l.flags.join(' · '))}</small>` : ''}</span>
          <span class="num" style="white-space:nowrap"><b>${fmtN(l.rec || 0)}</b><span class="muted"> / ${fmtN(l.qty || 0)} ${esc(unitText(l.uom || ''))}</span>
          ${l.pend > 0 ? `<br><small class="amber">${fmtN(l.pend)} ${L('pending').toLowerCase()}</small>` : `<br><small class="${tone(l.status)}">${esc((L('st') || {})[l.status] || l.status)}</small>`}</span></div>`).join('')}${skuHtml(skus, g.design, c, lg)}`; };
    // colours as small tabs inside the card instead of a long list (one tab when there is one colour)
    const body = (img ? `<img class="photo" src="${esc(img)}" alt="" data-lb="1" style="width:100%;aspect-ratio:4/5;max-height:420px">` : '')
      + (g.order.length > 1 ? tabs('c-' + g.design, g.order.map((c, i) => ({ key: g.design + '|' + i, name: fmtName(c), html: colourHtml(c) }))) : `<b>${esc(fmtName(g.order[0]))}</b>` + colourHtml(g.order[0]));
    return card('po-d-' + g.design, 'box', g.design, body); });
  return SKU_CSS + grid([head, figs].concat(des)) + `<div class="label" style="margin-top:6px">${L('vendorCopy')}</div>`;
}
