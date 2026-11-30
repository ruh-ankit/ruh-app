// Vendor App — Ruh side on the server (rulebook "Rulebook – Vendor App", 30 Nov 2026 night). Vendors do not sign in yet.
// Vendor list (PO suppliers join by themselves) and "Preview as vendor": that vendor's POs, receipts, ledger, insights only.
// Never-made design numbers show "—". Read-only: setting mobiles, PINs and notices stay in Google during the parallel run.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, unitText } from '../../shared/format.js';
import { printPaper } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Vendor App', vendors: 'Vendors', pos: 'My POs', rec: 'Receipts', led: 'Ledger', ins: 'Insights', back: 'Back', open: 'open lines',
    pending: 'Pending', received: 'Received', late: 'Late', notIn: 'Not in app', off: 'Off', noMobile: 'No mobile', due: 'Due', bills: 'Bills to pay',
    paid: 'Payments', pdf: 'Ledger PDF', ontime: 'On time', lines: 'Lines', ordered: 'Ordered', none: 'Nothing here', search: 'Search', preview: 'Preview as vendor',
    h1: 'This is what the vendor will see. Vendors do not sign in yet.' },
  hi: { title: 'वेंडर ऐप', vendors: 'वेंडर', pos: 'मेरे PO', rec: 'माल आया', led: 'खाता', ins: 'जानकारी', back: 'वापस', open: 'खुली लाइन',
    pending: 'बाकी', received: 'आया', late: 'देर', notIn: 'ऐप में नहीं', off: 'बंद', noMobile: 'मोबाइल नहीं', due: 'तारीख', bills: 'देने के बिल',
    paid: 'भुगतान', pdf: 'खाता PDF', ontime: 'समय पर', lines: 'लाइन', ordered: 'ऑर्डर', none: 'कुछ नहीं', search: 'खोजें', preview: 'वेंडर की तरह देखें',
    h1: 'वेंडर यही देखेगा। वेंडर अभी साइन इन नहीं करते।' },
  bn: { title: 'ভেন্ডর অ্যাপ', vendors: 'ভেন্ডর', pos: 'আমার PO', rec: 'মাল এসেছে', led: 'খাতা', ins: 'তথ্য', back: 'ফিরে যান', open: 'খোলা লাইন',
    pending: 'বাকি', received: 'এসেছে', late: 'দেরি', notIn: 'অ্যাপে নেই', off: 'বন্ধ', noMobile: 'মোবাইল নেই', due: 'তারিখ', bills: 'দেওয়ার বিল',
    paid: 'পেমেন্ট', pdf: 'খাতা PDF', ontime: 'সময়ে', lines: 'লাইন', ordered: 'অর্ডার', none: 'কিছু নেই', search: 'খুঁজুন', preview: 'ভেন্ডরের মতো দেখুন',
    h1: 'ভেন্ডর এটাই দেখবে। ভেন্ডর এখনও সাইন ইন করে না।' },
};
const L = pick(W);

export function openVendor(root, goHome, me) {
  const S = { list: LS.json('ruh.vendors'), v: null, key: '', tab: 'pos', q: '' };
  const listHtml = () => {
    const k = S.q.trim().toLowerCase();
    return `<input id="vq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">${(S.list || []).filter((v) => !k || v.n.toLowerCase().includes(k)).map((v) => listCard({
      title: `<button class="lc-t" data-v="${esc(v.k)}">${esc(fmtName(v.n))}</button>`,
      status: (!v.in_app ? statusChip(L('notIn')) : !v.active ? statusChip(L('off'), 'red') : '') + (v.in_app && !v.mobile ? statusChip(L('noMobile'), 'amber') : ''),
      sub: dots(`${fmtNum(v.open)} ${esc(L('open'))}`, v.pending ? `${esc(L('pending'))} ${fmtNum(v.pending)}` : ''),
      main: `<button data-v="${esc(v.k)}">${esc(L('preview'))}</button>` })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}${howTo(esc(L('h1')))}`;
  };
  const vHtml = () => {
    const v = S.v; if (!v) return '<div class="card muted">…</div>';
    const body = S.tab === 'rec' ? v.receipts.map((r) => listCard({ title: `<b>${esc(r.po)}</b> · ${esc(dots(r.design, r.colour))}`, status: statusChip(r.type || '', /reject|short|cancel/i.test(r.type || '') ? 'red' : 'green'),
        sub: dots(esc(fmtDate(r.date)), fmtNum(r.qty), esc(r.issue || ''), esc(r.challan || '')), extra: r.note ? `<div class="lc-2 muted">${esc(r.note)}</div>` : '' })).join('')
      : S.tab === 'led' ? `<button class="btn-main" data-pdf>${esc(L('pdf'))}</button><section class="card"><h3>${esc(L('bills'))}</h3>${v.ledger.bills.map((b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill))} · ${fmtMoney(b.amount)}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>
        <section class="card"><h3>${esc(L('paid'))}</h3>${v.ledger.paid.map((p) => `<div class="ag-todo">${esc(dots(fmtDate(p.date), p.type))} · ${fmtMoney(p.amount)}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`
      : S.tab === 'ins' ? `<div class="stats"><div class="stat"><span>${esc(L('lines'))}</span><b>${fmtNum(v.insights.lines)}</b></div><div class="stat"><span>${esc(L('ordered'))}</span><b>${fmtNum(v.insights.ordered)}</b></div>
        <div class="stat"><span>${esc(L('received'))}</span><b>${fmtNum(v.insights.received)}</b></div><div class="stat"><span>${esc(L('ontime'))}</span><b>${fmtNum(v.insights.ontime)}%</b></div></div>`
      : v.pos.map((p) => listCard({ title: `<b>${esc(p.po)}</b> · ${esc(dots(p.design, p.colour, p.item))}`, status: p.late ? statusChip(L('late'), 'red') : '',
        sub: dots(esc(fmtDate(p.date)), `${fmtNum(p.qty)} ${esc(unitText(p.uom))}`, `${esc(L('received'))} ${fmtNum(p.received)}`, p.pending > 0 ? `<b>${esc(L('pending'))} ${fmtNum(p.pending)}</b>` : '', p.due ? `${esc(L('due'))} ${esc(fmtDate(p.due))}` : '') })).join('');
    return `<button data-back>← ${esc(L('back'))}</button><h3>${esc(fmtName(v.name || ''))}</h3>${body || `<div class="card muted">${esc(L('none'))}</div>`}`;
  };
  const draw = () => {
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'vnh' }) +
      (S.key ? navHtml([{ key: 'pos', name: L('pos'), ic: 'list' }, { key: 'rec', name: L('rec'), ic: 'receive' }, { key: 'led', name: L('led'), ic: 'rupee' }, { key: 'ins', name: L('ins'), ic: 'chart' }], S.tab) : '') +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${S.key ? vHtml() : !S.list ? '<div class="card muted">…</div>' : listHtml()}</main>`;
    setTitle('Vendor App', S.key ? S.tab : 'Vendors');
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    on('#vnh', () => goHome());
    on('[data-v]', async (b) => { S.key = b.dataset.v; S.v = null; S.tab = 'pos'; draw(); try { S.v = await rpc('ruh_vendor_view', { p_key: S.key }); } catch { } draw(); });
    on('[data-back]', () => { S.key = ''; S.v = null; draw(); });
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; draw(); });
    on('[data-pdf]', () => printPaper(`${L('led')} · ${fmtName(S.v.name || '')}`, `<table class="ag-led"><tbody>${S.v.ledger.bills.map((b) =>
      `<tr><td>${esc(fmtDate(b.date))}</td><td>${esc(b.bill)}</td><td class="n">${fmtMoney(b.amount)}</td></tr>`).join('')}</tbody></table>`));
    const vq = root.querySelector('#vq');
    if (vq) vq.oninput = () => { S.q = vq.value; draw(); const n = root.querySelector('#vq'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
  };
  draw();
  rpc('ruh_vendor_list').then((l) => { S.list = l; LS.put('ruh.vendors', l); if (!S.key) draw(); }).catch(() => {});
}
