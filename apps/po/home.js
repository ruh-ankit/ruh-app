// Purchase Order — Home (live "Overview" tab): quick cards, summary filters, 8 totals, Open PO status, PO value by month,
// supplier-wise lot received vs pending, top items by pending, overdue lines, recent activity.
// Same rules and numbers as the live renderOverview / ovCascade / lotOf / archStats_; only the code is new.
// overview() decides (pure, tested), homeHtml() draws.
import { enrich, poStatus, isOverdue } from './allpos.js';
import { mainIndexes, photoFor } from './po_doc.js';
import { qtyBlock, howTo } from '../../shared/clean.js';
import { card, tints, rows, icon } from '../../shared/dash.js';
import { settingNum } from '../../shared/settings.js';
import { fmtNum, fmtMoney, fmtDate, fmtQty, unitText, fmtName, fmtStamp, fmtTime } from '../../shared/format.js';

const lotKey = (l) => String(l.design).trim().toUpperCase() + '|' + String(l.colour).trim().toUpperCase();
const r3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const CANCEL_TYPES = ['Cancel', 'Part Cancel', 'Short Close', 'Force Close'];
export const ST_ORDER = ['Received', 'Closed', 'Closed ⚑', 'Partial', 'Under Review', 'Pending', 'Dispute', 'Cancelled'];

/** live lotOf: a lot PO counts each design + colour once on its first line (lot pieces, PCS); any other PO counts its Main lines */
export function withLot(lines) {
  const byPo = {};
  lines.forEach((l) => { (byPo[l.po] = byPo[l.po] || []).push(l); });
  const out = [];
  Object.values(byPo).forEach((ls) => {
    if (ls.some((l) => Number(l.lotPcs) > 0)) {
      const g = {}, order = [];
      ls.forEach((l) => { const k = lotKey(l); if (!g[k]) { g[k] = { lot: 0, lines: [] }; order.push(k); } g[k].lines.push(l); g[k].lot = Math.max(g[k].lot, Number(l.lotPcs) || 0); });
      const first = {};
      order.forEach((k) => { const x = g[k], done = x.lines.every((l) => l.pend <= 0 && (l.hold || 0) <= 0), allCan = done && x.lines.every((l) => (l.rec || 0) <= 0);
        first[x.lines[0].id] = { u: 'PCS', qty: x.lot, rec: done && !allCan ? x.lot : 0, pen: done ? 0 : x.lot, can: allCan ? x.lot : 0, v: 1 }; });
      ls.forEach((l) => out.push({ ...l, lot: first[l.id] || null }));
    } else { const mi = new Set(mainIndexes(ls));   // live markMain: Y/N marks, else the first PCS line of each design + colour, else the first line with no unit
      ls.forEach((l, i) => out.push({ ...l, lot: mi.has(i) ? { u: l.uom, qty: l.qty || 0, rec: l.rec || 0, pen: (l.pend || 0) + (l.hold || 0), can: l.can || 0 } : null })); }
  });
  return out;
}
/** add a quantity under its unit (live addU) */
function addU(o, u, q) { u = String(u || '').trim(); const k = u.toLowerCase(); (o[k] = o[k] || { u, q: 0 }).q += Number(q) || 0; return o; }
/** units: PCS first, then the biggest (live sortU) */
export const sortU = (o) => Object.values(o).filter((x) => r3(x.q)).map((x) => ({ u: x.u, q: r3(x.q) }))
  .sort((a, b) => (a.u.toLowerCase() === 'pcs' ? -1 : b.u.toLowerCase() === 'pcs' ? 1 : b.q - a.q));

/** every figure of the Home screen. f = { sup, from, to }; today = 'YYYY-MM-DD' (IST) */
export function overview(d, f = {}, today) {
  const all = withLot(enrich(d)), closed = {};
  (d.closures || []).forEach((c) => { closed[c.po] = c; });
  const arc = d.arc || { pos: 0 };
  // supplier list with PO counts, following the dates (live ovCascade)
  const supPos = {};
  all.forEach((l) => { if ((!f.from || (l.date && l.date >= f.from)) && (!f.to || (l.date && l.date <= f.to))) (supPos[l.sup] = supPos[l.sup] || new Set()).add(l.po); });
  const sups = Object.keys(supPos).sort().map((s) => ({ name: s, n: supPos[s].size }));
  const a = all.filter((l) => (!f.sup || l.sup === f.sup) && (!f.from || (l.date && l.date >= f.from)) && (!f.to || (l.date && l.date <= f.to)));
  const pos = new Map(); a.forEach((l) => { if (!pos.has(l.po)) pos.set(l.po, []); pos.get(l.po).push(l); });
  const st = {}; ST_ORDER.forEach((k) => { st[k] = 0; });
  pos.forEach((ls, po) => { st[poStatus(ls, closed[po])]++; });
  let val = 0, recVal = 0, penVal = 0, over = 0;
  const L = { qty: {}, rec: {}, pen: {}, can: {} }, Y = { ord: {}, rec: {}, pen: {}, hold: {} }; let g = 0, C = 0, k = 0;
  a.forEach((l) => {
    const rate = Number(l.rate) || 0;
    val += (l.qty || 0) * rate; recVal += (l.rec || 0) * rate; penVal += (l.pend || 0) * rate;
    if (isOverdue(l, today)) over++;
    addU(Y.ord, l.uom, l.qty); addU(Y.rec, l.uom, l.rec); addU(Y.pen, l.uom, l.pend); addU(Y.hold, l.uom, l.hold);
    if (l.lot) { addU(L.qty, l.lot.u, l.lot.qty); addU(L.rec, l.lot.u, l.lot.rec); addU(L.pen, l.lot.u, l.lot.pen); addU(L.can, l.lot.u, l.lot.can); g += l.lot.qty; C += l.lot.rec; k += l.lot.can; }
  });
  const noFilter = !f.sup && !f.from && !f.to, withArc = noFilter && arc.pos > 0;
  // audit #16: fulfilment is worked out on the main lot unit only (metres and pieces are never added together)
  { const mu = Object.keys(L.qty).sort((x, y) => L.qty[y].q - L.qty[x].q)[0]; if (mu !== undefined && Object.keys(L.qty).length > 1) { g = L.qty[mu].q; C = (L.rec[mu] || { q: 0 }).q; k = (L.can[mu] || { q: 0 }).q; } }
  const ful = C > 0 || !sortU(Y.rec).length ? (g - k > 0 ? Math.round((C / (g - k)) * 100) : 0) : null;
  // PO value by month: open lines + archive months (not when one supplier is picked — the archive summary has no suppliers, like live)
  const E = {}; let last = '';
  a.forEach((l) => { if (!l.date) return; const m = l.date.slice(0, 7); E[m] = (E[m] || 0) + (l.qty || 0) * (Number(l.rate) || 0); if (m > last) last = m; });
  if (!f.sup) Object.keys(arc.month || {}).forEach((m) => { if ((f.from && m < f.from.slice(0, 7)) || (f.to && m > f.to.slice(0, 7))) return; E[m] = (E[m] || 0) + Number(arc.month[m]); if (m > last) last = m; });
  const end = f.to ? f.to.slice(0, 7) : last || today.slice(0, 7);
  let [yy, mm] = end.split('-').map(Number); const months = [];
  for (let i = 0; i < 12; i++) { months.unshift({ m: `${yy}-${String(mm).padStart(2, '0')}` }); mm--; if (!mm) { mm = 12; yy--; } }
  months.forEach((x) => { x.v = E[x.m] || 0; });
  // supplier-wise lot (top 10 by lot qty); on hold of Main lines shown apart
  const M = {};
  a.forEach((l) => { if (!l.lot) return; const mk = l.sup + '|' + String(l.lot.u || '').toLowerCase(), p = (M[mk] = M[mk] || { name: l.sup, o: 0, r: 0, p: 0, c: 0, h: 0, u: l.lot.u || '' });   // audit #10: one bar per supplier and unit
    p.o += l.lot.qty; p.r += l.lot.rec; p.p += l.lot.pen; p.c += l.lot.can; if (!l.lot.v) { p.p -= l.hold || 0; p.h += l.hold || 0; } if (p.u !== (l.lot.u || '')) p.u = 'mixed'; });
  const supBars = Object.values(M).sort((x, y) => y.o - x.o).slice(0, 10);
  // top items by pending qty
  const I = {};
  a.forEach((l) => { if (l.pend > 0) { const key = l.item + '||' + (l.uom || ''); (I[key] = I[key] || { n: l.item, u: l.uom || '', v: 0 }).v += l.pend; } });
  const items = Object.values(I).sort((x, y) => y.v - x.v).slice(0, 10), maxU = {};
  items.forEach((x) => { const u = x.u.toLowerCase(); maxU[u] = Math.max(maxU[u] || 1, x.v); });
  items.forEach((x) => { x.w = x.v / maxU[x.u.toLowerCase()]; });
  const overdue = a.filter((l) => isOverdue(l, today)).sort((x, y) => (x.exp < y.exp ? -1 : x.exp > y.exp ? 1 : 0)).slice(0, 10)
    .map((l) => ({ id: l.id, po: l.po, sup: l.sup, design: l.design, colour: l.colour, img: photoFor(l), pend: l.pend, uom: l.uom, exp: l.exp, late: daysBetween(l.exp, today) }));
  // recent activity: the last 10 receive / cancel entries of these lines (newest first)
  const byId = {}; a.forEach((l) => { byId[l.id] = l; });
  const recent = (d.receipts || []).filter((r) => byId[r.line]).slice(-10).reverse()
    .map((r) => { const l = byId[r.line]; return { date: r.date, at: r.at, po: l.po, grn: r.grn || '', design: l.design, type: r.type, flag: r.flag || '', approval: r.approval || '', qty: r.qty, uom: l.uom,
      by: (CANCEL_TYPES.includes(r.type) && r.cancelBy) || r.by || '' }; });
  return {
    sups, quick: { open: all.filter((l) => l.pend > 0).length, over: all.filter((l) => isOverdue(l, today)).length, flag: all.filter((l) => (l.flags || []).length).length },
    // Google Home (1 Dec, T1): Total POs and PO value count the open POs only; archived POs show only in the month chart
    pos: pos.size, posOpen: pos.size, posArc: withArc ? arc.pos : 0, lines: a.length, supCount: new Set(a.map((l) => l.sup)).size,
    value: val, valOpen: val, recVal, penVal, withArc: false, today,
    lotQty: sortU(L.qty), lotRec: sortU(L.rec), lotPen: sortU(L.pen), ord: sortU(Y.ord), rec: sortU(Y.rec), pen: sortU(Y.pen), hold: sortU(Y.hold),
    ful, open: st.Pending + st.Partial + st['Under Review'], st, over, months, supBars, items, overdue, recent,
  };
}

// ---------- dashboard cards (Ankit 30 Nov 2026 10:50: Expand-style grid of small cards; every number opens its list) ----------
const DW = {
  en: { attn: 'Needs attention', allClear: 'All clear — nothing waiting', moreFig: 'All figures and charts', overTop: 'Late lines', quick: 'Quick access', newPo: 'New PO', recv: 'Receive', pend: 'Pending', all: 'All POs', arc: 'Archive', sups: 'Suppliers',
    over: 'Overview', open: 'Open POs', due7: 'Due this week', late: 'Late lines', wait: 'Waiting approval', mine: 'My requests waiting',
    appr: 'Pending approvals', edits: 'Edits', cancels: 'Cancels', closes: 'Close / dispute', issues: 'Goods with a problem', other: 'Other',
    act: 'Activity', toRecv: 'Lines to receive', partial: 'POs partly received', review: 'Lines under review', recvWeek: 'Receipts this week',
    flags: 'Red flags', bySup: 'Supplier', byLine: 'Lines', pay: 'Payments', excess: 'Excess received', short: 'Short closed', dispute: 'Closed with dispute',
    flagLines: 'Lines with a red flag', lateSup: 'late lines', payLater: 'Vendor bills come with the Purchase tab.',
    need: 'Needs action', lateN: 'Late more than {n} days', noExp: 'Open lines without expected date', holdN: 'Goods kept on hold', noneHere: 'Nothing here' },
  hi: { attn: 'ध्यान दें', allClear: 'सब ठीक — कुछ बाकी नहीं', moreFig: 'सारे आँकड़े और चार्ट', overTop: 'देर वाली लाइनें', quick: 'जल्दी काम', newPo: 'नया PO', recv: 'माल आया', pend: 'बाकी', all: 'सभी PO', arc: 'पुराने', sups: 'सप्लायर',
    over: 'एक नज़र', open: 'खुले PO', due7: 'इस हफ़्ते आना है', late: 'देर वाली लाइनें', wait: 'मंज़ूरी बाकी', mine: 'मेरी अर्ज़ी बाकी',
    appr: 'मंज़ूरी के लिए', edits: 'बदलाव', cancels: 'कैंसल', closes: 'बंद / विवाद', issues: 'खराब माल', other: 'और',
    act: 'काम', toRecv: 'आने वाली लाइनें', partial: 'कुछ आए PO', review: 'जाँच में लाइनें', recvWeek: 'इस हफ़्ते माल आया',
    flags: 'गड़बड़ी', bySup: 'सप्लायर', byLine: 'लाइनें', pay: 'भुगतान', excess: 'ज़्यादा आया', short: 'कम में बंद', dispute: 'विवाद से बंद',
    flagLines: 'गड़बड़ी वाली लाइनें', lateSup: 'देर वाली लाइनें', payLater: 'सप्लायर बिल परचेज़ टैब के साथ आएँगे।',
    need: 'ध्यान दें', lateN: '{n} दिन से ज़्यादा देर', noExp: 'बिना आने की तारीख वाली लाइनें', holdN: 'रोका हुआ माल', noneHere: 'कुछ नहीं' },
  bn: { attn: 'নজর দিন', allClear: 'সব ঠিক — কিছু বাকি নেই', moreFig: 'সব হিসাব আর চার্ট', overTop: 'দেরির লাইন', quick: 'দ্রুত কাজ', newPo: 'নতুন PO', recv: 'মাল এল', pend: 'বাকি', all: 'সব PO', arc: 'পুরনো', sups: 'সাপ্লায়ার',
    over: 'এক নজরে', open: 'খোলা PO', due7: 'এই সপ্তাহে আসার কথা', late: 'দেরির লাইন', wait: 'অনুমতি বাকি', mine: 'আমার অনুরোধ বাকি',
    appr: 'অনুমতির জন্য', edits: 'বদল', cancels: 'বাতিল', closes: 'বন্ধ / বিবাদ', issues: 'খারাপ মাল', other: 'অন্য',
    act: 'কাজ', toRecv: 'আসা বাকি লাইন', partial: 'কিছু এসেছে এমন PO', review: 'যাচাইয়ে লাইন', recvWeek: 'এই সপ্তাহে মাল এল',
    flags: 'গোলমাল', bySup: 'সাপ্লায়ার', byLine: 'লাইন', pay: 'পেমেন্ট', excess: 'বেশি এসেছে', short: 'কমে বন্ধ', dispute: 'বিবাদে বন্ধ',
    flagLines: 'গোলমালের লাইন', lateSup: 'দেরির লাইন', payLater: 'সাপ্লায়ার বিল পারচেজ ট্যাবের সঙ্গে আসবে।',
    need: 'নজর দিন', lateN: '{n} দিনের বেশি দেরি', noExp: 'আসার তারিখ ছাড়া লাইন', holdN: 'আটকে রাখা মাল', noneHere: 'কিছু নেই' },
};
/** the PO home cards; data-go values are handled in screens.js (tab:, st:, view:, sup:, act:) */
export function dashHtml(d, lg, today) {
  const w = DW[lg] || DW.en, t = (k, v) => String(w[k] ?? DW.en[k]).replace('{n}', v ?? '');
  today = today || new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const all = enrich(d), open = all.filter((l) => l.pend > 0 || (l.hold || 0) > 0), closed = {};
  (d.closures || []).forEach((c) => { closed[c.po] = c; });
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const late = all.filter((l) => isOverdue(l, today)), redDays = settingNum('Pending Red Days', 15);
  const due7 = all.filter((l) => l.pend > 0 && l.exp && l.exp >= today && days(today, l.exp) <= 7).length;
  const openPos = new Set(open.map((l) => l.po)).size, byPo = {};
  all.forEach((l) => { (byPo[l.po] = byPo[l.po] || []).push(l); });
  const partialPos = Object.keys(byPo).filter((p) => poStatus(byPo[p], closed[p]) === 'Partial').length;   // live poStatus
  const sa = !!(d.can && d.can.super), reqs = d.requests || [], byId = {}; all.forEach((l) => { byId[l.id] = l; });
  const held = (d.receipts || []).filter((r) => r.type === 'Received with Issue' && (r.approval || 'Pending') === 'Pending');   // audit #31: the same count as the bell and the Waiting tab
  const kindN = (re) => reqs.filter((r) => re.test(String(r.kind || ''))).length;
  const mineWait = (d.mine || []).filter((r) => r.status === 'Pending').length;
  const weekAgo = new Date(Date.parse(today) - 6 * 864e5).toISOString().slice(0, 10);
  const recvWeek = (d.receipts || []).filter((r) => byId[r.line] && r.date >= weekAgo && /^(Full|Partial|Received)/.test(r.type || '')).length;
  const lateBySup = {}; late.forEach((l) => { if (l.sup) lateBySup[l.sup] = (lateBySup[l.sup] || 0) + 1; });   // audit #37: no row when the vendor name is hidden
  const supRows = Object.keys(lateBySup).sort((a, b) => lateBySup[b] - lateBySup[a]).slice(0, 5).map((s) => ({ n: lateBySup[s], label: fmtName(s) + ' · ' + t('lateSup'), go: 'sup:' + s, tone: 'red' }));
  const pos = (f) => new Set(all.filter(f).map((l) => l.po)).size;
  const can = d.can || {}, lv = d.level || 'Viewer';
  // Home (Ankit 08:26, Look Spec): one title row with ONE main button, 4 key numbers, one "Needs attention" list (only what is not zero).
  // Every number keeps its old data-go hook; the Activity counts move into the "All figures" fold.
  const hero = `<div class="ph-hero">${can.create ? `<button class="btn-main" id="on" data-go="act:new">${icon('plus', 18)} ${esc(t('newPo'))}</button>` : ''}
    ${lv !== 'Viewer' ? `<button class="${can.create ? 'ph-soft' : 'btn-main'}" id="hgrn" data-go="act:grn">${icon('receive', 18)} ${esc(t('recv'))}</button>` : ''}</div>`;
  const strip = tints([{ n: openPos, label: t('open'), tone: 'mist', go: 'st:Open' }, { n: due7, label: t('due7'), tone: 'sand', go: 'st:Due7' },
    { n: late.length, label: t('late'), tone: 'rose', go: 'st:Overdue' },
    sa ? { n: reqs.length + held.length, label: t('wait'), tone: 'sage', go: 'tab:wait' } : { n: mineWait, label: t('mine'), tone: 'sage', go: 'tab:mine' }]);
  const attnRows = [
    ...(sa ? [{ n: kindN(/edit/i), label: t('edits'), go: 'tab:wait' }, { n: kindN(/cancel|short/i), label: t('cancels'), go: 'tab:wait' },
      { n: kindN(/close|dispute/i), label: t('closes'), go: 'tab:wait' }, { n: reqs.length - kindN(/edit|cancel|short|close|dispute/i), label: t('other'), go: 'tab:wait' }] : []),
    { n: held.length, label: t('holdN'), go: sa ? 'tab:wait' : 'st:Under Review', tone: 'amber' },
    { n: late.filter((l) => days(l.exp, today) > redDays).length, label: t('lateN', redDays), go: 'st:Overdue|late', tone: 'red' },
    { n: pos((l) => l.excess > 0), label: t('excess'), go: 'view:excess', tone: 'red' }, { n: pos((l) => l.short > 0), label: t('short'), go: 'view:short', tone: 'amber' },
    { n: pos((l) => l.forced > 0 || !!closed[l.po]), label: t('dispute'), go: 'view:dispute', tone: 'red' },
    { n: all.filter((l) => (l.flags || []).length).length, label: t('flagLines'), go: 'st:Flag', tone: 'red' },
    { n: all.filter((l) => l.pend > 0 && !l.exp).length, label: t('noExp'), go: 'st:NoExp', tone: 'amber' },
  ].filter((r) => r.n);
  const attn = card('flags', 'flag', t('attn'), attnRows.length ? rows(attnRows) : `<p class="muted">✓ ${esc(t('allClear'))}</p>`).html;
  const activity = card('activity', 'list', t('act'), rows([{ n: open.filter((l) => l.pend > 0).length, label: t('toRecv'), go: 'st:Open' }, { n: due7, label: t('due7'), go: 'st:Due7' },
    { n: partialPos, label: t('partial'), go: 'st:Partial' }, { n: all.filter((l) => (l.hold || 0) > 0).length, label: t('review'), go: 'st:Under Review', tone: 'amber' },
    { n: recvWeek, label: t('recvWeek'), go: 'tab:all', tone: 'green' }])).html;
  return { hero, strip, attn, activity, t, sups: supRows.map((r) => ({ s: r.go.slice(4), n: r.n })),
    nums: { due7, noExp: all.filter((l) => l.pend > 0 && !l.exp).length, wait: sa ? reqs.length + held.length : mineWait, waitGo: sa ? 'tab:wait' : 'tab:mine' } };
}

// ---------- drawing ----------
const W = {
  en: { hello: 'Good day', create: 'Create new PO', createS: 'Order from a supplier', recv: 'Receive goods', waiting: 'items waiting', overT: 'Overdue', overS: 'lines late',
    flagT: 'Red flags', flagS: 'items need attention', summary: 'Summary', sup: 'Supplier', allSup: 'All suppliers', from: 'From date', to: 'To date', clear: 'Clear', reload: 'Reload latest data', filter: 'Filter',
    tPo: 'Total POs', tVal: 'PO Value', tLot: 'Lot Qty', tFul: 'Fulfilment', tRec: 'Lot Received', tPen: 'Lot Pending', tOpen: 'Open POs', tOver: 'Overdue Lines',
    open: 'open', archived: 'archived', lines: 'lines', suppliers: 'suppliers', openVal: 'Open POs', recVal: 'Received value', allLines: 'All lines', onHold: 'on hold',
    fulS: 'Lot received ÷ (lot − cancelled)', fulNo: 'No lot yet', pending: 'pending', partial: 'partial', review: 'under review', pastExp: 'past expected delivery',
    stT: 'Open PO Status', stS: 'POs still being received (completed ones are in the Archive)', moT: 'PO Value by Month', moS: 'Total order value (₹) by PO date – last 12 months, including archived POs',
    suT: 'Supplier-wise Lot Received vs Pending', suS: 'Top 10 suppliers by lot qty (main item of each PO)', lgR: 'Received', lgP: 'Pending', lgH: 'On Hold', lgC: 'Cancelled',
    itT: 'Top Items by Pending Qty', itS: 'Items with the most quantity still to receive', ovT: 'Overdue Lines', ovS: 'Expected delivery passed, quantity still pending',
    acT: 'Recent Activity', acS: 'Latest receive and cancel entries', noData: 'No data', nothingPend: 'Nothing pending 🎉', noOver: 'No overdue lines', noAct: 'No activity yet',
    hPo: 'PO No.', hSup: 'Supplier', hDes: 'Design', hCol: 'Colour', hPen: 'Pending', hExp: 'Expected', hLate: 'Late', hDate: 'Date', hType: 'Type', hQty: 'Qty', hBy: 'By', rcvBtn: 'Receive', d: 'd',
    noRates: 'Rates are hidden for you', ty: { Full: 'Full', Partial: 'Partial', Cancel: 'Cancel', 'Part Cancel': 'Part Cancel', 'Short Close': '⚑ Short closed', 'Force Close': '⚑ Closed – dispute', 'Force Close (Reopened)': 'Reopened', 'Received with Issue': 'Issue' },
    ap: { Pending: 'Under Review', Accepted: 'Accepted', Returned: 'Returned', Cancelled: 'Cancelled' }, excess: 'Excess' },
  hi: { hello: 'नमस्ते', create: 'नया PO बनाएँ', createS: 'सप्लायर को ऑर्डर', recv: 'माल आया', waiting: 'आइटम बाकी', overT: 'देर वाले', overS: 'लाइन देर से',
    flagT: 'गड़बड़ (⚑)', flagS: 'आइटम देखने हैं', summary: 'सारांश', sup: 'सप्लायर', allSup: 'सभी सप्लायर', from: 'इस तारीख से', to: 'इस तारीख तक', clear: 'साफ़ करें', reload: 'नया डेटा लाएँ', filter: 'फ़िल्टर',
    tPo: 'कुल PO', tVal: 'PO रकम', tLot: 'लॉट', tFul: 'पूरा हुआ', tRec: 'लॉट आया', tPen: 'लॉट बाकी', tOpen: 'खुले PO', tOver: 'देर वाली लाइन',
    open: 'खुले', archived: 'पुराने', lines: 'लाइन', suppliers: 'सप्लायर', openVal: 'खुले PO', recVal: 'आए माल की रकम', allLines: 'सभी लाइन', onHold: 'रोका',
    fulS: 'लॉट आया ÷ (लॉट − कैंसल)', fulNo: 'अभी कोई लॉट नहीं', pending: 'बाकी', partial: 'कुछ आया', review: 'रोका', pastExp: 'आने की तारीख निकल गई',
    stT: 'खुले PO की स्थिति', stS: 'जिन PO का माल अभी आ रहा है (पूरे हुए पुराने में हैं)', moT: 'महीने के हिसाब से PO रकम', moS: 'PO तारीख से कुल रकम (₹) – पिछले 12 महीने, पुराने PO भी',
    suT: 'सप्लायर के हिसाब से लॉट: आया / बाकी', suS: 'लॉट के हिसाब से टॉप 10 सप्लायर (हर PO का मेन आइटम)', lgR: 'आया', lgP: 'बाकी', lgH: 'रोका', lgC: 'कैंसल',
    itT: 'सबसे ज़्यादा बाकी आइटम', itS: 'जिन आइटम का सबसे ज़्यादा माल आना बाकी है', ovT: 'देर वाली लाइन', ovS: 'आने की तारीख निकल गई, माल बाकी',
    acT: 'हाल का काम', acS: 'आखिरी माल आया / कैंसल एंट्री', noData: 'कुछ नहीं', nothingPend: 'कुछ बाकी नहीं 🎉', noOver: 'कोई देर नहीं', noAct: 'अभी कुछ नहीं',
    hPo: 'PO नं.', hSup: 'सप्लायर', hDes: 'डिज़ाइन', hCol: 'रंग', hPen: 'बाकी', hExp: 'आने की तारीख', hLate: 'देर', hDate: 'तारीख', hType: 'किस्म', hQty: 'मात्रा', hBy: 'किसने', rcvBtn: 'माल आया', d: 'दिन',
    noRates: 'रेट आपके लिए छिपे हैं', ty: { Full: 'पूरा', Partial: 'कुछ', Cancel: 'कैंसल', 'Part Cancel': 'कुछ कैंसल', 'Short Close': '⚑ कम आकर बंद', 'Force Close': '⚑ विवाद से बंद', 'Force Close (Reopened)': 'फिर खुला', 'Received with Issue': 'गड़बड़' },
    ap: { Pending: 'रोका', Accepted: 'ले लिया', Returned: 'वापस', Cancelled: 'कैंसल' }, excess: 'ज़्यादा' },
  bn: { hello: 'নমস্কার', create: 'নতুন PO বানান', createS: 'সাপ্লায়ারকে অর্ডার', recv: 'মাল এসেছে', waiting: 'আইটেম বাকি', overT: 'দেরি', overS: 'লাইন দেরিতে',
    flagT: 'গোলমাল (⚑)', flagS: 'আইটেম দেখতে হবে', summary: 'সারাংশ', sup: 'সাপ্লায়ার', allSup: 'সব সাপ্লায়ার', from: 'এই তারিখ থেকে', to: 'এই তারিখ পর্যন্ত', clear: 'মুছুন', reload: 'নতুন ডেটা আনুন', filter: 'ফিল্টার',
    tPo: 'মোট PO', tVal: 'PO টাকা', tLot: 'লট', tFul: 'পূর্ণ হয়েছে', tRec: 'লট এসেছে', tPen: 'লট বাকি', tOpen: 'খোলা PO', tOver: 'দেরির লাইন',
    open: 'খোলা', archived: 'পুরনো', lines: 'লাইন', suppliers: 'সাপ্লায়ার', openVal: 'খোলা PO', recVal: 'আসা মালের টাকা', allLines: 'সব লাইন', onHold: 'আটকে',
    fulS: 'লট এসেছে ÷ (লট − বাতিল)', fulNo: 'এখনও লট নেই', pending: 'বাকি', partial: 'কিছু এসেছে', review: 'আটকে', pastExp: 'আসার তারিখ পেরিয়ে গেছে',
    stT: 'খোলা PO-র অবস্থা', stS: 'যে PO-র মাল এখনও আসছে (পূর্ণগুলো পুরনোতে)', moT: 'মাস অনুযায়ী PO টাকা', moS: 'PO তারিখ ধরে মোট টাকা (₹) – গত 12 মাস, পুরনো PO সহ',
    suT: 'সাপ্লায়ার অনুযায়ী লট: এসেছে / বাকি', suS: 'লট অনুযায়ী সেরা 10 সাপ্লায়ার (প্রতি PO-র মেন আইটেম)', lgR: 'এসেছে', lgP: 'বাকি', lgH: 'আটকে', lgC: 'বাতিল',
    itT: 'সবচেয়ে বেশি বাকি আইটেম', itS: 'যে আইটেমের সবচেয়ে বেশি মাল আসা বাকি', ovT: 'দেরির লাইন', ovS: 'আসার তারিখ পেরিয়েছে, মাল বাকি',
    acT: 'সাম্প্রতিক কাজ', acS: 'শেষ মাল আসা / বাতিল এন্ট্রি', noData: 'কিছু নেই', nothingPend: 'কিছু বাকি নেই 🎉', noOver: 'কোনো দেরি নেই', noAct: 'এখনও কিছু নেই',
    hPo: 'PO নং', hSup: 'সাপ্লায়ার', hDes: 'ডিজাইন', hCol: 'রং', hPen: 'বাকি', hExp: 'আসার তারিখ', hLate: 'দেরি', hDate: 'তারিখ', hType: 'ধরন', hQty: 'পরিমাণ', hBy: 'কে', rcvBtn: 'মাল এসেছে', d: 'দিন',
    noRates: 'রেট আপনার জন্য লুকোনো', ty: { Full: 'পুরো', Partial: 'কিছু', Cancel: 'বাতিল', 'Part Cancel': 'কিছু বাতিল', 'Short Close': '⚑ কম এসে বন্ধ', 'Force Close': '⚑ বিবাদে বন্ধ', 'Force Close (Reopened)': 'আবার খোলা', 'Received with Issue': 'গোলমাল' },
    ap: { Pending: 'আটকে', Accepted: 'নেওয়া হল', Returned: 'ফেরত', Cancelled: 'বাতিল' }, excess: 'বেশি' },
};
export const HOME_WORDS = W;
// 28 Dec 2026 (Ankit "build" on the mock): dark band, Do next cards, Late by supplier
const PW = {
  en: { needs: 'Needs you today', doNext: 'Do next', chase: 'Chase {k}', chaseWhy: 'Late lines, the most of all.', due7T: 'Confirm this week', due7Why: 'Lines due in the next 7 days.',
    noExpT: 'Add expected date', noExpWhy: 'Open lines with no date.', waitWhy: 'Requests waiting for a yes or no.', openList: 'Open list', open1: 'Open', bySup: 'Late by supplier' },
  hi: { needs: 'आज आपका ध्यान चाहिए', doNext: 'अब यह करें', chase: '{k} से पूछें', chaseWhy: 'देर की लाइनें, सबसे ज़्यादा।', due7T: 'इस हफ़्ते की पक्की करें', due7Why: 'अगले 7 दिन में आने वाली लाइनें।',
    noExpT: 'आने की तारीख डालें', noExpWhy: 'बिना तारीख की खुली लाइनें।', waitWhy: 'हाँ या ना का इंतज़ार।', openList: 'सूची खोलें', open1: 'खोलें', bySup: 'सप्लायर के हिसाब से देर' },
  bn: { needs: 'আজ আপনার নজর দরকার', doNext: 'এখন এটা করুন', chase: '{k}-কে তাগাদা দিন', chaseWhy: 'দেরির লাইন, সবচেয়ে বেশি।', due7T: 'এই সপ্তাহের নিশ্চিত করুন', due7Why: 'আগামী ৭ দিনে আসার লাইন।',
    noExpT: 'আসার তারিখ দিন', noExpWhy: 'তারিখ ছাড়া খোলা লাইন।', waitWhy: 'হ্যাঁ বা না-র অপেক্ষায়।', openList: 'তালিকা খুলুন', open1: 'খুলুন', bySup: 'সাপ্লায়ার অনুযায়ী দেরি' },
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtN = (n) => fmtNum(Math.round(Number(n) || 0));
const fmtQ = fmtNum;
/** live fmtL: ₹ with Cr / L */
export const fmtL = (n) => fmtMoney(Math.round(n), { short: true });   // short money on dashboard cards only
const uText = (us) => us.map((x) => fmtQty(x.q, x.u)).join(' · ');
/** one big number + unit; other units as a small grey "+ …" line (clean-screen rule 3, never stacked) */
const uHtml = (us) => { if (!us.length) return '0'; const b = qtyBlock(Object.fromEntries(us.map((x) => [x.u || '', x.q]))); return b.big + (b.more ? `<i class="ovm2">${b.more}</i>` : ''); };
const dmy = (s) => fmtDate(s);
const ST_CLS = { Pending: '#C9A227', Partial: '#5B8DB8', 'Under Review': '#B7791F', Received: '#2E7D32', Closed: '#7A7A7A', 'Closed ⚑': '#B3261E', Dispute: '#8E244D', Cancelled: '#BDB5AA' };
const C = { done: '#2E7D32', pend: '#C9A227', hold: '#B7791F', can: '#BDB5AA' };

export const HOME_CSS = `.ph-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}.ph-hero{display:flex;gap:10px;align-items:center}.ph-hero button{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 20px;border-radius:24px;font-weight:600}.ph-soft{background:#F4E9EC;color:var(--maroon);border:0}.ph .dtints{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.ph .dtints .dt{min-height:96px;padding:16px 18px;border-radius:16px;align-items:flex-start;justify-content:space-between}.ph .dtints .dt b{font-size:30px;line-height:1}.ph-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:14px;align-items:start}.ph-two .dcard{margin:0}.ph-row{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line,#EDE6DD)}.ph-row:first-of-type{border-top:0}.ph-row img{width:44px;height:54px;object-fit:cover;border-radius:10px;flex:none}.ph-m{display:grid;gap:3px;min-width:0;flex:1}.ph-m small,.ph-q small{font-size:12px;color:var(--mute)}.ph-q{display:grid;gap:4px;justify-items:end;text-align:right;white-space:nowrap}.ph-q small.ovbad{color:var(--red)}.ph-link{background:none;border:0;color:var(--maroon);font-weight:600;padding:10px 0 0;min-height:0}.ph-more{background:var(--card,#fff);border-radius:16px;box-shadow:0 1px 2px rgba(43,36,33,.05),0 4px 16px rgba(43,36,33,.05);padding:14px 18px}.ph-more>summary{display:flex;align-items:center;gap:10px;cursor:pointer;list-style:none;font-weight:600;min-height:32px}.ph-more>summary::-webkit-details-marker{display:none}.ph-more>summary .ic{color:var(--maroon);background:#F4E9EC;border-radius:10px;padding:6px;box-sizing:content-box}.ph-more>summary i{margin-left:auto;font-style:normal;color:var(--mute);transition:transform .15s}.ph-more[open]>summary i{transform:rotate(90deg)}@media (max-width:760px){.ph .dtints{grid-template-columns:1fr 1fr}.ph .dtints .dt{min-height:80px}.ph .dtints .dt b{font-size:26px}.ph-two{grid-template-columns:1fr}.ph-hero #on{position:fixed;right:16px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:7;box-shadow:0 6px 16px rgba(107,30,50,.28)}.ph-hero #hgrn{display:none}.ph{padding-bottom:72px}}.ovq{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ovq button{height:auto;min-height:74px;display:grid;gap:2px;text-align:left;padding:10px 12px;border-radius:var(--r)}
.ovq b{font-size:15px}.ovq small{font-size:12px;color:var(--gold)}.ovq .n{font-size:16px;font-weight:700}.ovq .red .n{color:var(--red)}
.ovf{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) auto;gap:8px;align-items:end}.ovf label{display:grid;gap:2px;font-size:12px;color:var(--mute);min-width:0}.ovf input,.ovf select{min-width:0;min-height:36px}
.ovk{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.ovk .card{padding:10px 12px}.ovk .v{font-size:16px;font-weight:700;line-height:1.25}.ovk .s{font-size:11.5px;color:#6b625a}
.ovu{font-size:11px;color:#6b625a;font-weight:400}.ovg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ovg h3{margin:0;font-size:15px}.ovg .cs{font-size:11.5px;color:#6b625a;margin-bottom:8px}
.ovst{display:flex;height:22px;border-radius:6px;overflow:hidden;margin:6px 0}.ovsr{display:grid;grid-template-columns:1fr auto auto;gap:2px 14px;font-size:13px}
.ovsr i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}.ovm{display:grid;grid-template-columns:repeat(12,1fr);gap:3px;align-items:end;height:130px}
.ovm div{display:flex;flex-direction:column;justify-content:flex-end;height:100%;text-align:center;font-size:9px}.ovm b{display:block;background:var(--maroon);border-radius:3px 3px 0 0}
.ovml{display:grid;grid-template-columns:repeat(12,1fr);gap:3px;font-size:10px;text-align:center;color:#6b625a}
.ovh{display:grid;grid-template-columns:minmax(70px,34%) 1fr auto;gap:6px;align-items:center;font-size:12.5px;margin:3px 0}.ovh .lb{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ovh .tr{display:flex;height:14px;border-radius:4px;overflow:hidden;background:#f3eee6}.ovlg{display:flex;gap:10px;flex-wrap:wrap;font-size:11.5px;margin-bottom:4px}.ovlg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px}
.ovg>.card,.ovk>.card{min-width:0}.ovt{width:100%;border-collapse:collapse;font-size:12.5px}.ovt th{text-align:left;color:var(--gold);font-weight:600;font-size:11px;padding:4px}.ovt td{padding:5px 4px;border-top:1px solid var(--sand);vertical-align:top}
.ovt .num{text-align:right;white-space:nowrap}.ovw{overflow-x:auto}.ovbad{color:var(--red);font-weight:700}.ovtag{display:inline-block;border-radius:8px;padding:0 6px;font-size:11px;background:#f3eee6}
details.ovfw>summary{list-style:none;display:flex;justify-content:space-between;align-items:center;cursor:pointer;margin-top:4px}details.ovfw>summary::-webkit-details-marker{display:none}details.ovfw[open]>summary{margin-bottom:8px}
#hkpi{cursor:pointer}#hkpi:not(.show) .s{display:none}.ovsm{display:none}.ovli{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line,#EDE6DD)}.ovli:first-child{border-top:0}
.ovli>span{display:grid;gap:2px;min-width:0}.ovli small{font-size:12px;color:var(--mute)}.ovli .num{text-align:right;white-space:nowrap;display:grid;gap:4px;justify-items:end}
.ph-band{background:#4A1420;border-radius:18px;padding:22px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between}
.ph-bl{flex:1 1 280px;min-width:0;display:grid;gap:8px}.ph-bl>small{color:#E3C792;font-weight:600;font-size:13px}
.ph .ph-band .sm-brief{background:none;border:0;padding:0;box-shadow:none}.ph .ph-band .sm-brief p{font-size:24px;line-height:1.25;color:#fff}.ph .ph-band .sm-brief small{color:#EBDCD0}
.ph .ph-band .sm-brief .chip{background:transparent!important;border:1px solid #B98F97;color:#fff!important}
.ph .ph-band .ph-hero button{border-radius:999px;box-shadow:none}.ph .ph-band .ph-hero .btn-main{background:#fff!important;color:#4A1420!important;border:0}
.ph .ph-band .ph-hero .ph-soft{background:transparent!important;color:#fff!important;border:1px solid #B98F97}
.ph-h3{font-size:15px;font-weight:600;margin:4px 0 -4px;color:#221B18}
.ph-do{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.ph-dc{display:flex;flex-direction:column;gap:4px;text-align:left;background:#fff;border:1px solid #EFE7DB;border-radius:16px;padding:16px;font:inherit;color:inherit;cursor:pointer;min-height:0}
.ph .ph-dc,.ph .ph-dc.red,.ph .ph-dc.amber{background:#fff}
.ph-dc b{font-size:26px;font-weight:600;line-height:1.1}.ph-dc.red b{color:#A8322A}.ph-dc.amber b{color:#8A5A00}
.ph-dc strong{font-size:15px;font-weight:600}.ph-dc span{font-size:13px;color:#6B625A;flex:1}
.ph-dc em{font-style:normal;margin-top:8px;min-height:40px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:999px;border:1px solid #D9C7A3;color:#6B1E2E;font-weight:600;font-size:14px}
.ph-dc:first-child em{background:#6B1E2E;border-color:#6B1E2E;color:#fff}
.ph-kr{display:grid;grid-template-columns:36px 1fr auto;gap:12px;align-items:center;width:100%;background:none;border:0;border-top:1px solid var(--line,#EDE6DD);border-radius:0;padding:10px 0;min-height:56px;font:inherit;color:inherit;cursor:pointer;text-align:left}
.ph-kr:first-of-type{border-top:0}
.ph-av{width:36px;height:36px;border-radius:99px;background:#F6EEE9;color:#6B1E2E;font-weight:600;display:flex;align-items:center;justify-content:center}
.ph-kn{font-weight:600;display:grid;gap:6px;min-width:0}.ph-bar{display:block;height:5px;border-radius:99px;background:#F3ECE2}.ph-bar span{display:block;height:5px;border-radius:99px;background:#A8322A}
.ph-kr b{color:#A8322A;font-weight:600;white-space:nowrap}
@media (min-width:761px){.ph-two{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}}
@media (max-width:760px){.ovpc{display:none}.ovsm{display:block}.ovk{grid-template-columns:1fr 1fr}.ovg{grid-template-columns:1fr}.ovf{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.ovf label:first-child{grid-column:1/-1}.ovq b{font-size:13.5px}}`;

/** the Home screen. o = overview(); words lw; stName(status) translates; d for ticks; f = filter; lg = language */
/** audit #24: Receive shows only to people who may receive, and never on a PO closed with a dispute */
const mayRcv = (d, po) => d.level !== 'Viewer' && !(d.can && d.can.receive === false) && !(d.closures || []).some((c) => c.po === po);
export function homeHtml(o, d, f, lg, stName, name, brief = '') {
  const w = W[lg] || W.en, t = (k) => w[k] ?? W.en[k], rates = d.rates !== false, vendors = d.vendors !== false;
  const tyName = (r) => { const base = (t('ty') || {})[r.type] || r.type;
    if (r.type === 'Received with Issue') { const ap = r.approval || 'Pending'; return `<span class="ovtag" style="background:#FFF3D6">${esc(base)}</span> <span class="ovtag">${esc((t('ap') || {})[ap] || ap)}</span>`; }
    const fl = /^EXCESS/.test(r.flag) ? ` <span class="ovbad">⚑ ${esc(t('excess'))}${esc(r.flag.replace(/^EXCESS/, ''))}</span>` : '';
    return `<span class="ovtag">${esc(base)}</span>${fl}`; };
  const kpi = (k, v, s, cls = '') => `<div class="card"${cls}><div class="label">${esc(t(k))}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
  const D = dashHtml(d, lg, o.today)   /* audit #39: the same day as the figures above */, fon = !!(f.sup || f.from || f.to);
  const late5 = o.overdue.slice(0, 5).map((x) => `<div class="ph-row">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy">` : ''}<span class="ph-m"><span><b>${esc(x.po)}</b> · ${esc(x.design)} · ${esc(fmtName(x.colour))}</span>
      <small>${vendors ? esc(fmtName(x.sup)) + ' · ' : ''}${esc(t('hExp'))} ${dmy(x.exp)}</small></span>
    <span class="ph-q"><b>${fmtQty(x.pend, x.uom)}</b><small class="ovbad">${x.late}${esc(t('d'))}</small>${mayRcv(d, x.po) ? `<button class="chip" data-hrcv="${esc(x.po)}">${esc(t('rcvBtn'))}</button>` : ''}</span></div>`).join('');
  const pw = PW[lg] || PW.en, top = D.sups[0], maxS = Math.max(1, ...D.sups.map((x) => x.n));
  const doC = (go, tone, n, title, why, btn) => `<button class="ph-dc ${tone}" data-go="${esc(go)}"><b>${fmtN(n)}</b><strong>${esc(title)}</strong><span>${esc(why)}</span><em>${esc(btn)}</em></button>`;
  const todo = [vendors && top ? doC('sup:' + top.s, 'red', top.n, pw.chase.replace('{k}', fmtName(top.s)), pw.chaseWhy, pw.openList) : '',
    D.nums.due7 ? doC('st:Due7', 'amber', D.nums.due7, pw.due7T, pw.due7Why, pw.openList) : '',
    D.nums.noExp ? doC('st:NoExp', '', D.nums.noExp, pw.noExpT, pw.noExpWhy, pw.openList) : '',
    D.nums.wait ? doC(D.nums.waitGo, 'amber', D.nums.wait, D.t('wait'), pw.waitWhy, pw.open1) : ''].filter(Boolean);
  return `<div class="ph" style="display:grid;gap:14px;min-width:0">
  <section class="ph-band"><div class="ph-bl"><small>${esc(pw.needs)}${name ? ' · ' + esc(name) : ''}</small>${brief}</div>${D.hero}</section>
  ${todo.length ? `<h4 class="ph-h3">${esc(pw.doNext)}</h4><div class="ph-do">${todo.join('')}</div>` : ''}
  ${D.strip}
  <div class="ph-two"><section class="dcard" data-card="late"><h4>${icon('clock', 18)}<span>${esc(D.t('overTop'))}</span></h4>${late5 || `<p class="muted">✓ ${esc(t('noOver'))}</p>`}
    ${o.overdue.length > 5 ? `<button class="ph-link" data-go="st:Overdue">${esc(D.t('all'))} (${o.overdue.length}) ›</button>` : ''}</section>
    ${vendors && D.sups.length ? `<section class="dcard" data-card="latesup"><h4>${icon('flag', 18)}<span>${esc(pw.bySup)}</span></h4>${D.sups.map((x) => `<button class="ph-kr" data-go="sup:${esc(x.s)}"><span class="ph-av">${esc(fmtName(x.s).slice(0, 1))}</span><span class="ph-kn">${esc(fmtName(x.s))}<span class="ph-bar"><span style="width:${Math.round((x.n / maxS) * 100)}%"></span></span></span><b>${fmtN(x.n)}</b></button>`).join('')}</section>` : D.attn}</div>
  ${vendors && D.sups.length ? D.attn : ''}
  <details class="ph-more" id="hmore"${fon ? ' open' : ''}><summary>${icon('chart', 18)}<span>${esc(D.t('moreFig'))}</span><i>›</i></summary><div style="display:grid;gap:10px;margin-top:10px">
  ${D.activity}
  <details class="ovfw"${(f.sup || f.from || f.to) ? ' open' : ''}><summary><span class="label">${esc(t('summary'))}</span><span class="chip${(f.sup || f.from || f.to) ? ' on' : ''}">${esc(t('filter'))}${(f.sup || f.from || f.to) ? ' · ' + [f.sup, f.from, f.to].filter(Boolean).length : ''}</span></summary>
  <div class="card ovf">
    ${vendors ? `<label>${esc(t('sup'))}<select data-hf="sup"><option value="">${esc(t('allSup'))}</option>${o.sups.map((s) => `<option value="${esc(s.name)}"${f.sup === s.name ? ' selected' : ''}>${esc(fmtName(s.name))} (${s.n})</option>`).join('')}</select></label>` : '<span></span>'}
    <label>${esc(t('from'))}<input type="date" data-hf="from" value="${esc(f.from || '')}"></label>
    <label>${esc(t('to'))}<input type="date" data-hf="to" value="${esc(f.to || '')}"></label>
    <div style="display:flex;gap:6px"><button id="hclr">${esc(t('clear'))}</button><button id="hrl" title="${esc(t('reload'))}" aria-label="${esc(t('reload'))}">↻</button></div>
  </div></details>
  <div class="ovk" id="hkpi">
    ${kpi('tPo', fmtN(o.pos), o.withArc ? `${fmtN(o.posOpen)} ${esc(t('open'))} · ${fmtN(o.posArc)} ${esc(t('archived'))}` : `${fmtN(o.lines)} ${esc(t('lines'))} · ${o.supCount} ${esc(t('suppliers'))}`)}
    ${kpi('tVal', rates ? fmtL(o.value) : '—', rates ? (o.withArc ? `${esc(t('openVal'))} ${fmtL(o.valOpen)}` : `${esc(t('recVal'))} ${fmtL(o.recVal)}`) : esc(t('noRates')))}
    ${kpi('tLot', uHtml(o.lotQty), `${esc(t('allLines'))}: ${esc(uText(o.ord) || '0')}`)}
    ${kpi('tFul', o.ful === null ? '—' : o.ful + '%', esc(o.ful === null ? t('fulNo') : t('fulS')))}
    ${kpi('tRec', uHtml(o.lotRec), `${esc(t('allLines'))}: ${esc(uText(o.rec) || '0')}`)}
    ${kpi('tPen', uHtml(o.lotPen), `${esc(t('allLines'))}: ${esc(uText(o.pen) || '0')}${o.hold.length ? ' · ' + esc(t('onHold')) + ' ' + esc(uText(o.hold)) : ''}${rates ? ' · ' + fmtL(o.penVal) : ''}`)}
    ${kpi('tOpen', fmtN(o.open), `${o.st.Pending} ${esc(t('pending'))} · ${o.st.Partial} ${esc(t('partial'))}${o.st['Under Review'] ? ' · ' + o.st['Under Review'] + ' ' + esc(t('review')) : ''}`)}
    ${kpi('tOver', fmtN(o.over), `${fmtN(o.over)} ${esc(t('lines'))} ${esc(t('pastExp'))}`, o.over ? ' style="border-color:#f0c9c6"' : '')}
  </div>
  <div class="ovg">
    <button class="ph-link" data-hrep="1" style="grid-column:1/-1;text-align:left">${icon('chart', 18)} ${esc({ hi: 'चार्ट और पूरी सूची रिपोर्ट में हैं', bn: 'চার্ট ও পুরো তালিকা রিপোর্টে আছে' }[lg] || 'Charts and full lists are in Reports')} ›</button>
    <div class="card" id="hac" style="grid-column:1/-1"><h3>${esc(t('acT'))}</h3><div class="cs">${esc(t('acS'))}</div><div class="ovw ovpc"><table class="ovt">
      <tr><th>${esc(t('hDate'))}</th><th>${esc(t('hPo'))}</th><th>${esc(t('hDes'))}</th><th>${esc(t('hType'))}</th><th class="num">${esc(t('hQty'))}</th><th>${esc(t('hBy'))}</th></tr>
      ${o.recent.length ? o.recent.map((x) => `<tr><td>${dmy(x.date)}${x.at ? `<br><small data-stamp>${esc(fmtTime(x.at))}</small>` : ''}</td><td><b>${esc(x.po)}</b>${x.grn ? `<br><small>${esc(x.grn)}</small>` : ''}</td><td>${esc(x.design)}</td><td>${tyName(x)}</td>
        <td class="num">${fmtQty(x.qty, x.uom)}</td><td>${esc(fmtName(x.by))}</td></tr>`).join('') : `<tr><td colspan="6">${esc(t('noAct'))}</td></tr>`}</table></div>
      <div class="ovsm">${o.recent.length ? o.recent.map((x) => `<div class="ovli"><span><b>${esc(x.po)}</b> · ${esc(x.design)}<small data-stamp>${x.at ? esc(fmtStamp(x.at, x.by)) : `${dmy(x.date)} · ${esc(fmtName(x.by))}`}</small></span>
        <span class="num"><b>${fmtQty(x.qty, x.uom)}</b><small>${tyName(x)}</small></span></div>`).join('') : `<p class="muted">${esc(t('noAct'))}</p>`}</div></div>
  </div></div></details></div><style>${HOME_CSS}</style>`;
}
