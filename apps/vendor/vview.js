// Vendor App — what one vendor sees (rulebook "Rulebook – Vendor App"; Google live v2026-11-27 20:40): pending / old POs with
// Accept / Query, differences, ledger + quarterly check + PDF, uploads, insights, samples, notices and "My details".
// Everything shown comes from the server already cut to this vendor's rows (vendor.data). Vendors do not sign in yet: the
// Super Admin opens this in "Preview as vendor" and its buttons save TEST only.
import { pick, lang } from '../../shared/words.js';
import { statusChip, listCard, dots, stats, howTo, menu } from '../../shared/clean.js';
import { head, empty, filter } from '../../shared/list_look.js';
import { fmtDate, fmtNum, fmtMoney, unitText, fmtMonth } from '../../shared/format.js';
import { printPaper, paperWord } from '../../shared/ui.js';
import { esc } from '../../shared/core.js';
import { VW } from './words.js';

const L = pick(VW);
const Lv = (k, o) => { let s = L(k) || k; if (o) Object.keys(o).forEach((x) => { s = s.replace('{' + x + '}', o[x]); }); return s; };
export const vTabs = () => [{ key: 'pend', name: L('pend'), ic: 'list' }, { key: 'old', name: L('old'), ic: 'archive' }, { key: 'diff', name: L('diff'), ic: 'alert' },
  { key: 'led', name: L('led'), ic: 'rupee' }, { key: 'ups', name: L('ups'), ic: 'file' }, { key: 'ins', name: L('ins'), ic: 'chart' }, { key: 'more', name: L('details'), ic: 'users' }];
const none = (btn) => empty(L('none'), btn);
const due = (P) => (P.dueIn == null ? '' : P.dueIn < 0 ? statusChip(Lv('lateBy', { n: -P.dueIn }), 'red') : P.dueIn === 0 ? statusChip(L('today'), 'amber')
  : statusChip(Lv('dueIn', { n: P.dueIn }), P.dueIn <= 3 ? 'amber' : ''));
const qty = (n, u) => `${fmtNum(n)} ${esc(unitText(u))}`;
function lines(P, showRecv) {
  return `<table class="tbl ag-led"><thead><tr><th>${esc(L('design'))}</th><th>${esc(L('item'))}</th><th class="n">${esc(L('qty'))}</th><th class="n">${esc(L('rate'))}</th>
    <th class="n">${esc(showRecv ? L('recv') : L('left'))}</th></tr></thead><tbody>${P.lines.map((l) => `<tr><td><b>${esc(l.d || '')}</b> <small class="muted">${esc(l.colour || '')}</small></td>
    <td>${esc(l.item || '')}</td><td class="n">${qty(l.qty, l.uom)}</td><td class="n">${l.rate ? fmtMoney(l.rate) : '–'}</td><td class="n">${showRecv ? (l.rec ? fmtNum(l.rec) : '–') : `<b>${l.left ? fmtNum(l.left) : '–'}</b>`}</td></tr>
    ${showRecv && l.recv.length ? `<tr><td colspan="5" class="muted">${l.recv.map((r) => `<span style="display:block">${esc(dots(fmtDate(r.date), fmtNum(r.qty), r.type, r.challan, r.issue))}</span>`).join('')}</td></tr>` : ''}`).join('')}</tbody></table>`;
}
const noticeText = (n) => ({ hi: n.hi, bn: n.bn, gu: n.gu }[lang()] || n.text);

const S = {
  pend: (D, act) => D.notices.map((n) => `<section class="card"><span class="label">${esc(L('notices'))} · ${esc(fmtDate(n.at))}</span><b>${esc(n.title)}</b><div>${esc(noticeText(n))}</div></section>`).join('')
    + (D.pending.length ? D.pending.map((P) => {
      const rp = P.reply, can = act && (!rp || rp.reply !== 'Accepted');
      return `<section class="card"><div class="lc-1"><b>${esc(L('po'))} ${esc(P.no)}</b><span class="muted">${esc(fmtDate(P.date))}</span><span style="flex:1"></span>${due(P)}</div>
        <div class="lc-2">${esc(dots(`${L('due')} ${fmtDate(P.exp)}`, `${L('left')} ${fmtNum(P.left)}`))}</div>${lines(P, false)}
        ${rp ? `<div class="lc-2">${esc(rp.reply === 'Accepted' ? L('accepted') : `${L('queried')}: ${rp.note || ''}`)}${rp.answer ? `<br><b>${esc(L('answer'))}:</b> ${esc(rp.answer)}` : ''}</div>` : ''}
        ${can ? `<div class="lc-1"><button class="btn-main" data-acc="${esc(P.no)}">${esc(L('accept'))}</button>${menu('q:' + P.no, [{ label: L('query'), attr: `data-qry="${esc(P.no)}"` }])}</div>` : ''}</section>`;
    }).join('') : none()),
  old: (D) => (D.old.length ? D.old.map((P) => `<section class="card"><div class="lc-1"><b>${esc(L('po'))} ${esc(P.no)}</b><span class="muted">${esc(fmtDate(P.date))}</span></div>${lines(P, true)}</section>`).join('') : none()),
  diff: (D, act, staff) => (D.diffs.length ? D.diffs.map((x) => listCard({
    title: `<span class="lc-t"><b>${esc(L('po'))} ${esc(x.po)}</b> · ${esc(dots(x.d, x.colour))}</span>`, status: statusChip(x.open ? L('open') : L('sorted'), x.open ? 'red' : 'green'),
    main: staff ? `<button data-note="${esc(x.id)}">${esc(L('write'))}</button>` : '',
    sub: dots(esc(fmtDate(x.date)), fmtNum(x.qty), esc(x.issue || x.type || '')), extra: x.note ? `<div class="lc-2"><b>Ruh:</b> ${esc(x.note)}</div>` : '' })).join('') : none()),
  led: (D, act) => {
    const G = D.ledger, c = D.ledgerCheck;
    if (!G.found) return `<div class="card muted">${esc(L('notFound'))}</div>`;
    return stats([{ label: L('bal'), q: fmtMoney(G.balance) }, { label: L('paidt'), q: fmtMoney(G.paidTotal) }])
      + `<section class="card"><span class="label">${esc(Lv('lcheck', { q: c.quarter }))}</span>${c.reply ? `<div>${esc(Lv('lsaid', { r: c.reply === 'OK' ? L('lok') : L('lnot') }))} · ${esc(fmtDate(c.at))}</div>` : ''}
        ${act ? `<div class="row2"><button class="btn-main" data-lok>${esc(L('lok'))}</button><button data-lnot>${esc(L('lnot'))}</button></div>` : ''}</section>`
      + (G.schedule.length ? `<section class="card"><span class="label">${esc(L('sched'))}</span><table class="tbl ag-led"><tbody>${G.schedule.map((s) => `<tr><td>${esc(L('bill'))} ${esc(s.no)}<br><small class="muted">${esc(fmtDate(s.date))}</small></td>
          <td class="n">${fmtMoney(s.left)}</td><td class="n"${s.late ? ' style="color:var(--red)"' : ''}>${esc(L('nextpay'))} ${esc(fmtDate(s.due))}</td></tr>`).join('')}</tbody></table></section>` : '')
      + `<section class="card"><div class="lc-1">${filter(L('filter'), `<div class="row2"><label class="label">${esc(L('from'))}<input type="date" data-lf value="${esc(D._lf || '')}"></label>
          <label class="label">${esc(L('to'))}<input type="date" data-lt value="${esc(D._lt || '')}"></label></div>`).replace('<details', `<details${D._lf || D._lt ? ' open' : ''}`)}
          <span style="flex:1"></span><button data-pdf>${esc(L('pdf'))}</button></div>${ledTable(D)}</section>`;
  },
  ups: (D, act) => (act ? `<section class="card"><label class="label">${esc(L('kind'))}</label><select data-uk>${[['Tracking slip', 'slip'], ['Invoice', 'inv'], ['Debit note', 'dn'], ['Other', 'other']]
      .map(([v, k]) => `<option value="${v}">${esc(L(k))}</option>`).join('')}</select>
      <span class="label">${esc(L('forpo'))} / ${esc(L('sample'))}</span><div class="chips"><button class="chip on" data-uf="PO">${esc(L('forpo'))}</button><button class="chip" data-uf="Sample">${esc(L('sample'))}</button></div>
      <select data-up><option value="">${esc(L('po'))}</option>${D.pending.concat(D.old.slice(0, 30)).map((P) => `<option>${esc(P.no)}</option>`).join('')}</select>
      <div data-slip class="row2"><label class="label">${esc(L('courier'))}<input data-uc></label><label class="label">${esc(L('docket'))}<input data-ud data-nocalc inputmode="numeric"></label></div>
      <label class="label">${esc(L('file'))}<input type="file" data-ufile accept=".pdf,.xls,.xlsx,image/*"></label><button class="btn-main big" data-upl>${esc(L('upload'))}</button></section>` : '')
    + (D.uploads.length ? D.uploads.map((u) => listCard({ title: `<span class="lc-t"><b>${esc(u.kind)}</b> · ${esc(u.po ? `${L('po')} ${u.po}` : u.for)}</span>`,
      status: statusChip(u.status === 'Checked' ? L('st_chk') : L('st_recv'), u.status === 'Checked' ? 'green' : ''),
      main: act && u.status !== 'Checked' ? `<button data-rep="${esc(u.id)}">${esc(L('replace'))}</button>` : '',
      sub: dots(esc(u.name || ''), esc(fmtDate(u.at)), esc(dots(u.courier, u.docket))) })).join('') : none()),
  ins: (D) => {
    const I = D.ins, max = Math.max(1, ...I.months.map((m) => m.v)), pct = (v) => (v == null ? '–' : `${fmtNum(v)}%`);
    const sc = [I.onTime, I.fill, I.qual].filter((x) => x != null), avg = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null;
    return stats([{ label: L('score'), q: avg == null ? '–' : avg >= 85 ? 'A' : avg >= 70 ? 'B' : 'C' }, { label: L('ontime'), q: pct(I.onTime) }, { label: L('fill'), q: I.fill ? pct(I.fill) : '–' },
      { label: L('rejp'), q: pct(I.rejPct) }, { label: L('paidt'), q: fmtMoney(I.paid) }, { label: L('avgpay'), q: I.avgPayDays == null ? '–' : fmtNum(I.avgPayDays) }])
      + `<section class="card"><span class="label">${esc(L('bought'))}</span>${!I.months.some((m) => m.v) ? `<div class="muted">${esc(L('none'))}</div>` : I.months.filter((m) => m.v).map((m) => `<div class="lc-1"><span class="muted" style="width:56px">${esc(fmtMonth(m.m, 'year'))}</span>
          <i style="display:block;height:8px;border-radius:4px;background:var(--gold);width:${Math.round(m.v / max * 55)}%"></i><span>${fmtMoney(m.v)}</span></div>`).join('')}
        ${I.years.filter((y) => y.v).map((y) => `<div class="lc-2">${esc(y.y)}: <b>${fmtMoney(y.v)}</b></div>`).join('')}</section>`
      + `<section class="card"><span class="label">${esc(L('topd'))}</span><table class="tbl ag-led"><tbody>${I.designs.map((d) => `<tr><td><b>${esc(d.d)}</b></td><td class="n">${fmtNum(d.qty)}</td>
          <td class="muted">${esc(d.pos.join(', '))}</td></tr>`).join('')}</tbody></table></section>`;
  },
  more: (D, act) => `<h3>${esc(L('samples'))}</h3>` + (D.samples.length ? D.samples.map((s) => listCard({ title: `<span class="lc-t"><b>${esc(s.d || '')}</b> ${esc(s.what || '')}</span>`,
      status: statusChip(L(String(s.status).toLowerCase()) || s.status, { Approved: 'green', Rejected: 'red' }[s.status] || ''),
      sub: dots(s.sent ? `${esc(L('sent'))} ${esc(fmtDate(s.sent))}` : '', s.recd ? `${esc(L('received'))} ${esc(fmtDate(s.recd))}` : '', esc(s.docket || '')),
      extra: s.note ? `<div class="lc-2">${esc(s.note)}</div>` : '' })).join('') : none())
    + `<h3>${esc(L('details'))}</h3><section class="card"><table class="tbl ag-led"><tbody>${Object.keys(D.details).map((k) => `<tr><td class="muted">${esc(k)}</td><td>${esc(D.details[k])}</td>
        <td>${act ? `<button data-det="${esc(k)}">${esc(L('askchg'))}</button>` : ''}</td></tr>`).join('')}</tbody></table>
      ${D.waiting.map((w) => `<div>${statusChip(L('waiting'), 'amber')} ${esc(w.field)} → ${esc(w.value)}</div>`).join('')}
      ${act ? `<button class="btn-main" data-det="">${esc(L('add'))}</button>` : ''}</section>`,
};
function ledRows(D) { const f = D._lf || '', t = D._lt || ''; return D.ledger.rows.filter((r) => (!f || String(r.date) >= f) && (!t || String(r.date) <= t)); }
function ledTable(D) {
  const rows = ledRows(D);
  return `<table class="tbl ag-led"><thead><tr><th>${esc(paperWord('date'))}</th><th>${esc(paperWord('entry'))}</th><th class="n">${esc(L('bill'))}</th><th class="n">${esc(L('paidadj'))}</th><th class="n">${esc(L('bal'))}</th></tr></thead><tbody>
    ${rows.length ? rows.map((r) => `<tr><td>${esc(fmtDate(r.date))}</td><td>${esc(r.kind)}<br><small class="muted">${esc(r.ref || '')}</small></td><td class="n">${r.cr ? fmtMoney(r.cr) : '–'}</td>
      <td class="n">${r.dr ? fmtMoney(r.dr) : '–'}</td><td class="n">${fmtMoney(r.bal)}</td></tr>`).join('') : `<tr><td colspan="5" class="muted">${esc(L('none'))}</td></tr>`}</tbody></table>`;
}
/** the body of one vendor tab; act = the vendor's buttons are shown (TEST), staff = Ruh staff extras (note for vendor) */
export const vendorBody = (D, tab, act, staff, top = '') => `${head({ title: esc(D.me.name), note: esc((vTabs().find((x) => x.key === tab) || {}).name || ''), extra: top })}${howTo(esc(L('h_prev')))}${(S[tab] || S.pend)(D, act, staff)}`;

/** a small sheet with fields + Send */
export function sheet(title, fields, btn) {
  const el = document.createElement('div'); el.className = 'rh-sheet';
  el.innerHTML = `<div class="card"><b>${esc(title)}</b>${fields}<div class="row2"><button class="big" data-x>✕</button><button class="big btn-main" data-ok>${esc(btn)}</button></div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) el.remove(); });
  return el;
}
/** wires the vendor buttons. A = { act(p, btn) → server answer, reload(), note(entry) } */
export function wireVendor(root, D, A, redraw) {
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => f(e.currentTarget); });
  const ask = (title, ph, payload) => { const s = sheet(title, `<textarea data-t placeholder="${esc(ph)}"></textarea>`, L('send'));
    s.querySelector('[data-ok]').onclick = async (e) => { const r = await A.act({ ...payload, note: s.querySelector('[data-t]').value }, e.currentTarget); if (r) s.remove(); }; };
  on('[data-acc]', (b) => A.act({ do: 'reply', po: b.dataset.acc, reply: 'Accepted' }, b));
  on('[data-qry]', (b) => ask(`${L('query')} · ${L('po')} ${b.dataset.qry}`, L('write'), { do: 'reply', po: b.dataset.qry, reply: 'Query' }));
  on('[data-lok]', (b) => A.act({ do: 'ledger', reply: 'OK' }, b));
  on('[data-lnot]', () => ask(L('lnot'), L('write'), { do: 'ledger', reply: 'Not matching' }));
  on('[data-note]', (b) => A.note(b.dataset.note));
  on('[data-det]', (b) => { const s = sheet(L('askchg'), `<input data-f list="vdf" value="${esc(b.dataset.det)}" placeholder="${esc(L('field'))}"><datalist id="vdf">${FIELDS.map((x) => `<option>${esc(x)}</option>`).join('')}</datalist>
      <textarea data-v placeholder="${esc(L('value'))}"></textarea>`, L('send'));
    s.querySelector('[data-ok]').onclick = async (e) => { if (await A.act({ do: 'detail', field: s.querySelector('[data-f]').value, value: s.querySelector('[data-v]').value }, e.currentTarget)) s.remove(); }; });
  const lf = root.querySelector('[data-lf]'), lt = root.querySelector('[data-lt]');
  if (lf) lf.onchange = () => { D._lf = lf.value; redraw(); };
  if (lt) lt.onchange = () => { D._lt = lt.value; redraw(); };
  on('[data-pdf]', () => printPaper(`${L('led')} · ${D.me.name}`, `${ledTable(D)}<p><b>${esc(L('bal'))}: ${fmtMoney(D.ledger.balance)}</b></p>`));
  // uploads
  const uk = root.querySelector('[data-uk]');
  if (uk) {
    let forWhat = 'PO', rep = '';
    const show = () => { root.querySelector('[data-slip]').hidden = uk.value !== 'Tracking slip'; root.querySelector('[data-up]').hidden = forWhat === 'Sample';
      root.querySelectorAll('[data-uf]').forEach((c) => c.classList.toggle('on', c.dataset.uf === forWhat)); };
    uk.onchange = show; on('[data-uf]', (c) => { forWhat = c.dataset.uf; show(); }); show();
    on('[data-rep]', (b) => { rep = b.dataset.rep; root.querySelector('[data-ufile]').scrollIntoView(); root.querySelector('[data-upl]').textContent = L('replace'); });
    on('[data-upl]', (b) => {
      const f = root.querySelector('[data-ufile]').files[0]; if (!f) return A.say(L('file') + '?');
      if (!/\.(pdf|xlsx?|jpe?g|png|heic|webp)$/i.test(f.name)) return A.say(L('ftype'));
      if (f.size > 2 * 1024 * 1024) return A.say(L('toobig'));
      const rd = new FileReader();
      rd.onload = () => A.act({ do: 'upload', kind: uk.value, for: forWhat, po: forWhat === 'Sample' ? '' : root.querySelector('[data-up]').value,
        courier: root.querySelector('[data-uc]').value, docket: root.querySelector('[data-ud]').value, name: f.name, type: f.type, data: rd.result, replace: rep }, b);
      rd.readAsDataURL(f);
    });
  }
}
const FIELDS = ['Brand name', 'Billing name', 'GSTIN', 'PAN', 'Office address', 'Dispatch address', 'Sales person', 'Accounts person', 'Dispute person', 'Email',
  'Extra WhatsApp numbers', 'Bank details', 'Transport', 'Agent'];
