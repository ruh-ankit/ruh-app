// Pre-orders — Super Admin (Ankit 30 Nov 2026 19:34). By design + colour: pre-ordered vs in production vs short (red),
// then the customers in filling order (grade A+ → A → B → C → no grade, then time). Super Admin moves a customer up / down
// (logged). Lines waiting for an advance show it. Every pre-order is TEST while the Google apps are the real system.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { fmtMoney, fmtDate, fmtNum, fmtName } from '../../shared/format.js';

const W = {
  en: { title: 'Pre-orders', pre: 'Pre-ordered', prod: 'In production', short: 'Short', due: 'Due', none: 'No pre-orders yet', grade: 'Grade',
    noGrade: 'Set grade', adv: 'Advance due', advOk: 'Advance paid', up: '↑', down: '↓', pcs: 'pcs', filled: 'filled', off: 'Advance: off' },
  hi: { title: 'प्री-ऑर्डर', pre: 'प्री-ऑर्डर', prod: 'बन रहा', short: 'कम', due: 'तारीख', none: 'अभी कोई प्री-ऑर्डर नहीं', grade: 'ग्रेड',
    noGrade: 'ग्रेड लगाएँ', adv: 'एडवांस बाकी', advOk: 'एडवांस आया', up: '↑', down: '↓', pcs: 'पीस', filled: 'भरा', off: 'एडवांस: बंद' },
  bn: { title: 'প্রি-অর্ডার', pre: 'প্রি-অর্ডার', prod: 'তৈরি হচ্ছে', short: 'কম', due: 'তারিখ', none: 'এখনও প্রি-অর্ডার নেই', grade: 'গ্রেড',
    noGrade: 'গ্রেড দিন', adv: 'অ্যাডভান্স বাকি', advOk: 'অ্যাডভান্স এসেছে', up: '↑', down: '↓', pcs: 'পিস', filled: 'ভরা', off: 'অ্যাডভান্স: বন্ধ' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function openPreorders(root, goHome, me) {
  let d = null;
  const draw = () => {
    const lines = d ? d.lines : [];
    const body = !d ? '<div class="card">…</div>' : !d.designs.length ? `<div class="card">${esc(L('none'))}</div>` : d.designs.map((x) => `<section class="card">
        <h3>D.No ${esc(x.design)} · ${esc(fmtName(x.colour))}</h3>
        <div class="stats ag-cards"><div class="stat"><span>${esc(L('pre'))}</span><b>${fmtNum(x.preordered)}</b></div>
          <div class="stat"><span>${esc(L('prod'))}</span><b>${fmtNum(x.in_production)}</b>${x.due ? `<i>${esc(L('due'))} ${esc(fmtDate(x.due))}</i>` : ''}</div>
          <div class="stat"><span>${esc(L('short'))}</span><b class="${x.short > 0 ? 'bad' : ''}">${fmtNum(x.short)}</b></div></div>
        <div class="muted">${esc(Object.entries(x.sizes || {}).map(([s, q]) => `${s} ${fmtNum(q)}`).join(' · '))}</div>
        ${lines.filter((l) => l.design === x.design && l.colour === x.colour).map((l, i) => listCard({
          title: `<b>${fmtNum(i + 1)}. ${esc(fmtName(l.party))}</b>`,
          status: statusChip(l.grade ? `${L('grade')} ${l.grade}` : L('noGrade'), l.grade ? '' : 'amber') + (l.test ? statusChip('TEST', 'red') : ''),
          sub: dots(`${esc(l.size)} · ${fmtNum(l.pcs)} ${esc(L('pcs'))}`, l.filled ? `${fmtNum(l.filled)} ${esc(L('filled'))}` : '', l.salesman || '',
            l.advance_due ? (l.advance_received >= l.advance_due ? `${esc(L('advOk'))}` : `<span class="bad">${esc(L('adv'))} ${fmtMoney(l.advance_due)}</span>`) : '',
            l.cancel_rate ? `${fmtNum(l.cancel_rate)}% ✕` : ''),
          main: `<span class="rp-row"><button data-mv="${esc(l.id)}" data-by="-1" aria-label="Up">${L('up')}</button><button data-mv="${esc(l.id)}" data-by="1" aria-label="Down">${L('down')}</button></span>` })).join('')}
      </section>`).join('');
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'preh' }) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">
        ${d && d.advance && d.advance.on !== 'ON' ? `<div class="muted">${esc(L('off'))}</div>` : ''}
        ${d && d.no_grade && d.no_grade.length ? `<div class="card"><b>${esc(L('noGrade'))}</b>: ${esc(d.no_grade.map(fmtName).join(', '))}</div>` : ''}${body}</main>`;
    setTitle('Pre-orders', 'List');
    wireMenus(root, draw);
    root.querySelector('#preh').onclick = () => goHome();
    root.querySelectorAll('[data-mv]').forEach((b) => b.onclick = async (e) => {
      await save('ruh_preorder_set', { p: { do: 'move', id: b.dataset.mv, by: Number(b.dataset.by) } }, e.currentTarget); load(); });
  };
  const load = async () => { try { d = await rpc('ruh_preorders'); } catch { d = { designs: [], lines: [] }; } draw(); };
  draw(); load();
}
