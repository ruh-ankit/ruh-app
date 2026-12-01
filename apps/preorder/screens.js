// Pre-orders — Super Admin (Ankit 30 Nov 2026 19:34). By design + colour: pre-ordered vs in production vs short (red),
// then the customers in filling order (grade A+ → A → B → C → no grade, then time). Super Admin moves a customer up / down
// (logged). Lines waiting for an advance show it. Every pre-order is TEST while the Google apps are the real system.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { pickList, numBox, wireNumbers, toast } from '../../shared/ui.js';
import { fmtMoney, fmtDate, fmtNum, fmtName } from '../../shared/format.js';

const W = {
  en: { title: 'Pre-orders', pre: 'Pre-ordered', prod: 'In production', short: 'Short', due: 'Due', none: 'No pre-orders yet', grade: 'Grade',
    noGrade: 'Set grade', adv: 'Advance due', advOk: 'Advance paid', up: '↑', down: '↓', pcs: 'pcs', filled: 'filled', off: 'Advance: off', add: 'New pre-order', party: 'Customer', design: 'Design', colour: 'Colour', size: 'Size', save: 'Save', cancel: 'Cancel', noOpen: 'No design open for pre-order', qty: 'Pieces', anyway: 'Book anyway', sizes: 'Sizes', cxl: 'Cancels' },
  hi: { title: 'प्री-ऑर्डर', pre: 'प्री-ऑर्डर', prod: 'बन रहा', short: 'कम', due: 'तारीख', none: 'अभी कोई प्री-ऑर्डर नहीं', grade: 'ग्रेड',
    noGrade: 'ग्रेड लगाएँ', adv: 'एडवांस बाकी', advOk: 'एडवांस आया', up: '↑', down: '↓', pcs: 'पीस', filled: 'भरा', off: 'एडवांस: बंद', add: 'नया प्री-ऑर्डर', party: 'ग्राहक', design: 'डिज़ाइन', colour: 'रंग', size: 'साइज़', save: 'सेव', cancel: 'रद्द', noOpen: 'प्री-ऑर्डर के लिए कोई डिज़ाइन नहीं', qty: 'पीस', anyway: 'फिर भी बुक करें', sizes: 'साइज़', cxl: 'रद्द' },
  bn: { title: 'প্রি-অর্ডার', pre: 'প্রি-অর্ডার', prod: 'তৈরি হচ্ছে', short: 'কম', due: 'তারিখ', none: 'এখনও প্রি-অর্ডার নেই', grade: 'গ্রেড',
    noGrade: 'গ্রেড দিন', adv: 'অ্যাডভান্স বাকি', advOk: 'অ্যাডভান্স এসেছে', up: '↑', down: '↓', pcs: 'পিস', filled: 'ভরা', off: 'অ্যাডভান্স: বন্ধ', add: 'নতুন প্রি-অর্ডার', party: 'গ্রাহক', design: 'ডিজাইন', colour: 'রং', size: 'সাইজ', save: 'সেভ', cancel: 'বাতিল', noOpen: 'প্রি-অর্ডারের জন্য কোনো ডিজাইন নেই', qty: 'পিস', anyway: 'তবুও বুক করুন', sizes: 'সাইজ', cxl: 'বাতিল' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SIZES = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];   // Ruh size chart (M–5XL = 38–50)

// New pre-order (H17, 1 Dec): Super Admin / Sales. One step at a time: customer → design → colour → size → pcs → Save.
// The server decides TEST / real and who may save (ruh_preorder_add); its answer is shown as it comes.
function newForm(box, open, done) {
  const f = {};
  const step = () => {
    const head = `<div class="lc-2">${[f.partyName, f.design && `D.No ${f.design}`, f.colour && fmtName(f.colour), f.size].filter(Boolean).map(esc).join(' · ')}</div>`;
    const pickStep = (label, items, set) => {
      box.innerHTML = `<section class="card pre-new"><h3>${esc(L(label))}</h3>${head}<div data-p></div><button data-x>${esc(L('cancel'))}</button></section>`;
      pickList(box.querySelector('[data-p]'), items, (x) => { set(x); step(); });
      box.querySelector('[data-x]').onclick = done;
    };
    if (!f.party) return pickStep('party', open.parties.map((x) => ({ value: x.key, label: fmtName(x.name), sub: [x.city, x.grade && `${L('grade')} ${x.grade}`].filter(Boolean).join(' · ') })),
      (x) => { f.party = x.value; f.partyName = x.label; });
    if (!f.design) return open.designs.length ? pickStep('design', open.designs.map((x) => ({ value: x.design, label: `D.No ${x.design}`, sub: x.due ? `${L('due')} ${fmtDate(x.due)}` : '' })),
      (x) => { f.design = x.value; }) : (box.innerHTML = `<section class="card">${esc(L('noOpen'))} <button data-x>${esc(L('cancel'))}</button></section>`, box.querySelector('[data-x]').onclick = done);
    const cols = (open.designs.find((x) => x.design === f.design) || {}).colours || [];
    if (!f.colour) return pickStep('colour', cols.map((c) => ({ value: c, label: fmtName(c) })), (x) => { f.colour = x.value; });
    if (!f.size) return pickStep('size', SIZES.map((z) => ({ value: z, label: z })), (x) => { f.size = x.value; });
    box.innerHTML = `<section class="card pre-new"><h3>${esc(L('qty'))}</h3>${head}${numBox('pcs', '', { decimals: false })}
      <div class="rp-row"><button class="btn-main" data-ok>${esc(L('save'))}</button><button data-x>${esc(L('cancel'))}</button></div></section>`;
    wireNumbers(box);
    box.querySelector('[data-x]').onclick = done;
    const ok = box.querySelector('[data-ok]'), inp = box.querySelector('[name=pcs]');
    ok.disabled = true; inp.addEventListener('input', () => { ok.disabled = !(Number(inp.value) > 0); });
    const send = async (btn, confirm) => {
      const pcs = Number(inp.value || 0);
      const r = await save('ruh_preorder_add', { p: { party: f.party, party_name: f.partyName, design: f.design, colour: f.colour, size: f.size, pcs, ...(confirm ? { confirm: true } : {}) } }, btn)
        .catch(() => ({ ok: false, msg: '✕' }));
      if (r && r.need_confirm) {          // more than production: ask in the card (no browser pop-up)
        box.querySelector('.pre-new').insertAdjacentHTML('beforeend', `<div class="card pre-ask"><span class="bad">${esc(r.msg)}</span>
          <div class="rp-row"><button class="btn-main" data-yes>${esc(L('anyway'))}</button><button data-no>${esc(L('cancel'))}</button></div></div>`);
        ok.hidden = true;
        box.querySelector('[data-yes]').onclick = (e) => send(e.currentTarget, true);
        box.querySelector('[data-no]').onclick = done;
        return;
      }
      toast(r && r.msg ? r.msg : '✓', !(r && r.ok));
      if (r && r.ok) done(true);
    };
    ok.onclick = (e) => send(e.currentTarget, false);
  };
  step();
}

export function openPreorders(root, goHome, me) {
  let d = null, open = null;
  const draw = () => {
    const lines = d ? d.lines : [];
    const body = !d ? '<div class="card">…</div>' : !d.designs.length ? `<div class="card">${esc(L('none'))}</div>` : d.designs.map((x) => `<section class="card">
        <h3>D.No ${esc(x.design)} · ${esc(fmtName(x.colour))}</h3>
        <div class="stats ag-cards"><div class="stat"><span>${esc(L('pre'))}</span><b>${fmtNum(x.preordered)}</b></div>
          <div class="stat"><span>${esc(L('prod'))}</span><b>${fmtNum(x.in_production)}</b>${x.due ? `<i>${esc(L('due'))} ${esc(fmtDate(x.due))}</i>` : ''}</div>
          <div class="stat"><span>${esc(L('short'))}</span><b class="${x.short > 0 ? 'bad' : ''}">${fmtNum(x.short)}</b></div></div>
        <div class="muted">${esc(L('sizes'))}: ${esc(Object.entries(x.sizes || {}).map(([s, q]) => `${s} ${fmtNum(q)}`).join(' · '))}</div>
        ${lines.filter((l) => l.design === x.design && l.colour === x.colour).map((l, i) => listCard({
          title: `<b>${fmtNum(i + 1)}. ${esc(fmtName(l.party))}</b>`,
          status: statusChip(l.grade ? `${L('grade')} ${l.grade}` : L('noGrade'), l.grade ? '' : 'amber') + (l.test ? statusChip('TEST', 'red') : ''),
          sub: dots(`${esc(l.size)} · ${fmtNum(l.pcs)} ${esc(L('pcs'))}`, l.filled ? `${fmtNum(l.filled)} ${esc(L('filled'))}` : '', l.salesman || '',
            l.advance_due ? (l.advance_received >= l.advance_due ? `${esc(L('advOk'))}` : `<span class="bad">${esc(L('adv'))} ${fmtMoney(l.advance_due)}</span>`) : '',
            l.cancel_rate ? `${esc(L('cxl'))} ${fmtNum(l.cancel_rate)}%` : ''),
          main: `<span class="rp-row"><button data-mv="${esc(l.id)}" data-by="-1" aria-label="Up">${L('up')}</button><button data-mv="${esc(l.id)}" data-by="1" aria-label="Down">${L('down')}</button></span>` })).join('')}
      </section>`).join('');
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'preh' }) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">
        <div class="rp-row" style="align-items:center"><h2 style="font-size:20px;font-weight:600;margin:0">${esc(L('title'))}</h2><button class="btn-main" data-new style="margin-left:auto">${esc(L('add'))}</button></div><div data-form></div>
        ${d && d.advance && d.advance.on !== 'ON' ? `<div class="muted">${esc(L('off'))}</div>` : ''}
        ${d && d.no_grade && d.no_grade.length ? `<div class="card"><b>${esc(L('noGrade'))}</b>: ${esc(d.no_grade.map(fmtName).join(', '))}</div>` : ''}${body}</main>`;
    setTitle('Pre-orders', 'List');
    wireMenus(root, draw);
    root.querySelector('#preh').onclick = () => goHome();
    root.querySelector('[data-new]').onclick = async (e) => {
      const box = root.querySelector('[data-form]'); box.innerHTML = '<div class="card">…</div>'; e.currentTarget.hidden = true;
      try { open = open || await rpc('ruh_preorder_open'); } catch { open = { designs: [], parties: [] }; }
      newForm(box, open, (saved) => { if (saved) load(); else draw(); });
    };
    root.querySelectorAll('[data-mv]').forEach((b) => b.onclick = async (e) => {
      await save('ruh_preorder_set', { p: { do: 'move', id: b.dataset.mv, by: Number(b.dataset.by) } }, e.currentTarget); load(); });
  };
  const load = async () => { try { d = await rpc('ruh_preorders'); } catch { d = { designs: [], lines: [] }; } draw(); };
  draw(); load();
}
