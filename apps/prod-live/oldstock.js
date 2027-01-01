// OLD STOCK (Ankit 6 Dec 2026): goods lying in the warehouse from before the system — fabric with no PO, or half-done work that
// came back before the app. Many rows are added together and saved ONCE (server: ruh_prod_old_stock_save checks every row first).
// Staff pick from lists and type only the number; a new row copies the kind and the last job of the row above.
// The rows show in Warehouse marked "Old stock". When such goods go out, staff make the Give slip as usual, then tick "Given".
import { esc } from '../../shared/core.js';
import { pick, lang } from '../../shared/words.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { toast } from '../../shared/ui.js';
import { fmtNum } from '../../shared/format.js';

const W = {
  en: { add: 'Add old stock', title: 'Add old stock', what: 'What is it?', fabric: 'Fabric', work: 'Half-done work', design: 'Design', colour: 'Colour', fab: 'Fabric name', last: 'Last job already done', none: 'No job done yet', qty: 'How many?', pcs: 'pieces', mtr: 'metres',
    more: 'Add another', saveAll: 'Save all', rows: 'rows', remove: 'Remove', tag: 'Old stock', poTag: 'From PO', poFrom: 'PO fabric, no lot yet', given: 'Mark as given', sureGiven: 'Has this gone out on a Give slip?', yes: 'Yes', no: 'No', saved: 'Saved', need: 'Pick the design and type the number', row: 'Row', noPo: 'No PO', by: 'added by', wrong: 'Wrong entry', ready: 'Ready goods', item: 'Item', karigar: 'With karigar', inHouse: 'In warehouse', addPart: 'Add this part', notList: 'is not in the list. Pick one. New ones: Master Links.' },
  hi: { add: 'पुराना माल जोड़ें', title: 'पुराना माल जोड़ें', what: 'क्या है?', fabric: 'कपड़ा', work: 'अधूरा काम', design: 'डिज़ाइन', colour: 'रंग', fab: 'कपड़े का नाम', last: 'आख़िरी काम जो हो चुका', none: 'अभी कोई काम नहीं हुआ', qty: 'कितना?', pcs: 'पीस', mtr: 'मीटर',
    more: 'एक और जोड़ें', saveAll: 'सब सेव करें', rows: 'लाइन', remove: 'हटाएँ', tag: 'पुराना माल', poTag: 'PO से', poFrom: 'PO का कपड़ा, अभी लॉट नहीं', given: 'दे दिया', sureGiven: 'क्या यह देने की स्लिप पर चला गया?', yes: 'हाँ', no: 'नहीं', saved: 'सेव हुआ', need: 'डिज़ाइन चुनें और संख्या लिखें', row: 'लाइन', noPo: 'PO नहीं', by: 'जोड़ा', wrong: 'ग़लत एंट्री', ready: 'तैयार माल', item: 'आइटम', karigar: 'किस कारीगर के पास', inHouse: 'गोदाम में', addPart: 'यह पार्ट जोड़ें', notList: 'सूची में नहीं है। सूची से चुनें। नया: Master Links में।' },
  bn: { add: 'পুরনো মাল যোগ করুন', title: 'পুরনো মাল যোগ করুন', what: 'এটা কী?', fabric: 'কাপড়', work: 'অর্ধেক কাজ', design: 'ডিজাইন', colour: 'রং', fab: 'কাপড়ের নাম', last: 'শেষ যে কাজ হয়ে গেছে', none: 'এখনও কোনো কাজ হয়নি', qty: 'কত?', pcs: 'পিস', mtr: 'মিটার',
    more: 'আরেকটি যোগ করুন', saveAll: 'সব সেভ করুন', rows: 'লাইন', remove: 'সরান', tag: 'পুরনো মাল', poTag: 'PO থেকে', poFrom: 'PO-র কাপড়, এখনও লট নেই', given: 'দেওয়া হয়েছে', sureGiven: 'এটা কি দেওয়ার স্লিপে চলে গেছে?', yes: 'হ্যাঁ', no: 'না', saved: 'সেভ হয়েছে', need: 'ডিজাইন বাছুন ও সংখ্যা লিখুন', row: 'লাইন', noPo: 'PO নেই', by: 'যোগ করেছেন', wrong: 'ভুল এন্ট্রি', ready: 'তৈরি মাল', item: 'আইটেম', karigar: 'কোন কারিগরের কাছে', inHouse: 'গুদামে', addPart: 'এই পার্ট যোগ করুন', notList: 'তালিকায় নেই। তালিকা থেকে বাছুন। নতুন: Master Links-এ।' },
};
export const OL = pick(W);
const L = OL;
const DK = 'ruh.prod.oldstock.draft';
let O = null, F = null;   // O = server list { can, stages, rows }, F = the open form { rows: [...] }
export const oldData = () => O;
export const oldFormOpen = () => !!F;
export async function loadOld(redraw) { try { O = await rpc('ruh_prod_old_stock'); } catch { O = O || { can: false, stages: [], rows: [] }; } if (redraw) redraw(); }
const blank = () => ({ rows: [], ed: { kind: 'Work', design: '', colour: '', item: '', fabric: '', stage: '', karigar: '', qty: '' } });
const draftPut = () => { try { if (F) localStorage.setItem(DK, JSON.stringify(F)); else localStorage.removeItem(DK); } catch { /* full */ } };
export function oldOpen(redraw) { let d = null; try { d = JSON.parse(localStorage.getItem(DK) || 'null'); } catch { d = null; }
  F = d && Array.isArray(d.rows) ? { rows: d.rows, ed: d.ed || blank().ed } : blank(); redraw(); }

/** Warehouse rows from the old-stock list, in the same shape as warehouse.js cards (old: true) */
export function oldRows() {
  const fab = [], house = [];
  ((O && O.rows) || []).forEach((r) => { const x = { old: true, id: r.id, job: L('noPo'), design: r.design || r.fabric || '', colour: r.colour || '', part: r.part || '', fabric: r.fabric || '', qty: Number(r.qty) || 0, uom: r.uom, stage: r.next || '',
    karigar: r.karigar || '', from: '', fromStage: r.last || '', since: r.at, days: 0, by: r.by, kind: r.kind };
    (r.kind === 'Fabric' ? fab : house).push(x); });
  // loose PO fabric (6 Dec): came on a PO, not in any lot yet. Read only: no Give, no "Mark as given".
  ((O && O.po_fabric) || []).forEach((r) => fab.push({ old: true, po: true, id: '', job: [L('poFrom'), r.supplier].filter(Boolean).join(' · '), design: r.item, colour: '', part: '', fabric: '', qty: Number(r.left) || 0, uom: 'MTR',
    stage: '', karigar: '', from: '', fromStage: '', since: r.last, days: 0, by: '', kind: 'Fabric' }));
  return { fab, house };
}

const UNIT = (r) => (r.kind === 'Fabric' ? 'MTR' : 'PCS');
const uWord = (r) => (r.kind === 'Fabric' ? L('mtr') : L('pcs'));
const sumTxt = (parts) => { const m = {}; parts.forEach((x) => { const u = UNIT(x); m[u] = (m[u] || 0) + (Number(x.qty) || 0); });
  return Object.keys(m).filter((u) => m[u]).map((u) => `${fmtNum(m[u])} ${u === 'MTR' ? L('mtr') : L('pcs')}`).join(' · '); };
const tot = () => { const n = F.rows.length; return n ? `${n} ${L('rows')}${sumTxt(F.rows) ? ` · ${sumTxt(F.rows)}` : ''}` : ''; };
// committed parts, grouped design -> colour (reads like the give slip)
function groupRows() { const g = [], gi = {}; F.rows.forEach((r, idx) => { const dk = r.design || '—'; if (!(dk in gi)) { gi[dk] = g.length; g.push({ design: r.design, order: [], cols: {} }); }
  const G = g[gi[dk]], ck = r.colour || '—'; if (!(ck in G.cols)) { G.cols[ck] = { colour: r.colour, parts: [] }; G.order.push(ck); } G.cols[ck].parts.push({ ...r, idx }); }); return g; }
/** lists = { designs:[], colours:[], fabrics:[], stageName(s) } */
let LISTS = null;   // the pick-lists last drawn — colour / fabric / item must be one of them (Ankit 11 Dec 20:01)
export function oldFormHtml(lists) {
  LISTS = lists;
  const sn = lists.stageName || ((s) => s), st = (O && O.stages) || [], ed = (F && F.ed) || blank().ed;
  const dl = (id, a) => `<datalist id="${id}">${[...new Set((a || []).filter(Boolean))].slice(0, 800).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
  const partLine = (p) => `<div class="os-pl"><span class="os-tag ${p.kind === 'Fabric' ? 'fab' : 'work'}">${esc(p.kind === 'Fabric' ? L('fabric') : (sn(p.stage) || L('work')))}</span>
      <span class="os-pn">${esc(p.item || p.fabric || '—')}${p.kind === 'Work' ? `<small>${esc(p.karigar ? p.karigar : L('inHouse'))}</small>` : ''}</span>
      <span class="os-pq">${fmtNum(p.qty)} ${esc(uWord(p))}</span><button data-osdel="${p.idx}" aria-label="x">✕</button></div>`;
  const committed = groupRows().map((G) => `<section class="os-dcard"><div class="os-dh"><b>${esc(L('design'))} ${esc(G.design || '—')}</b><span>${esc(sumTxt(Object.values(G.cols).flatMap((c) => c.parts)))}</span></div>
    ${G.order.map((ck) => { const C = G.cols[ck]; return `<div class="os-cg"><div class="os-cgh"><span>${esc(C.colour || '—')}</span><span>${esc(sumTxt(C.parts))}</span></div>${C.parts.map(partLine).join('')}</div>`; }).join('')}</section>`).join('');
  const chips = `<label class="os-l">${esc(L('last'))}</label><div class="os-pick wrap">${[['', L('none')], ...st.map((x) => [x, sn(x)])].map(([k, n]) => `<button data-oslast="${esc(k)}" class="${(ed.stage || '') === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>`;
  const editor = `<section class="os-ed"><b class="os-edt">+ ${esc(L('item'))}</b>
    <div class="os-pick two">${[['Fabric', L('fabric')], ['Work', L('work')]].map(([k, n]) => `<button data-oskind="${k}" class="${ed.kind === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>
    <input data-ed="design" list="os-d" placeholder="${esc(L('design'))}" value="${esc(ed.design)}" autocomplete="off" data-nocalc inputmode="numeric">
    <input data-ed="colour" list="os-c" placeholder="${esc(L('colour'))}" value="${esc(ed.colour)}" autocomplete="off">
    ${ed.kind === 'Fabric'
      ? `<input data-ed="fabric" list="os-f" placeholder="${esc(L('fab'))}" value="${esc(ed.fabric)}" autocomplete="off">`
      : `<input data-ed="item" list="os-p" placeholder="${esc(L('item'))}" value="${esc(ed.item)}" autocomplete="off">${chips}<input data-ed="karigar" list="os-k" placeholder="${esc(L('karigar'))}" value="${esc(ed.karigar)}" autocomplete="off">`}
    <div class="os-num"><input data-ed="qty" inputmode="decimal" placeholder="${esc(L('qty'))}" value="${esc(ed.qty)}"><small>${esc(ed.kind === 'Fabric' ? L('mtr') : L('pcs'))}</small></div>
    <button class="btn-main os-addp" data-osadd>${esc(L('addPart'))}</button></section>`;
  return `<div class="os" data-osform><div class="os-h"><button class="os-back" data-osback aria-label="Back">←</button><b>${esc(L('title'))}</b><span data-ostot>${esc(tot())}</span></div>
    ${dl('os-d', lists.designs)}${dl('os-c', lists.colours)}${dl('os-f', lists.fabrics)}${dl('os-p', lists.parts)}${dl('os-k', lists.karigars)}
    ${committed}${editor}
    <button class="btn-main os-save" data-ossave ${F.rows.length ? '' : 'disabled'}>${esc(L('saveAll'))}${F.rows.length ? ` · ${fmtNum(F.rows.length)}` : ''}</button></div>`;
}
export function bindOldForm(root, redraw, after) {
  const q = (s) => root.querySelectorAll(s);
  q('[data-ed]').forEach((el) => { el.oninput = () => { F.ed[el.dataset.ed] = el.value; draftPut(); }; });
  q('[data-oskind]').forEach((b) => { b.onclick = () => { if (F.ed.kind === b.dataset.oskind) return; F.ed.kind = b.dataset.oskind; if (F.ed.kind === 'Fabric') { F.ed.item = ''; F.ed.stage = ''; F.ed.karigar = ''; } else F.ed.fabric = ''; draftPut(); redraw(); }; });
  q('[data-oslast]').forEach((b) => { b.onclick = () => { F.ed.stage = b.dataset.oslast; draftPut(); redraw(); }; });
  q('[data-osdel]').forEach((b) => { b.onclick = () => { F.rows.splice(+b.dataset.osdel, 1); draftPut(); redraw(); }; });
  const add = root.querySelector('[data-osadd]'); if (add) add.onclick = () => { const e = F.ed, name = e.kind === 'Fabric' ? e.fabric : e.design;
    if (!(Number(e.qty) > 0) || !String(name || '').trim() || !String(e.design || '').trim()) return toast(L('need'), true);
    const inL = (v, a) => !String(v || '').trim() || !(a || []).length || (a || []).some((x) => String(x).trim().toUpperCase() === String(v).trim().toUpperCase());
    const off = [[e.colour, LISTS && LISTS.colours], [e.kind === 'Fabric' ? e.fabric : e.item, LISTS && (e.kind === 'Fabric' ? LISTS.fabrics : LISTS.parts)]].find(([v, a]) => !inL(v, a));
    if (off) return toast(`"${off[0]}" ${L('notList')}`, true);
    F.rows.push({ kind: e.kind, design: e.design, colour: e.colour, item: e.item, fabric: e.fabric, stage: e.stage, karigar: e.karigar, qty: e.qty });
    F.ed = { kind: e.kind, design: e.design, colour: e.colour, item: '', fabric: '', stage: '', karigar: '', qty: '' }; draftPut(); redraw();
    setTimeout(() => { const el = root.querySelector('[data-ed="item"], [data-ed="fabric"]'); if (el) el.focus(); }, 30); };
  const bk = root.querySelector('[data-osback]'); if (bk) bk.onclick = () => { F = null; redraw(); };   // the parts typed so far stay as a draft
  const sv = root.querySelector('[data-ossave]'); if (sv) sv.onclick = async () => {
    if (!F.rows.length) return toast(L('need'), true);
    const rows = F.rows.map((r) => ({ kind: r.kind, design: r.design, colour: r.colour, part: r.item, fabric: r.fabric, last: r.stage, karigar: r.karigar, qty: r.qty }));
    let r; try { r = await save('ruh_prod_old_stock_save', { p: { rows } }, sv); } catch { return toast('?', true); }
    if (!r || r.ok === false) return toast((r && (r['msg_' + lang()] || r.msg)) || '?', true);
    toast(`${r.n} · ${L('saved')}`); F = null; draftPut(); await loadOld(); if (after) after(); redraw();
  };
}
/** "Mark as given" on an old-stock card in the Warehouse */
export function bindOldCards(root, redraw) {
  root.querySelectorAll('[data-osgiven]').forEach((b) => { b.onclick = () => {
    const el = document.createElement('div'); el.className = 'rh-sheet';
    el.innerHTML = `<div class="card"><p>${esc(L('sureGiven'))}</p><div class="row2"><button class="big" data-n>${esc(L('no'))}</button><button class="big btn-main" data-y>${esc(L('yes'))}</button></div></div>`;
    document.body.appendChild(el);
    el.onclick = async (e) => { const t = e.target.closest('button'); if (!t && e.target !== el) return; if (!t || !t.hasAttribute('data-y')) return el.remove();
      let r; try { r = await save('ruh_prod_old_stock_set', { p: { id: b.dataset.osgiven, do: 'given' } }, t); } catch { r = null; }
      el.remove(); if (!r || r.ok === false) return toast((r && r.msg) || '?', true); toast(L('saved')); await loadOld(); redraw(); };
  }; });
}
export const OS_CSS = `.os{display:grid;gap:12px;padding-bottom:96px}.os-h{display:flex;align-items:center;gap:10px}.os-h b{font-size:19px;flex:1}.os-h span{font-size:13px;color:var(--mute);text-align:right}.os-back{min-width:44px;min-height:44px;font-size:22px;background:none}
.os-row{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px;display:grid;gap:10px}.os-top{display:flex;justify-content:space-between;align-items:center}.os-top button{color:var(--red);background:none;min-height:36px}
.os-pick{display:flex;gap:8px;flex-wrap:wrap}.os-pick button{padding:0 14px;min-height:44px;border-radius:13px;background:var(--card);border:1px solid var(--edge);font-weight:600;font-size:14.5px}.os-pick button.on{background:var(--maroon);color:var(--on-brand);border-color:var(--maroon)}
.os-row input{min-height:50px;border-radius:13px;font-size:16px}.os-l{font-size:13px;color:var(--mute)}.os-num{display:flex;align-items:center;gap:10px}.os-num input{flex:1;font-size:22px;font-weight:700;border:1.5px solid var(--maroon)}.os-num small{color:var(--mute);font-size:14px}
.os-more{min-height:50px;border-radius:14px;border:1.5px dashed var(--gold-2);color:var(--gold-ink);font-weight:700;background:var(--ivory)}.os-save{min-height:54px;border-radius:14px;font-size:16.5px;font-weight:700}.os-dcard{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:12px;display:grid;gap:10px}.os-dh{display:flex;justify-content:space-between;align-items:center}.os-dh b{font-size:16px}.os-dh span{font-size:12px;color:var(--mute)}.os-cg{border:1px solid var(--sand);border-radius:12px;overflow:hidden}.os-cgh{display:flex;justify-content:space-between;align-items:center;background:var(--gold-tint);padding:8px 11px;font-size:13.5px;font-weight:700}.os-cgh span:last-child{color:var(--mute);font-weight:600;font-size:12px}.os-pl{display:flex;align-items:center;gap:8px;padding:9px 11px;border-top:1px solid var(--gold-tint)}.os-tag{font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px;white-space:nowrap}.os-tag.fab{background:var(--info-soft);color:var(--green);border:1px solid var(--edge)}.os-tag.work{background:var(--tint);color:var(--gold-ink);border:1px solid var(--edge)}.os-pn{flex:1;font-size:14px;font-weight:600;color:var(--ink);min-width:0}.os-pn small{display:block;font-weight:400;color:var(--mute);font-size:11px}.os-pq{font-size:15px;font-weight:700;color:var(--maroon);white-space:nowrap}.os-pl button{min-width:34px;min-height:34px;border:0;background:none;color:var(--mute);font-size:15px}.os-ed{background:var(--card);border:1.5px solid var(--gold-2);border-radius:18px;padding:14px;display:grid;gap:10px}.os-edt{color:var(--gold-ink);font-size:14px}.os-pick.two{display:grid;grid-template-columns:1fr 1fr}.os-pick.wrap{flex-wrap:wrap}.os-ed input{min-height:48px;border-radius:12px;font-size:16px;border:1.5px solid var(--edge);padding:0 12px}.os-ed .os-num input{border-color:var(--maroon)}.os-addp{min-height:50px;border-radius:13px;font-weight:700;font-size:15px}
.wh-old{min-height:48px;border-radius:14px;border:1.5px dashed var(--gold-2);color:var(--gold-ink);font-weight:700;background:var(--ivory);font-size:15px}.wh-tag{display:inline-block;padding:2px 8px;border-radius:8px;background:var(--gold-soft);color:var(--gold-ink);font-size:12px;font-weight:700;margin-left:6px;vertical-align:middle}
.wh-given{min-height:44px;border-radius:13px;background:var(--card);border:1px solid var(--edge);font-weight:600;color:var(--maroon);width:100%}`;
