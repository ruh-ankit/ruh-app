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
    more: 'Add another', saveAll: 'Save all', rows: 'rows', remove: 'Remove', tag: 'Old stock', poTag: 'From PO', poFrom: 'PO fabric, no lot yet', given: 'Mark as given', sureGiven: 'Has this gone out on a Give slip?', yes: 'Yes', no: 'No', saved: 'Saved', need: 'Pick the design and type the number', row: 'Row', noPo: 'No PO', by: 'added by', wrong: 'Wrong entry', ready: 'Ready goods' },
  hi: { add: 'पुराना माल जोड़ें', title: 'पुराना माल जोड़ें', what: 'क्या है?', fabric: 'कपड़ा', work: 'अधूरा काम', design: 'डिज़ाइन', colour: 'रंग', fab: 'कपड़े का नाम', last: 'आख़िरी काम जो हो चुका', none: 'अभी कोई काम नहीं हुआ', qty: 'कितना?', pcs: 'पीस', mtr: 'मीटर',
    more: 'एक और जोड़ें', saveAll: 'सब सेव करें', rows: 'लाइन', remove: 'हटाएँ', tag: 'पुराना माल', poTag: 'PO से', poFrom: 'PO का कपड़ा, अभी लॉट नहीं', given: 'दे दिया', sureGiven: 'क्या यह देने की स्लिप पर चला गया?', yes: 'हाँ', no: 'नहीं', saved: 'सेव हुआ', need: 'डिज़ाइन चुनें और संख्या लिखें', row: 'लाइन', noPo: 'PO नहीं', by: 'जोड़ा', wrong: 'ग़लत एंट्री', ready: 'तैयार माल' },
  bn: { add: 'পুরনো মাল যোগ করুন', title: 'পুরনো মাল যোগ করুন', what: 'এটা কী?', fabric: 'কাপড়', work: 'অর্ধেক কাজ', design: 'ডিজাইন', colour: 'রং', fab: 'কাপড়ের নাম', last: 'শেষ যে কাজ হয়ে গেছে', none: 'এখনও কোনো কাজ হয়নি', qty: 'কত?', pcs: 'পিস', mtr: 'মিটার',
    more: 'আরেকটি যোগ করুন', saveAll: 'সব সেভ করুন', rows: 'লাইন', remove: 'সরান', tag: 'পুরনো মাল', poTag: 'PO থেকে', poFrom: 'PO-র কাপড়, এখনও লট নেই', given: 'দেওয়া হয়েছে', sureGiven: 'এটা কি দেওয়ার স্লিপে চলে গেছে?', yes: 'হ্যাঁ', no: 'না', saved: 'সেভ হয়েছে', need: 'ডিজাইন বাছুন ও সংখ্যা লিখুন', row: 'লাইন', noPo: 'PO নেই', by: 'যোগ করেছেন', wrong: 'ভুল এন্ট্রি', ready: 'তৈরি মাল' },
};
export const OL = pick(W);
const L = OL;
const DK = 'ruh.prod.oldstock.draft';
let O = null, F = null;   // O = server list { can, stages, rows }, F = the open form { rows: [...] }
export const oldData = () => O;
export const oldFormOpen = () => !!F;
export async function loadOld(redraw) { try { O = await rpc('ruh_prod_old_stock'); } catch { O = O || { can: false, stages: [], rows: [] }; } if (redraw) redraw(); }
const blank = (prev) => ({ kind: prev ? prev.kind : 'Work', design: '', colour: '', fabric: '', last: prev ? prev.last : '', qty: '' });
const draftPut = () => { try { if (F) localStorage.setItem(DK, JSON.stringify(F.rows)); else localStorage.removeItem(DK); } catch { /* full */ } };
export function oldOpen(redraw) { let rows = null; try { rows = JSON.parse(localStorage.getItem(DK) || 'null'); } catch { rows = null; }
  F = { rows: Array.isArray(rows) && rows.length ? rows : [blank()] }; redraw(); }

/** Warehouse rows from the old-stock list, in the same shape as warehouse.js cards (old: true) */
export function oldRows() {
  const fab = [], house = [];
  ((O && O.rows) || []).forEach((r) => { const x = { old: true, id: r.id, job: L('noPo'), design: r.design || r.fabric || '', colour: r.colour || '', part: r.part || '', fabric: r.fabric || '', qty: Number(r.qty) || 0, uom: r.uom, stage: r.next || '',
    karigar: '', from: '', fromStage: r.last || '', since: r.at, days: 0, by: r.by, kind: r.kind };
    (r.kind === 'Fabric' ? fab : house).push(x); });
  // loose PO fabric (6 Dec): came on a PO, not in any lot yet. Read only: no Give, no "Mark as given".
  ((O && O.po_fabric) || []).forEach((r) => fab.push({ old: true, po: true, id: '', job: [L('poFrom'), r.supplier].filter(Boolean).join(' · '), design: r.item, colour: '', part: '', fabric: '', qty: Number(r.left) || 0, uom: 'MTR',
    stage: '', karigar: '', from: '', fromStage: '', since: r.last, days: 0, by: '', kind: 'Fabric' }));
  return { fab, house };
}

const tot = () => { const p = F.rows.filter((r) => r.kind !== 'Fabric').reduce((a, r) => a + (Number(r.qty) || 0), 0), m = F.rows.filter((r) => r.kind === 'Fabric').reduce((a, r) => a + (Number(r.qty) || 0), 0);
  return `${F.rows.length} ${L('rows')}${p ? ` · ${fmtNum(p)} ${L('pcs')}` : ''}${m ? ` · ${fmtNum(m)} ${L('mtr')}` : ''}`; };
/** lists = { designs:[], colours:[], fabrics:[], stageName(s) } */
export function oldFormHtml(lists) {
  const sn = lists.stageName || ((s) => s), st = (O && O.stages) || [];
  const dl = (id, a) => `<datalist id="${id}">${[...new Set(a || [])].slice(0, 600).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
  return `<div class="os" data-osform><div class="os-h"><button class="os-back" data-osback aria-label="Back">←</button><b>${esc(L('title'))}</b><span data-ostot>${esc(tot())}</span></div>
    ${dl('os-d', lists.designs)}${dl('os-c', lists.colours)}${dl('os-f', lists.fabrics)}
    ${F.rows.map((r, i) => `<section class="os-row" data-osrow="${i}"><div class="os-top"><b>${esc(L('row'))} ${i + 1}</b>${F.rows.length > 1 ? `<button data-osdel="${i}">${esc(L('remove'))}</button>` : ''}</div>
      <div class="os-pick">${[['Fabric', L('fabric')], ['Work', L('work')]].map(([k, n]) => `<button data-oskind="${i}:${k}" class="${r.kind === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>
      ${r.kind === 'Fabric' ? `<input data-os="${i}:fabric" list="os-f" placeholder="${esc(L('fab'))}" value="${esc(r.fabric)}" autocomplete="off">` : `<input data-os="${i}:design" list="os-d" placeholder="${esc(L('design'))}" value="${esc(r.design)}" autocomplete="off" inputmode="numeric">`}
      <input data-os="${i}:colour" list="os-c" placeholder="${esc(L('colour'))}" value="${esc(r.colour)}" autocomplete="off">
      ${r.kind === 'Fabric' ? '' : `<label class="os-l">${esc(L('last'))}</label><div class="os-pick">${[['', L('none')], ...st.map((s) => [s, sn(s)])].map(([k, n]) => `<button data-oslast="${i}:${esc(k)}" class="${(r.last || '') === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>`}
      <div class="os-num"><input data-os="${i}:qty" inputmode="decimal" placeholder="${esc(L('qty'))}" value="${esc(r.qty)}"><small>${esc(r.kind === 'Fabric' ? L('mtr') : L('pcs'))}</small></div></section>`).join('')}
    <button class="os-more" data-osmore>+ ${esc(L('more'))}</button><button class="btn-main os-save" data-ossave>${esc(L('saveAll'))}</button></div>`;
}
export function bindOldForm(root, redraw, after) {
  const q = (s) => root.querySelectorAll(s);
  q('[data-os]').forEach((el) => { el.oninput = () => { const [i, k] = el.dataset.os.split(':'); F.rows[+i][k] = el.value; draftPut(); const t = root.querySelector('[data-ostot]'); if (t) t.textContent = tot(); }; });
  q('[data-oskind]').forEach((b) => { b.onclick = () => { const [i, k] = b.dataset.oskind.split(':'); F.rows[+i].kind = k; draftPut(); redraw(); }; });
  q('[data-oslast]').forEach((b) => { b.onclick = () => { const i = b.dataset.oslast.indexOf(':'); F.rows[+b.dataset.oslast.slice(0, i)].last = b.dataset.oslast.slice(i + 1); draftPut(); redraw(); }; });
  q('[data-osdel]').forEach((b) => { b.onclick = () => { F.rows.splice(+b.dataset.osdel, 1); draftPut(); redraw(); }; });
  const mo = root.querySelector('[data-osmore]'); if (mo) mo.onclick = () => { F.rows.push(blank(F.rows[F.rows.length - 1])); draftPut(); redraw(); setTimeout(() => { const r = root.querySelector(`[data-osrow="${F.rows.length - 1}"]`); if (r) r.scrollIntoView({ block: 'center' }); }, 30); };
  const bk = root.querySelector('[data-osback]'); if (bk) bk.onclick = () => { F = null; redraw(); };   // the typed rows stay as a draft
  const sv = root.querySelector('[data-ossave]'); if (sv) sv.onclick = async () => {
    const rows = F.rows.filter((r) => String(r.qty).trim() !== '' || r.design || r.fabric);
    if (!rows.length || rows.some((r) => !(Number(r.qty) > 0) || !(r.kind === 'Fabric' ? r.fabric : r.design))) return toast(L('need'), true);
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
.os-row{background:#fff;border:1px solid #F0E7DA;border-radius:18px;padding:14px;display:grid;gap:10px}.os-top{display:flex;justify-content:space-between;align-items:center}.os-top button{color:var(--red);background:none;min-height:36px}
.os-pick{display:flex;gap:8px;flex-wrap:wrap}.os-pick button{padding:0 14px;min-height:44px;border-radius:13px;background:#fff;border:1px solid #EADFCF;font-weight:600;font-size:14.5px}.os-pick button.on{background:#6B1E2E;color:#fff;border-color:#6B1E2E}
.os-row input{min-height:50px;border-radius:13px;font-size:16px}.os-l{font-size:13px;color:var(--mute)}.os-num{display:flex;align-items:center;gap:10px}.os-num input{flex:1;font-size:22px;font-weight:700;border:1.5px solid #6B1E2E}.os-num small{color:var(--mute);font-size:14px}
.os-more{min-height:50px;border-radius:14px;border:1.5px dashed #C9A050;color:#7A5A12;font-weight:700;background:#FFFBF2}.os-save{min-height:54px;border-radius:14px;font-size:16.5px;font-weight:700}
.wh-old{min-height:48px;border-radius:14px;border:1.5px dashed #C9A050;color:#7A5A12;font-weight:700;background:#FFFBF2;font-size:15px}.wh-tag{display:inline-block;padding:2px 8px;border-radius:8px;background:#F7EDD6;color:#7A5A12;font-size:12px;font-weight:700;margin-left:6px;vertical-align:middle}
.wh-given{min-height:44px;border-radius:13px;background:#fff;border:1px solid #EADFCF;font-weight:600;color:#6B1E2E;width:100%}`;
