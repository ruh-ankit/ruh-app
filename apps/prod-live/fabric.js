// Production — Fabric (Rulebook – Production b "Fabric", c "Fabric"). TEST mode: a changed "per piece" goes to production.test_fabric_per_piece.
// 1. Fabric per piece per design (+ colour) + fabric: Manager and up type how much one piece needs (e.g. 1.5 mtr); every change is kept.
//    Next to it: fabric really used on finished lots vs need (per piece × finished pieces); within 3 % = good (KPI), else red.
// 2. Fabric from the PO app: ordered / received per design + colour + fabric, what Production gave out (MTR given at the first stage
//    of each part), and what is left. Never rates, amounts or vendor names (the server leaves them out).
import { pick } from '../../shared/words.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { fmtNum, fmtName, fmtQty, fmtDay } from '../../shared/format.js';
import { dots, listCard, statusChip } from '../../shared/clean.js';
import { loadNoEntry, noEntryHtml, bindNoEntry } from './no_entry.js';   // 1 Jan 2027: fabric given without an entry in Purchase (list on top)

const W = {
  en: { per: 'Fabric per piece', po: 'Fabric from PO', set: 'Set per piece', design: 'Design', colour: 'Colour (if needed)', fabric: 'Fabric', amount: 'One piece needs', save: 'Save', back: 'Back',
    ordered: 'ordered', received: 'received', noPo: 'not in a PO', noGrn: 'no GRN yet', given: 'given out', left: 'left', used: 'used', need: 'need', first: 'first', good: 'within 3 %', over: 'more', under: 'less', none: 'Nothing yet.',
    notReady: 'Fabric is not ready on the server yet.', saved: 'Saved', pick: 'Pick…', anyCol: 'All colours', onlyMgr: 'Manager and up can set it.' },
  hi: { per: 'कपड़ा प्रति पीस', po: 'PO से कपड़ा', set: 'प्रति पीस लिखें', design: 'डिज़ाइन', colour: 'रंग (ज़रूरत हो तो)', fabric: 'कपड़ा', amount: 'एक पीस में लगता है', save: 'सेव', back: 'वापस',
    ordered: 'ऑर्डर', received: 'आया', noPo: 'किसी PO में नहीं', noGrn: 'अभी GRN नहीं', given: 'दिया', left: 'बचा', used: 'लगा', need: 'चाहिए', first: 'पहले', good: '3 % के अंदर', over: 'ज़्यादा', under: 'कम', none: 'अभी कुछ नहीं।',
    notReady: 'कपड़ा अभी सर्वर पर तैयार नहीं।', saved: 'सेव हो गया', pick: 'चुनें…', anyCol: 'सब रंग', onlyMgr: 'मैनेजर और ऊपर बदल सकते हैं।' },
  bn: { per: 'কাপড় প্রতি পিস', po: 'PO থেকে কাপড়', set: 'প্রতি পিস লিখুন', design: 'ডিজাইন', colour: 'রং (দরকার হলে)', fabric: 'কাপড়', amount: 'এক পিসে লাগে', save: 'সেভ', back: 'ফিরে যান',
    ordered: 'অর্ডার', received: 'এসেছে', noPo: 'কোনো PO-তে নেই', noGrn: 'এখনও GRN নেই', given: 'দেওয়া', left: 'বাকি', used: 'লেগেছে', need: 'দরকার', first: 'প্রথমে', good: '3 %-এর মধ্যে', over: 'বেশি', under: 'কম', none: 'এখনও কিছু নেই।',
    notReady: 'কাপড় এখনও সার্ভারে তৈরি নয়।', saved: 'সেভ হয়েছে', pick: 'বাছুন…', anyCol: 'সব রং', onlyMgr: 'ম্যানেজার ও উপরে বদলাতে পারেন।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (v) => Math.round(v * 1000) / 1000;
const dk = (d) => String(d || '').trim().toUpperCase().replace(/^RUH\s*/, '').replace(/\s+/g, '');
const up = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');

let F = null, Fm = null, msg = '', err = '', busy = false;   // F = server answer; Fm = open form
export async function loadFabric(redraw) { loadNoEntry(redraw, true); try { F = await rpc('ruh_prod_fabric'); } catch { F = { err: true }; } redraw(); }
export const fabricFormOpen = () => !!Fm;

/** what Production gave out (MTR at the first stage of each part) and, on finished lots, used vs need, per design | colour | fabric */
export function fabricUse(bundles, per) {
  const out = {}, need = {};
  const perOf = (d, c, f) => per.find((p) => dk(p.design) === d && up(p.fabric) === f && up(p.colour) === c) || per.find((p) => dk(p.design) === d && up(p.fabric) === f && !p.colour);
  bundles.forEach((b) => {
    const d = dk(b.job.design), col = {}; b.cols.forEach((c) => { col[c.id] = c; });
    b.lines.forEach((l) => {
      if (!/^(MTR)$/i.test(l.uom) || !l.fabric) return;
      const first = (l.route || [])[0]; if (!first) return;
      const c = col[l.cid]; if (!c) return;
      const k = [d, up(c.name), up(l.fabric)].join('|');
      const g = r3(b.moves.filter((m) => m.type === 'I' && m.lid === l.id && m.stage === first).reduce((a, m) => a + m.qty, 0));
      const o = (out[k] = out[k] || { design: b.job.design, colour: c.name, fabric: l.fabric, given: 0, used: 0, need: 0, done: 0 });
      o.given = r3(o.given + g);
      const ready = (b.res.cols[c.id] || {}).ready || 0, p = perOf(d, up(c.name), up(l.fabric));
      if (b.res.status === 'Completed' && ready > 0 && p) { o.used = r3(o.used + g); o.need = r3(o.need + ready * Number(p.per)); o.done += ready; }
    });
  });
  Object.values(out).forEach((o) => { o.var = o.need ? Math.round((o.used - o.need) / o.need * 1000) / 10 : null; });
  return out;
}

function formHtml(names) {
  return `<div class="card" style="display:grid;gap:8px"><b>${L('set')}</b>
    <label class="label">${L('design')}</label><select data-ff="design">${opt(names['Design'], Fm.design)}</select>
    <label class="label">${L('colour')}</label><select data-ff="colour"><option value="">${L('anyCol')}</option>${(names['Colour'] || []).map((c) => `<option ${Fm.colour === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <label class="label">${L('fabric')}</label><select data-ff="fabric">${opt(names['Fabric'], Fm.fabric)}</select>
    <label class="label">${L('amount')} (mtr)</label><input inputmode="decimal" data-ff="per" value="${esc(Fm.per)}">
    ${err ? `<div class="msg">${esc(err)}</div>` : ''}
    <div class="row2"><button class="big" id="ffx">${L('back')}</button><button class="big btn-main" id="ffs" ${busy ? 'disabled' : ''}>${L('save')}</button></div></div>`;
}
const opt = (list, v) => `<option value="">${L('pick')}</option>` + (v && !(list || []).includes(v) ? [v].concat(list || []) : (list || [])).map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');

export function fabricHtml(bundles, names, q) {
  if (!F) return '<p>…</p>';
  if (F.err) return `<p>${L('notReady')}</p>`;
  if (Fm) return formHtml(names);
  const per = F.per || [], use = fabricUse(bundles, per), qq = String(q || '').trim().toUpperCase();
  const hit = (d) => !qq || dk(d).includes(dk(qq));
  const perRows = per.filter((p) => hit(p.design)).map((p) => {
    const u = Object.values(use).find((o) => dk(o.design) === dk(p.design) && up(o.fabric) === up(p.fabric) && (!p.colour || up(o.colour) === up(p.colour)));
    const v = u && u.var !== null ? u.var : null;
    return listCard({ title: `<span class="lc-t"><b>${esc(dk(p.design))}</b> · ${esc(fmtName(p.fabric))}${p.colour ? ' · ' + esc(fmtName(p.colour)) : ''}</span>`,
      status: v === null ? '' : statusChip(Math.abs(v) <= 3 ? L('good') : `${Math.abs(v)}% ${v > 0 ? L('over') : L('under')}`, Math.abs(v) <= 3 ? 'green' : 'red'),
      main: F.can ? `<button data-fe="${esc(p.id)}">${esc(fmtQty(p.per, p.uom || 'MTR'))}</button>` : `<b>${esc(fmtQty(p.per, p.uom || 'MTR'))}</b>`,
      sub: dots(p.first && Number(p.first) !== Number(p.per) ? `${L('first')} ${fmtNum(p.first)}` : '', u && u.need ? `${L('used')} ${fmtNum(u.used)} · ${L('need')} ${fmtNum(u.need)} mtr` : '', p.at ? fmtDay(p.at) : '') }); }).join('');
  const poKeys = {}; (F.po || []).forEach((r) => { poKeys[[dk(r.design), up(r.colour), up(r.fabric)].join('|')] = r; });
  const keys = [...new Set(Object.keys(poKeys).concat(Object.keys(use).filter((k) => use[k].given > 0)))].filter((k) => hit(k.split('|')[0])).sort();
  const poRows = keys.map((k) => { const r = poKeys[k] || {}, u = use[k] || {}, [d, c, f] = k.split('|');
    // T1 02:35: "left" only when the PO app has a GRN for it; old fabric (before the PO app) is not shown as minus
    const inPo = Number(r.ordered) > 0, rec = Number(r.received) || 0, left = r3(rec - (u.given || 0));
    return listCard({ title: `<span class="lc-t"><b>${esc(d)}</b> · ${esc(fmtName(f))}${c ? ' · ' + esc(fmtName(c)) : ''}</span>`,
      status: rec > 0 && left < 0 ? statusChip(`${fmtNum(left)} mtr`, 'red') : '',
      sub: dots(inPo ? `${L('ordered')} ${fmtNum(r.ordered)}` : L('noPo'), inPo ? (rec > 0 ? `${L('received')} ${fmtNum(rec)}` : L('noGrn')) : '',
        `${L('given')} ${fmtNum(u.given || 0)}`, rec > 0 ? `${L('left')} ${fmtNum(left)} mtr` : '') }); }).join('');
  return `${msg ? `<div class="msg ok" style="color:var(--green)">✓ ${esc(msg)}</div>` : ''}${noEntryHtml(q)}
    <div class="bar"><b style="flex:1">${L('per')}</b>${F.can ? `<button class="pr-sub" id="ffn">${L('set')}</button>` : ''}</div>
    ${perRows || `<p>${L('none')}</p>`}
    <b>${L('po')}</b>${poRows || `<p>${L('none')}</p>`}`;
}

export function bindFabric(root, redraw) {
  bindNoEntry(root, redraw);
  const n = root.querySelector('#ffn'); if (n) n.onclick = () => { Fm = { design: '', colour: '', fabric: '', per: '' }; msg = ''; err = ''; redraw(); };
  root.querySelectorAll('[data-fe]').forEach((b) => b.onclick = () => { const p = (F.per || []).find((x) => x.id === b.dataset.fe); if (!p) return;
    Fm = { design: dk(p.design), colour: p.colour || '', fabric: p.fabric, per: String(p.per) }; msg = ''; err = ''; redraw(); });
  root.querySelectorAll('[data-ff]').forEach((e) => { const k = e.dataset.ff; const set = () => { Fm[k] = k === 'per' ? e.value.replace(/[^0-9.]/g, '') : e.value; if (k === 'per') e.value = Fm[k]; err = ''; };
    e.oninput = set; e.onchange = set; });
  const x = root.querySelector('#ffx'); if (x) x.onclick = () => { Fm = null; err = ''; redraw(); };
  const s = root.querySelector('#ffs'); if (s) s.onclick = async () => {
    if (busy) return; busy = true;
    try { const r = await save('ruh_prod_fabric_set', { p: { design: Fm.design, colour: Fm.colour, fabric: Fm.fabric, per: Fm.per, uom: 'MTR' } }, s);
      if (r && r.ok) { msg = L('saved'); Fm = null; await loadFabric(() => {}); } else err = (r && r.msg) || '…';
    } catch (e) { err = String(e.message || e); }
    busy = false; redraw(); };
}
