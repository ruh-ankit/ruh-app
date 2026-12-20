// PO › Purchase › Fabric stock › "By fabric" (job card at the centre, part 1 — Ankit 17–18 Dec).
// One line per fabric (by its master Item code): came in, used, in hand, and for people with the rates tick the value,
// oldest fabric counted as used first. Tap a fabric → its report: every receipt (when, PO, supplier, rate) and every give
// (when, lot, karigar). READ-ONLY: all numbers come from ruh_po_fabric_ledger (one call; details on a second call).
// The only save here is the owner saying "this spelling is that fabric" (ruh_po_fabric_name_set) — it changes how the
// report groups names, never stock, a PO or a lot. Never offered in practice mode.
import { rpc } from '../../shared/auth.js';
import { save as saveOnce, poTest } from './po_save.js';
import { pick } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { fmtNum, fmtDay, fmtMoney, unitText, fmtName } from '../../shared/format.js';
import { card, grid } from '../../shared/dash.js';
import { dlBar, wireDl } from '../../shared/dl_bar.js';
import { useNote, useHead, loadUse } from './reorder.js';   // PO phase 3: used lately + low-stock flag

const W = {
  en: { byDesign: 'By design', byFab: 'By fabric', inHand: 'In hand', value: 'Value', total: 'Fabric value', cameIn: 'Came in', used: 'Used', onOrder: 'On order',
    lots: 'lots', over: 'Given more than received', oldAs: 'counted as old stock', noCode: 'Names not in the fabric list', sameAs: 'Same fabric as', pickFab: 'Pick the fabric', back: 'Back',
    rate0: 'A rate is missing', fifo: 'Oldest fabric is counted as used first.', left: 'left', save: 'Save', saved: 'Saved', nothing: 'Nothing here.',
    loading: 'Loading…', names: 'Names used', noVal: 'no value yet', rep: 'Fabric report', failed: 'Could not load. Please try again.' },
  hi: { byDesign: 'डिज़ाइन से', byFab: 'कपड़े से', inHand: 'हाथ में', value: 'कीमत', total: 'कपड़े की कीमत', cameIn: 'आया', used: 'लगा', onOrder: 'ऑर्डर पर',
    lots: 'लॉट', over: 'आए से ज़्यादा दिया गया', oldAs: 'पुराना स्टॉक माना गया', noCode: 'ये नाम कपड़े की सूची में नहीं', sameAs: 'यही कपड़ा है', pickFab: 'कपड़ा चुनें', back: 'वापस',
    rate0: 'एक रेट नहीं है', fifo: 'सबसे पुराना कपड़ा पहले लगा माना जाता है।', left: 'बचा', save: 'सेव करें', saved: 'सेव हुआ', nothing: 'यहाँ कुछ नहीं।',
    loading: 'लोड हो रहा है…', names: 'इस्तेमाल हुए नाम', noVal: 'कीमत अभी नहीं', rep: 'कपड़े की रिपोर्ट', failed: 'लोड नहीं हुआ। फिर कोशिश करें।' },
  bn: { byDesign: 'ডিজাইন অনুযায়ী', byFab: 'কাপড় অনুযায়ী', inHand: 'হাতে', value: 'দাম', total: 'কাপড়ের দাম', cameIn: 'এসেছে', used: 'লেগেছে', onOrder: 'অর্ডারে',
    lots: 'লট', over: 'আসার চেয়ে বেশি দেওয়া', oldAs: 'পুরনো স্টক ধরা হয়েছে', noCode: 'এই নামগুলো কাপড়ের তালিকায় নেই', sameAs: 'একই কাপড়', pickFab: 'কাপড় বাছুন', back: 'ফিরে যান',
    rate0: 'একটি রেট নেই', fifo: 'সবচেয়ে পুরনো কাপড় আগে লেগেছে ধরা হয়।', left: 'বাকি', save: 'সেভ করুন', saved: 'সেভ হয়েছে', nothing: 'এখানে কিছু নেই।',
    loading: 'লোড হচ্ছে…', names: 'ব্যবহৃত নাম', noVal: 'দাম এখনও নেই', rep: 'কাপড়ের রিপোর্ট', failed: 'লোড হয়নি। আবার চেষ্টা করুন।' },
};
const L = pick(W);
const q3 = (v) => fmtNum(Math.round((Number(v) || 0) * 1000) / 1000);
const qty = (v, u) => `${q3(v)} <small>${esc(unitText(u || ''))}</small>`;
const hit = (q, ...t) => !q || t.join(' ').toLowerCase().includes(q);
const idOf = (x) => x.k + '|' + x.uom;
const title = (x) => (x.code ? x.code + ' · ' : '') + fmtName(x.name);

/** state of the By-fabric view, kept while the app is open */
export const F = { on: false, d: null, at: 0, busy: false, err: '', open: '', det: null, msg: '', ok: '' };

/** the "By design / By fabric" switch that sits on top of Fabric stock */
export const fabSwitch = () => `<div class="chips" style="margin:8px 0">${[['0', L('byDesign')], ['1', L('byFab')]].map(([k, n]) =>
  `<button class="chip${(F.on ? '1' : '0') === k ? ' on' : ''}" data-fby="${k}">${n}</button>`).join('')}</div>`;

const itemOpen = () => (F.d && F.d.items || []).find((x) => idOf(x) === F.open);

function line(x, rates) {
  const sub = `${L('cameIn')} ${q3(x.rec - (x.ret || 0))} · ${L('used')} ${q3(x.used)}${x.lots ? ` · ${x.lots} ${L('lots')}` : ''}${x.onOrder ? ` · ${L('onOrder')} ${q3(x.onOrder)}` : ''}`;
  return `<button class="line" data-fopen="${esc(idOf(x))}" style="width:100%;text-align:left;background:none;border:0">
    <span style="min-width:0"><b>${esc(title(x))}</b><br><small class="muted">${sub}</small>${x.over ? `<br><small class="amber" data-fold>${L('over')} · ${qty(-x.left, x.uom)} ${L('oldAs')}</small>` : ''}${useNote(x)}</span>
    <span class="num" style="white-space:nowrap;text-align:right"><b class="${x.over ? 'red' : ''}">${qty(x.left, x.uom)}</b>${rates ? `<br><small>${x.value == null ? L('noVal') : fmtMoney(x.value)}</small>` : ''}</span></button>`;
}

function listHtml(d, q) {
  const all = (d.items || []).filter((x) => hit(q, x.code, x.name, ...(x.names || []))), coded = all.filter((x) => x.code), bare = all.filter((x) => !x.code);
  const sum = coded.concat(bare).reduce((a, x) => a + (Number(x.value) || 0), 0);
  const head = d.rates ? card('b-f-sum', 'rupee', L('total'), `<div class="kpi"><span class="label">${L('value')}</span><b>${fmtMoney(sum)}</b></div><small class="muted">${L('fifo')}</small>`) : null;
  const cs = [head, useHead(all, d.superAdmin), coded.length ? card('b-f-c', 'box', L('byFab'), coded.slice(0, 120).map((x) => line(x, d.rates)).join('')) : null,
    bare.length ? card('b-f-n', 'list', L('noCode'), bare.slice(0, 120).map((x) => line(x, d.rates)).join('')) : null].filter(Boolean);
  return grid(cs.length ? cs : [card('b-none', 'box', L('byFab'), `<p class="muted">${L('nothing')}</p>`)]);
}

function detailHtml(d, x) {
  const t = F.det, uniq = [...new Set(x.names || [])], canName = d.superAdmin && !x.code && !poTest();
  const kp = (l, v) => `<div class="kpi"><span class="label">${l}</span><b>${v}</b></div>`;
  const top = card('b-f-top', 'box', title(x), `<button class="chip" id="fback">‹ ${L('back')}</button>${kp(L('cameIn'), qty(x.rec - (x.ret || 0), x.uom))}${kp(L('used'), qty(x.used, x.uom))}
    <div class="kpi"><span class="label">${L('inHand')}</span><b class="${x.over ? 'red' : ''}">${qty(x.left, x.uom)}</b></div>${d.rates ? kp(L('value'), x.value == null ? L('noVal') : fmtMoney(x.value)) : ''}
    ${x.over ? `<small class="amber" data-fold>${L('over')} · ${qty(-x.left, x.uom)} ${L('oldAs')}</small><br>` : ''}${d.rates && x.rate0 ? `<small class="amber">${L('rate0')}</small><br>` : ''}
    ${uniq.length > 1 ? `<small class="muted">${L('names')}: ${uniq.map((n) => esc(fmtName(n))).join(' · ')}</small>` : ''}
    ${canName ? `<div class="label" style="margin-top:10px">${L('sameAs')}</div><select id="fsel"><option value="">${L('pickFab')}</option>${(d.items || []).filter((i) => i.code).map((i) => `<option value="${esc(i.name)}">${esc(title(i))}</option>`)
      .filter((o, n, a) => a.indexOf(o) === n).join('')}</select><button id="fsame" class="btn-main" style="margin-top:8px">${L('save')}</button>` : ''}
    <div class="chips" style="margin-top:10px">${dlBar('f')}</div>`);
  if (!t) return grid([top, card('b-f-w', 'clock', L('rep'), `<p class="muted">${F.err ? L('failed') : L('loading')}</p>`)]);
  const ins = (t.ins || []).filter((r) => r.uom === x.uom), outs = (t.outs || []).filter((r) => r.uom === x.uom);
  const inC = card('b-f-in', 'receive', L('cameIn'), ins.length ? ins.map((r) => `<div class="line"${r.left <= 0 ? ' style="opacity:.55"' : ''}><span style="min-width:0"><b>${fmtDay(r.d)}</b> · ${esc(r.po)}<br>
      <small class="muted">${[r.v, r.tag].filter(Boolean).map((v) => esc(fmtName(v))).join(' · ')}${d.rates ? ` · ${fmtMoney(r.rate)}` : ''}</small></span>
      <span class="num" style="white-space:nowrap;text-align:right"><b>${qty(r.q - (r.ret || 0), r.uom)}</b><br><small class="muted">${q3(r.left)} ${L('left')}</small></span></div>`).join('') : `<p class="muted">${L('nothing')}</p>`);
  const outC = card('b-f-out', 'give', L('used'), outs.length ? outs.map((r) => `<div class="line"><span style="min-width:0"><b>${fmtDay(r.d)}</b> · ${esc(r.lot)}<br>
      <small class="muted">${[r.kar, r.stage, r.colour, r.slip].filter(Boolean).map((v) => esc(fmtName(v))).join(' · ')}</small></span><span class="num"><b>${qty(r.q, r.uom)}</b></span></div>`).join('') : `<p class="muted">${L('nothing')}</p>`);
  return grid([top, inC, outC]);
}

/** the body shown under the switch when "By fabric" is on */
export function fabHtml(q) {
  const d = F.d, bar = (F.msg ? `<div class="msg">${esc(F.msg)}</div>` : '') + (F.ok ? `<div style="color:var(--green);font-weight:600">✓ ${esc(F.ok)}</div>` : '');
  if (!d) return bar + `<p class="muted">${F.err ? L('failed') : L('loading')}</p>`;
  const x = F.open && itemOpen();
  return bar + (x ? detailHtml(d, x) : listHtml(d, q));
}

/** read the list (every 30 s at most unless forced); the open fabric's lines are read again with it */
export async function loadFab(force, redraw) {
  loadUse(redraw);   // PO phase 3 (its own 60 s gate)
  if (F.busy || (!force && Date.now() - F.at < 29000)) return;
  F.busy = true;
  try {
    const r = await rpc('ruh_po_fabric_ledger', { p_item: null });
    if (r && r.ok) { F.d = r; F.err = ''; } else F.err = 'x';
    const x = F.open && itemOpen();
    if (x) { const t = await rpc('ruh_po_fabric_ledger', { p_item: x.k }); if (t && t.ok) F.det = t; }
  } catch { F.err = 'x'; }
  F.busy = false; F.at = Date.now(); redraw();
}

/** what Excel / PDF carry for the open fabric: every receipt, then every give */
export function fabExport() {
  const x = F.open && itemOpen(), t = F.det, d = F.d;
  if (!x || !t || !d) return { rows: [] };
  const ins = (t.ins || []).filter((r) => r.uom === x.uom).map((r) => [L('cameIn'), r.d || '', r.po, r.v || '', r.tag || '', r.q - (r.ret || 0), r.uom].concat(d.rates ? [r.rate] : []));
  const outs = (t.outs || []).filter((r) => r.uom === x.uom).map((r) => [L('used'), r.d || '', r.lot, r.kar || '', [r.stage, r.colour, r.slip].filter(Boolean).join(' · '), r.q, r.uom].concat(d.rates ? [''] : []));
  return { title: `${L('rep')} ${title(x)}`, head: ['', 'Date', 'PO / Lot', 'Supplier / Karigar', 'Design / Stage', 'Qty', 'UOM'].concat(d.rates ? ['Rate'] : []), rows: ins.concat(outs),
    note: `${L('cameIn')} ${q3(x.rec - (x.ret || 0))} · ${L('used')} ${q3(x.used)} · ${L('inHand')} ${q3(x.left)} ${unitText(x.uom)}` };
}

/** clicks of the view */
export function wireFab(root, redraw) {
  const on = (sel, fn) => root.querySelectorAll(sel).forEach((e) => e.onclick = () => fn(e));
  on('[data-fby]', (e) => { F.on = e.dataset.fby === '1'; F.open = ''; F.det = null; F.msg = ''; F.ok = ''; redraw(); if (F.on) loadFab(false, redraw); });
  on('[data-fopen]', async (e) => { F.open = e.dataset.fopen; F.det = null; F.msg = ''; F.ok = ''; redraw();
    const x = itemOpen(); if (!x) return;
    try { const t = await rpc('ruh_po_fabric_ledger', { p_item: x.k }); if (t && t.ok && F.open === idOf(x)) { F.det = t; F.err = ''; } } catch { F.err = 'x'; }
    redraw(); });
  on('#fback', () => { F.open = ''; F.det = null; redraw(); });
  on('#fsame', async () => { const x = itemOpen(), it = (root.querySelector('#fsel') || {}).value;
    if (!x || !it) { F.msg = L('pickFab'); F.ok = ''; return redraw(); }
    F.msg = ''; F.ok = '';
    try { const r = await saveOnce('ruh_po_fabric_name_set', { p: { alias: x.k, item: it } }); if (r && r.ok) { F.ok = L('saved'); F.open = ''; F.det = null; } else F.msg = (r && (r.msg || r.error)) || 'Could not save'; }
    catch { F.msg = 'Could not save. Please try again.'; }
    await loadFab(true, redraw); });
  wireDl(root, fabExport, 'f');
}
