// Purchase Order — All POs: filters with counts, sort, paging, lot figures, red flags, CSV export.
// Same rules as the live app (Index.html: matches, sortPOs0, poStatus, lotOf, poFlagText, exportCsv); only the code is new.
// Pure functions: the screen (screens.js) draws, this file decides.
import { mainIndexes } from './po_doc.js';
import { fmtNum, fmtQty } from '../../shared/format.js';

export const SORTS = ['new', 'old', 'due', 'late', 'pend', 'value', 'sup', 'po'];
export const STATUSES = ['Pending', 'Partial', 'Under Review', 'Received', 'Closed', 'Cancelled', 'Excess', 'Short', 'Dispute', 'Open', 'Overdue', 'Flag', 'Due7', 'NoExp'];
export const PAGE_STEP = 60;
export const emptyFilter = () => ({ sup: '', status: '', item: '', colour: '', from: '', to: '', sort: 'new' });

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const isOverdue = (l, today) => l.pend > 0 && !!l.exp && l.exp < today;

/** live lineStatus */
const dMon = (d) => { if (!/^\d{4}-\d{2}-\d{2}/.test(String(d || ''))) return String(d || ''); const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return String(d).slice(8, 10) + '-' + m[Number(String(d).slice(5, 7)) - 1] + '-' + String(d).slice(0, 4); };   // challan date as the live sheet shows it
export function lineStatus(l) {
  return (l.hold || 0) > 0 ? 'Under Review' : l.pend > 0 ? ((l.rec || 0) > 0 ? 'Partial' : 'Pending') : l.excess > 0 ? 'Excess' : l.forced > 0 ? 'Dispute'
    : l.short > 0 ? 'Short' : (l.can || 0) ? ((l.rec || 0) > 0 ? 'Closed' : 'Cancelled') : 'Received';
}
const canon = (t) => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase();
/** extra figures per line (live): short = qty closed short, forced = force closed (dispute), excess = more came than ordered, red flags.
 *  arc = archived lines of flagged POs (server ruh_po_flagged) — they come with their own figures. */
export function enrich(d, arc = []) {
  const short = {}, forced = {}, closed = {};
  (d.receipts || []).forEach((r) => { const t = canon(r.type), q = Number(r.qty) || 0;
    if (t === 'short close') short[r.line] = (short[r.line] || 0) + q; else if (t === 'force close') forced[r.line] = (forced[r.line] || 0) + q; });
  (d.closures || []).forEach((c) => { closed[c.po] = c; });
  const flagsOf = (x, disp) => { const f = [];
    if (x.excess) f.push('Excess +' + fmtNum(x.excess));
    if (x.short) f.push('Short ' + fmtNum(x.short));
    if (x.forced || disp) f.push('Dispute');
    return f; };
  const open = (d.lines || []).map((l) => {
    const excess = Math.max(0, Math.round(((l.rec || 0) + (l.hold || 0) - ((l.qty || 0) - (l.can || 0))) * 1000) / 1000);
    // audit #7: a line that already carries its own figures (an archived PO opened in View PO) keeps them
    const x = { ...l, excess: Math.max(excess, Number(l.excess) || 0), short: short[l.id] || Number(l.short) || 0, forced: forced[l.id] || Number(l.forced) || 0 };
    x.flags = flagsOf(x, closed[l.po] || l.dispute); x.status = lineStatus(x); return x;
  });
  const openPo = new Set((d.lines || []).map((l) => l.po));   // audit #27: a restored PO is open again — its old archive copy is not counted a second time
  return open.concat((arc || []).filter((l) => !openPo.has(l.po)).map((l) => { const x = { ...l, excess: Number(l.excess) || 0, short: Number(l.short) || 0, forced: Number(l.forced) || 0, arc: 1 };
    x.flags = flagsOf(x, l.dispute || closed[l.po]); x.status = lineStatus(x); return x; }));
}
/** live problem tabs: Open POs (open only) · Excess received · Short received · Closed with dispute (open and archived POs) */
export const VIEWS = ['open', 'excess', 'short', 'dispute'];
const VIEW_TEST = { excess: (l) => l.excess > 0, short: (l) => l.short > 0, dispute: (l, closed) => l.forced > 0 || !!closed[l.po] || !!l.dispute };
export function srcLines(d, arc, view) {
  const all = enrich(d, view && view !== 'open' ? arc : []), closed = {};
  (d.closures || []).forEach((c) => { closed[c.po] = c; });
  return !view || view === 'open' ? all.filter((l) => !l.arc) : all.filter((l) => VIEW_TEST[view](l, closed));
}
/** number of POs in a tab (live tabCount) */
export const tabCount = (d, arc, view) => new Set(srcLines(d, arc, view).map((l) => l.po)).size;

/** live matches(): search + every filter except the one being counted (so the counts cascade) */
export function lineMatches(l, f, q, today, skip = '') {
  const v = (k) => (k === skip ? '' : f[k]);
  if (q) {
    const s = String(q).trim().toUpperCase().replace(/^RUH[\s_-]*(?=\d)/, '');
    if (s && ![l.po, l.design, l.colour, l.item, l.sup, l.remark, l.orderBy].map((x) => (x == null ? '' : x)).join(' ').toUpperCase().includes(s)) return false;
  }
  if ((v('sup') && l.sup !== v('sup')) || (v('item') && l.item !== v('item')) || (v('colour') && l.colour !== v('colour'))) return false;
  const st = v('status');
  if (st === 'Open') { if (l.pend <= 0 && (l.hold || 0) <= 0) return false; }
  else if (st === 'Overdue') { if (!isOverdue(l, today)) return false; }
  else if (st === 'Flag') { if (!(l.flags || []).length) return false; }
  else if (st === 'Due7') { if (!(l.pend > 0 && l.exp && l.exp >= today && daysBetween(today, l.exp) <= 7)) return false; }   // home: due this week
  else if (st === 'NoExp') { if (!(l.pend > 0 && !l.exp)) return false; }
  else if (st && l.status !== st) return false;
  if (v('from') && l.date < v('from')) return false;
  if (v('to') && l.date > v('to')) return false;
  return true;
}

/** counts for one filter list (live: each list shows how many lines each choice would give) */
export function counts(lines, f, q, today, field) {
  const n = {};
  lines.forEach((l) => {
    if (!lineMatches(l, f, q, today, field)) return;
    if (field === 'status') {
      n[l.status] = (n[l.status] || 0) + 1;
      if (l.pend > 0 || (l.hold || 0) > 0) n.Open = (n.Open || 0) + 1;
      if (isOverdue(l, today)) n.Overdue = (n.Overdue || 0) + 1;
      if ((l.flags || []).length) n.Flag = (n.Flag || 0) + 1;
      if (l.pend > 0 && l.exp && l.exp >= today && daysBetween(today, l.exp) <= 7) n.Due7 = (n.Due7 || 0) + 1;   // audit #11
      if (l.pend > 0 && !l.exp) n.NoExp = (n.NoExp || 0) + 1;
    } else { const k = l[field === 'sup' ? 'sup' : field]; if (k) n[k] = (n[k] || 0) + 1; }
  });
  return n;
}

/** live lotOf + lot groups: a lot PO counts each design + colour once (its lot pieces); otherwise the Main lines */
export function lotFigures(lines) {
  const out = {};
  const add = (u, x) => { const k = String(u || '').toUpperCase(); const o = (out[k] = out[k] || { u, qty: 0, rec: 0, pen: 0, can: 0 });
    o.qty += x.qty; o.rec += x.rec; o.pen += x.pen; o.can += x.can; };
  if (lines.some((l) => Number(l.lotPcs) > 0)) {
    const g = {};
    lines.forEach((l) => { const k = String(l.design).trim().toUpperCase() + '|' + String(l.colour).trim().toUpperCase();
      (g[k] = g[k] || { lot: 0, lines: [] }).lines.push(l); g[k].lot = Math.max(g[k].lot, Number(l.lotPcs) || 0); });
    Object.values(g).forEach((x) => {
      const done = x.lines.every((l) => l.pend <= 0 && (l.hold || 0) <= 0), allCan = done && x.lines.every((l) => (l.rec || 0) <= 0);
      add('PCS', { qty: x.lot, rec: done && !allCan ? x.lot : 0, pen: done ? 0 : x.lot, can: allCan ? x.lot : 0 });
    });
  } else mainIndexes(lines).map((i) => lines[i]).forEach((l) => add(l.uom, { qty: l.qty || 0, rec: l.rec || 0, pen: (l.pend || 0) + (l.hold || 0), can: l.can || 0 }));   // live markMain
  return Object.values(out).filter((o) => o.qty);
}

/** live poStatus */
export function poStatus(lines, closed) {
  if (closed) return 'Dispute';
  if (lines.some((l) => (l.hold || 0) > 0)) return 'Under Review';
  if (lines.some((l) => l.pend > 0)) return lines.some((l) => (l.rec || 0) > 0 || (l.can || 0) > 0) ? 'Partial' : 'Pending';
  if (lines.every((l) => l.status === 'Received')) return 'Received';
  if (lines.some((l) => (l.flags || []).length)) return 'Closed ⚑';
  if (lines.every((l) => l.status === 'Cancelled')) return 'Cancelled';
  return 'Closed';
}

/** one card per PO from the matching lines, then the live sort; pinned POs first */
export function cards(d, f, q, today, pins = [], view = 'open', arc = []) {
  const all = srcLines(d, arc, view), byPo = {}, closed = {};
  (d.closures || []).forEach((c) => { closed[c.po] = c; });
  enrich(d, view === 'open' ? [] : arc).forEach((l) => { (byPo[l.po] = byPo[l.po] || []).push(l); });   // the whole PO, for its status and lot figures
  const by = {};
  all.forEach((l) => {
    if (!lineMatches(l, f, q, today)) return;
    const g = (by[l.po] = by[l.po] || { po: l.po, date: l.date, sup: l.sup, exp: l.exp, by: l.by, lines: [], pend: 0, closed: closed[l.po] || (l.dispute ? { reason: l.dispute } : null), arc: !!l.arc });
    g.lines.push(l); g.pend += l.pend;
  });
  let cs = Object.values(by).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.po < b.po ? 1 : -1));
  cs.forEach((c) => { const pl = byPo[c.po]; c.status = poStatus(pl, c.closed); c.lot = lotFigures(pl);
    // 10 Dec: with a filter on, the summary Lot counts only the design + colour groups that are shown
    if (c.lines.length < pl.length) { const gk = (l) => String(l.design).trim().toUpperCase() + '|' + String(l.colour).trim().toUpperCase(), ks = new Set(c.lines.map(gk)); c.lotF = lotFigures(pl.filter((l) => ks.has(gk(l)))); }
    c.flagTxt = flagText(pl); c.value = pl.reduce((s, l) => s + (l.qty || 0) * (Number(l.rate) || 0), 0); c.all = pl; });
  cs = sortCards(cs, f.sort, today);
  const pin = new Set(pins);
  return cs.filter((c) => pin.has(c.po)).concat(cs.filter((c) => !pin.has(c.po)));
}
/** live poFlagText: "Excess 5 MTR · Short 2 PCS" */
export function flagText(lines) {
  const ex = {}, sh = {};
  lines.forEach((l) => { if (l.excess) ex[l.uom] = (ex[l.uom] || 0) + l.excess; if (l.short) sh[l.uom] = (sh[l.uom] || 0) + l.short; });
  const t = (o) => Object.keys(o).map((u) => fmtQty(o[u], u)).join(' & ');
  return [Object.keys(ex).length ? 'Excess ' + t(ex) : '', Object.keys(sh).length ? 'Short ' + t(sh) : ''].filter(Boolean).join(' · ');
}
/** live sortPOs0 (ties keep the newest-first order) */
export function sortCards(cs, sort, today) {
  const idx = new Map(cs.map((c, i) => [c.po, i]));
  const by = (fn) => cs.slice().sort((a, b) => fn(a, b) || idx.get(a.po) - idx.get(b.po));
  const due = (c) => c.all.filter((l) => l.pend > 0 && l.exp).map((l) => l.exp).sort()[0] || '9999-12-31';
  const late = (c) => c.all.filter((l) => isOverdue(l, today)).reduce((m, l) => Math.max(m, daysBetween(l.exp, today)), 0);
  const pend = (c) => c.all.reduce((s, l) => s + l.pend + (l.hold || 0), 0);
  switch (sort) {
    case 'old': return cs.slice().reverse();
    case 'due': return by((a, b) => due(a).localeCompare(due(b)));
    case 'late': return by((a, b) => late(b) - late(a));
    case 'pend': return by((a, b) => pend(b) - pend(a));
    case 'value': return by((a, b) => b.value - a.value);
    case 'sup': return by((a, b) => String(a.sup).localeCompare(String(b.sup)));
    case 'po': return by((a, b) => a.po.localeCompare(b.po, undefined, { numeric: true }));
    default: return cs;
  }
}

/** live exportCsv: the same 25 columns, one row per matching line */
export const CSV_HEAD = ['PO Date', 'Po. No.', 'Supplier', 'Design', 'Colour', 'Item', 'Main', 'Remark', 'Ordered', 'UOM', 'Rate', 'Amount', 'Received', 'Cancelled',
  'On Hold', 'Pending', 'Status', 'Red Flag', 'Overdue', 'Expected Delivery', 'Order By', 'Created By', 'Line ID', 'Challan / Invoice (No · Date)', 'GRN Nos'];
export function csv(d, f, q, today, view = 'open', arc = []) {
  const rc = {}; (d.receipts || []).forEach((r) => { (rc[r.line] = rc[r.line] || []).push(r); });
  const cell = (v) => { const s = String(v == null ? '' : v);
    return /[",\n\r]/.test(s) || /^\s*[=+\-@]/.test(s) ? '"' + s.replace(/^(\s*[=+\-@])/, "'$1").replace(/"/g, '""') + '"' : s; };   // audit #50: a formula with spaces in front is made plain text too
  const src = srcLines(d, arc, view), byPo = {}, main = new Set();   // live markMain per PO
  src.forEach((l) => { (byPo[l.po] = byPo[l.po] || []).push(l); });
  Object.values(byPo).forEach((ls) => mainIndexes(ls).forEach((i) => main.add(ls[i].id)));
  const rows = src.filter((l) => lineMatches(l, f, q, today)).map((l) => [l.date, l.po, l.sup, l.design, l.colour, l.item,
    Number(l.lotPcs) > 0 ? 'Lot ' + l.lotPcs : (main.has(l.id) ? 'Y' : ''), l.remark || '', l.qty, l.uom, l.rate ?? '', l.rate != null ? +((l.qty || 0) * l.rate).toFixed(2) : '',
    l.rec, l.can, l.hold, l.pend, l.status, l.flags.join(' · '), isOverdue(l, today) ? 'Yes' : '', l.exp || '', l.orderBy || '', l.by || '', l.id,
    [...new Set((rc[l.id] || []).filter((r) => r.challan).map((r) => r.challan + ((r.challanDate || r.chd) ? ' · ' + (r.challanDate || dMon(r.chd)) : '')))].join(' | '),
    [...new Set((rc[l.id] || []).map((r) => r.grn).filter(Boolean))].join(' | ')].map(cell).join(','));
  return rows.length ? '﻿' + [CSV_HEAD.join(',')].concat(rows).join('\r\n') : '';
}

/** "Order by" names: the Super Admins the server sends (live orderByNames_) + every name already used as Order by on a PO here,
 *  so nobody the Google app had is missing (server Super Admin levels may be fewer than the sheet's). Same name once, A–Z. */
export function orderByList(d) {
  const seen = new Map();
  [...((d && d.form && d.form.orderBy) || []), ...((d && d.lines) || []).map((l) => l.orderBy)].forEach((n) => {
    const t = String(n || '').trim().replace(/\s+/g, ' '); if (t && !seen.has(t.toUpperCase())) seen.set(t.toUpperCase(), t); });
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
