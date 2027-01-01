// Vendor App — Ruh side on the server (rulebook "Rulebook – Vendor App"; parity with Google live v2026-11-27 20:40).
// Tabs: Vendors (PO suppliers join by themselves; Super Admin: settings + "Preview as vendor"), Uploads to check, Queries
// (PO replies + detail changes the Super Admin approves), Samples, Notices, Ledger checks. Parallel run: every save is TEST,
// vendors do not sign in, nothing is sent to any vendor. Mobile, PIN and on / off stay in the Google app until Ankit says so.
import { softly, softSet } from '../../shared/soft.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick, lang, setLang } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { askBtn } from '../../shared/askchange.js';
import { useLook, head, empty, skel } from '../../shared/list_look.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { liveData } from '../../shared/live.js';
import { toast } from '../../shared/ui.js';
import { fmtDate, fmtNum, fmtName, fmtQtys } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { viewReal } from '../../shared/config.js';
import { SW, VW } from './words.js';
import { vTabs, vendorBody, wireVendor, sheet } from './vview.js';
import { pmCss, pmGradeBig } from '../../shared/premium.js';
export { openVendorLogin } from './vlogin.js';

const A = pick(SW), L = pick(VW);
// Real view (go-live 1 Dec 2026): the Vendor App has no real saves yet, so "Real only" shows only real data — the vendor list,
// Preview as vendor (read only) and the Checks list. Every TEST row, TEST count, TEST button and the bell are hidden.
const real = () => viewReal();
const TABS = () => (real() ? [{ key: 'vendors', name: A('vendors'), ic: 'users' }, { key: 'checks', name: A('checks'), ic: 'check' }]
  : [{ key: 'vendors', name: A('vendors'), ic: 'users' }, { key: 'uploads', name: A('uploads'), ic: 'file' }, { key: 'queries', name: A('queries'), ic: 'inbox' },
  { key: 'samples', name: A('samples'), ic: 'box' }, { key: 'notices', name: A('notices'), ic: 'bell' }, { key: 'checks', name: A('checks'), ic: 'check' }]);
/** what a vendor sees, without any TEST row (replies, notes, notices, samples, uploads, details, ledger check) */
const realOnly = (D) => ({ ...D, pending: D.pending.map((P) => ({ ...P, reply: null })), old: D.old.map((P) => ({ ...P, reply: null })),
  diffs: D.diffs.map((x) => ({ ...x, note: null, open: true })), notices: [], samples: [], uploads: [], details: {}, waiting: [],
  ledgerCheck: { quarter: D.ledgerCheck.quarter } });
const none = (btn = '') => empty(A('none'), btn);
const T = () => statusChip('TEST', 'amber');   // every row on these tabs is a TEST entry during the parallel run
const answer = (r, okMsg) => { if (r && r.ok) { toast(okMsg || r.msg || '✓'); return true; } toast((r && r.msg) || '?', true); return false; };

export function openVendor(root, goHome, me) {
  const S = { d: null, tab: 'vendors', q: '', prev: null, ptab: 'pend', live: true, more: false, arc: null };
  useLook(); pmCss();
  const sa = () => !!(S.d && S.d.me.sa), rank = () => (S.d ? S.d.me.rank : 0);
  const busy = () => !!document.querySelector('.rh-sheet') || !!document.body.dataset.saving;
  let feed = null;
  const reload = async () => { if (feed) await feed.now(); if (S.prev) await openPreview(S.prev.me.key, true); else draw(); };
  const staff = (p, btn, msg) => save('ruh_vendor_staff', { p }, btn).then((r) => { const ok = answer(r, msg); if (ok) reload(); return ok; }).catch(() => { toast('?', true); return false; });

  async function openPreview(k, keepTab) {
    try { const d = await rpc('ruh_vendor_view', { p_key: k }); if (d && d.ok === false) return answer(d);
      S.prev = d; if (!keepTab) S.ptab = 'pend'; draw(); } catch { return toast('?', true); }
    // the vendor's grade, big, for staff only (Ankit 6 Dec) — from Business Analysis; the vendor's own app never asks for it
    if (!S.pg || S.pg.key !== k) { S.pg = { key: k, g: '' }; rpc('ruh_grade_of', { p_kind: 'vendor', p_key: k }).then((g) => { if (S.prev && S.prev.me.key === k && g && g.g) { S.pg = { key: k, g: g.g, score: g.score }; draw(); } }).catch(() => {}); }
  }
  const vendorsHtml = () => {
    const k = S.q.trim().toLowerCase(), list = (S.d.vendors || []).filter((v) => !k || v.n.toLowerCase().includes(k));
    return head({ title: esc(A('vendors')), note: fmtNum((S.d.vendors || []).length) }) + `<input type="search" data-q placeholder="${esc(A('search'))}" value="${esc(S.q)}">`
      + (list.length ? list.map((v) => listCard({ title: `<span class="lc-t"><b>${esc(fmtName(v.n))}</b></span>`,
        status: v.test ? statusChip(A('test'), 'amber') : !v.in_app ? statusChip(A('notIn')) : statusChip(v.active ? A('on') : A('off'), v.active ? 'green' : ''),
        main: sa() ? `<button class="btn-main" style="background:var(--gold-soft);color:var(--maroon);box-shadow:none" data-pv="${esc(v.k)}">${esc(A('preview'))}</button>` : '',
        menu: sa() ? menu('v:' + v.k, [real() ? null : { label: A('settings'), attr: `data-set="${esc(v.k)}"` }, { label: A('login'), attr: `data-lgn="${esc(v.k)}"` }]) : '',
        sub: dots(`${fmtNum(v.open)} ${esc(A('open'))}`, v.pending && Object.keys(v.pending).length ? `${esc(A('pending'))} ${esc(typeof v.pending === 'object' ? fmtQtys(v.pending, ' + ') : fmtNum(v.pending))}` : '', v.in_app && !v.mobile ? esc(A('noMobile')) : '', !real() && v.toCheck ? `⇪ ${fmtNum(v.toCheck)}` : '', !real() && v.changes ? `✎ ${fmtNum(v.changes)}` : '', sa() && S.lg && S.lg[v.k] ? `<span data-key="${S.lg[v.k].active ? 'on' : 'off'}">🔑 ${esc(S.lg[v.k].active ? A('lOn') : A('lOff'))}</span>` : '') })).join('') : none());
  };
  const B = {
    vendors: vendorsHtml,
    uploads: () => head({ title: esc(A('uploads')), note: fmtNum(S.d.uploads.length) }) + (S.d.uploads.length ? S.d.uploads.map((u) => listCard({ title: `<span class="lc-t"><b>${esc(fmtName(u.v || ''))}</b> · ${esc(dots(u.kind, u.po ? 'PO ' + u.po : u.for))}</span>`,
      status: T() + (u.status === 'Checked' ? statusChip(`✓ ${u.by || ''}`, 'green') : ''),
      main: u.status !== 'Checked' && rank() >= 2 ? `<button class="btn-main" data-chk="${esc(u.id)}">${esc(A('checked'))}</button>` : '',
      menu: menu('u:' + u.id, [{ label: A('viewFile'), attr: `data-file="${esc(u.id)}"` }]),
      sub: dots(esc(fmtDate(u.at)), esc(u.name || ''), esc(dots(u.courier, u.docket)), u.parcel ? `${esc(A('parcel'))} ${esc(u.parcel)}` : '') })).join('') : none()),
    queries: () => head({ title: esc(A('queries')) }) + `<div class="sl-sec"><span>${esc(A('changes'))}</span></div>` + (S.d.changes.length ? S.d.changes.map((c) => listCard({ title: `<span class="lc-t"><b>${esc(fmtName(c.v || ''))}</b> · ${esc(c.field)}</span>`, status: T(),
        main: sa() ? `<button class="btn-main" data-dec="${esc(c.id)}" data-yes="1">${esc(A('approve'))}</button>` : '',
        menu: sa() ? menu('c:' + c.id, [{ label: A('reject'), attr: `data-dec="${esc(c.id)}" data-yes="0"`, bad: true }]) : '',
        sub: `${esc(c.old || '—')} → <b>${esc(c.val || '')}</b>` })).join('') : none())
      + `<div class="sl-sec"><span>${esc(A('replies'))}</span></div>` + (S.d.replies.length ? S.d.replies.map((r) => listCard({ title: `<span class="lc-t"><b>${esc(fmtName(r.v || ''))}</b> · PO ${esc(r.po)}</span>`,
        status: T() + statusChip(r.reply === 'Query' ? (r.status === 'Open' ? L('query') : L('sorted')) : L('accepted'), r.reply === 'Query' && r.status === 'Open' ? 'amber' : 'green'),
        main: r.reply === 'Query' && r.status === 'Open' && rank() >= 3 ? `<button class="btn-main" data-ans="${esc(r.id)}">${esc(A('answer'))}</button>` : '',
        sub: dots(esc(fmtDate(r.at)), esc(r.note || '')), extra: r.answer ? `<div class="lc-2">Ruh: ${esc(r.answer)}</div>` : '' })).join('') : none()),
    samples: () => head({ title: esc(A('samples')), note: fmtNum(S.d.samples.length), main: rank() >= 2 ? `<button class="btn-main sl-main" data-sam="">${esc(A('news'))}</button>` : '' })
      + (S.d.samples.length ? S.d.samples.map((s) => listCard({
      title: `<span class="lc-t"><b>${esc(fmtName(s.v || ''))}</b> · ${esc(dots(s.d, s.what))}</span>`, status: T() + statusChip(s.status, { Approved: 'green', Rejected: 'red' }[s.status] || ''),
      menu: rank() >= 2 ? menu('s:' + s.id, [{ label: A('edit'), attr: `data-sam="${esc(s.id)}"` }, sa() ? { label: A('arch'), attr: `data-arc="${esc(s.id)}"`, bad: true } : null]) : '',
      sub: dots(esc(fmtDate(s.sent)), esc(fmtDate(s.recd)), esc(s.docket || '')) })).join('') : none())
      + (sa() && S.arc && S.arc.samples.length ? `<details class="sl-flt"><summary>${esc(A('archived'))} · ${fmtNum(S.arc.samples.length)}</summary><div class="sl-list">${S.arc.samples.map((s) => listCard({
        title: `<span class="lc-t"><b>${esc(fmtName(s.v || ''))}</b> · ${esc(dots(s.d, s.what))}</span>`, status: T(), main: `<button data-unarc="${esc(s.id)}">${esc(A('restore'))}</button>`,
        sub: dots(esc(fmtDate(s.at)), esc(s.by || '')) })).join('')}</div></details>` : ''),
    notices: () => head({ title: esc(A('notices')), note: fmtNum(S.d.notices.length), main: sa() ? `<button class="btn-main sl-main" data-ntc="">${esc(A('newn'))}</button>` : '' }) + (S.d.notices.length ? S.d.notices.map((n) => listCard({
      title: `<span class="lc-t"><b>${esc(n.title)}</b></span>`, status: T() + statusChip(n.active ? A('on') : A('off'), n.active ? 'green' : ''),
      menu: sa() ? menu('n:' + n.id, [{ label: A('edit'), attr: `data-ntc="${esc(n.id)}"` }]) : '', sub: dots(esc(n.for), n.from ? esc(fmtDate(n.from)) : '', n.to ? esc(fmtDate(n.to)) : ''),
      extra: `<div class="lc-2">${esc(n.text)}</div>` })).join('') : none()),
    checks: () => head({ title: esc(A('checks')) }) + (S.health && S.health.length ? `<section class="card"><span class="label">${esc(A('look'))}</span>${S.health.map((h) => `<div class="lc-1">${statusChip(A(h.kind), 'amber')}<span>${esc(fmtName(h.v || ''))}</span></div>`).join('')}</section>` : '')
      + (real() ? '' : S.d.checks.length ? S.d.checks.map((c) => listCard({ title: `<span class="lc-t"><b>${esc(fmtName(c.v || ''))}</b> · ${esc(c.q)}</span>`,
      status: T() + statusChip(c.reply === 'OK' ? L('lok') : L('lnot'), c.reply === 'OK' ? 'green' : 'red'), sub: dots(esc(fmtDate(c.at)), esc(c.note || '')) })).join('') : none()),
  };

  function draw() {
    const P = S.prev;
    // bell: what waits for this person (uploads to check from Staff, open queries from Department Head, detail changes for the Super Admin)
    const wq = S.d ? (rank() >= 3 ? S.d.replies.filter((r) => r.reply === 'Query' && r.status === 'Open').length : 0) + (sa() ? S.d.changes.length : 0) : 0;
    const wu = S.d && rank() >= 2 ? S.d.uploads.filter((u) => u.status !== 'Checked').length : 0;
    if (real() && !TABS().some((x) => x.key === S.tab)) S.tab = 'vendors';
    const PV = P && real() ? (S.pr && S.pr.src === P ? S.pr.v : (S.pr = { src: P, v: realOnly(P) }).v) : P;   // one copy, so the ledger dates stay
    softSet(root).innerHTML = topBar({ title: L('app'), me: me && me.name, homeId: 'vnh', live: S.live, bell: P || real() ? '' : `data-bell="${wq ? 'queries' : 'uploads'}"`, n: P || real() ? 0 : wq + wu })
      + navHtml(P ? vTabs() : TABS(), P ? S.ptab : S.tab, P ? L('moreT') : A('moreT'), S.more)
      + `<main class="rh-enter sl">${P ? `<i hidden data-route="v/${esc(encodeURIComponent(P.me.key))}"></i>` : ''}`
      + (P ? `<div class="lc-1"><button data-back>← ${esc(L('back'))}</button><span style="flex:1"></span>${[['en', 'EN'], ['hi', 'हिं'], ['bn', 'বা'], ['gu', 'ગુ']]
          .map(([k, n]) => `<button class="chip${lang() === k ? ' on' : ''}" data-vlang="${k}">${n}</button>`).join('')}</div>${S.pg && S.pg.g && S.pg.key === P.me.key ? `<div class="pm-grline" data-vgrade>${pmGradeBig(S.pg.g, ({ en: 'Grade', hi: 'ग्रेड', bn: 'গ্রেড' })[lang()] || 'Grade')}<span>${esc(fmtName(P.me.name || ''))}${S.pg.score != null ? ` · ${esc(({ en: 'Score', hi: 'अंक', bn: 'নম্বর' })[lang()] || 'Score')} ${fmtNum(S.pg.score)}` : ''}</span></div>` : ''}${real() ? vendorBody(PV, S.ptab, false, false) : vendorBody(P, S.ptab, sa(), rank() >= 2)}`
        : !S.d ? head({ title: esc(A('vendors')) }) + skel(4) : `${B[S.tab]()}${howTo(esc(A('h_side')), S.tab === 'vendors' ? esc(A('h_list')) : '')}${askBtn('vendor')}`) + '</main>';
    setTitle('Vendor App', P ? `${P.me.name} - ${S.ptab}` : S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); }; });
    on('#vnh', () => { if (feed) feed.stop(); goHome(); });
    on('[data-slmore]', () => { S.more = !S.more; draw(); });
    on('[data-tab]', (b) => { S.more = false; if (S.prev) S.ptab = b.dataset.tab; else S.tab = b.dataset.tab; draw(); window.scrollTo(0, 0);
      if (!S.prev && S.tab === 'samples' && sa()) loadArc();
      if (!S.prev && S.tab === 'checks') rpc('ruh_vendor_health').then((h) => { S.health = h; if (S.tab === 'checks' && !S.prev && !busy()) draw(); }).catch(() => {}); });
    on('[data-back]', () => { S.prev = null; if (S.lang0 && lang() !== S.lang0) setLang(S.lang0); S.lang0 = null; draw(); });
    // the vendor's screens also in Gujarati (vendors' 4th language); staff screens go back to the staff language on Back
    on('[data-vlang]', (b) => { if (!S.lang0) S.lang0 = lang(); setLang(b.dataset.vlang); draw(); });
    on('[data-bell]', (b) => { S.tab = b.dataset.bell; draw(); });
    on('[data-pv]', (b) => openPreview(b.dataset.pv));
    on('[data-set]', (b) => setSheet(b.dataset.set));
    on('[data-lgn]', (b) => loginSheet(b.dataset.lgn));
    on('[data-chk]', (b) => staff({ do: 'check', id: b.dataset.chk }, b));
    on('[data-file]', (b) => openFile(b.dataset.file));
    on('[data-dec]', (b) => staff({ do: 'decide', id: b.dataset.dec, yes: b.dataset.yes === '1' }, b));
    on('[data-ans]', (b) => { const s = sheet(A('answer'), '<textarea data-t></textarea>', A('save'));
      s.querySelector('[data-ok]').onclick = async (e) => { if (await staff({ do: 'answer', id: b.dataset.ans, answer: s.querySelector('[data-t]').value }, e.currentTarget)) s.remove(); }; });
    on('[data-sam]', (b) => sampleSheet(b.dataset.sam));
    // archive / restore one TEST sample (Super Admin): the row is kept, only hidden; nothing is deleted
    on('[data-arc]', (b) => staffDo('ruh_vendor_archive', { tab: 'sample', id: b.dataset.arc }, b, A('archived')));
    on('[data-unarc]', (b) => staffDo('ruh_vendor_archive', { tab: 'sample', id: b.dataset.unarc, undo: true }, b, '✓'));
    on('[data-ntc]', (b) => noticeSheet(b.dataset.ntc));
    const q = root.querySelector('[data-q]');
    if (q) q.oninput = () => { S.q = q.value; softly('[data-q]', draw); const n = root.querySelector('[data-q]'); if (n === q) return; n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    if (P) wireVendor(root, PV, {
      act: (p, btn) => save('ruh_vendor_act', { p: { ...p, key: P.me.key } }, btn).then((r) => { const ok = answer(r, L('saved')); if (ok) reload(); return ok; }).catch(() => { toast('?', true); return false; }),
      note: (entry) => { const s = sheet(A('note'), '<textarea data-t></textarea>', A('save'));
        s.querySelector('[data-ok]').onclick = async (e) => { if (await staff({ do: 'note', key: P.me.key, entry, note: s.querySelector('[data-t]').value }, e.currentTarget)) s.remove(); }; },
      say: (m) => toast(m, true),
    }, draw);
  }
  const loadArc = () => rpc('ruh_vendor_archived').then((a) => { S.arc = a; if (S.tab === 'samples' && !S.prev && !busy()) draw(); }).catch(() => {});
  const staffDo = (fn, p, btn, msg) => save(fn, { p }, btn).then((r) => { if (answer(r, msg)) { loadArc(); reload(); } }).catch(() => toast('?', true));
  async function openFile(id) {
    try { const f = await rpc('ruh_vendor_file', { p_id: id }); if (!f || !f.data) return toast(A('none'), true);
      const a = document.createElement('a'); a.href = f.data; a.download = f.name || 'file'; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); } catch { toast('?', true); }
  }
  // vendor logins (Super Admin): mobile + 6-digit PIN made here and shown ONCE to hand over in person; nothing is sent to anyone
  const loadLogins = () => (sa() ? rpc('ruh_vendor_logins').then((r) => { S.lgOn = !!r.on; S.lg = {}; (r.list || []).forEach((x) => { S.lg[x.k] = x; }); if (!busy() && !S.prev) draw(); }).catch(() => {}) : null);
  function loginSheet(k) {
    const v = S.d.vendors.find((x) => x.k === k), l = (S.lg || {})[k]; if (!v) return;
    const s = sheet(fmtName(v.n), `<div>${statusChip(S.lgOn ? A('sOn') : A('sOff'), S.lgOn ? 'green' : 'amber')}${l ? ' ' + statusChip(l.active ? A('lOn') : A('lOff'), l.active ? 'green' : '') : ''}</div>
      ${l ? `<div class="lc-2">${esc(dots(`${A('mobile')} ${l.m}`, l.test ? 'TEST' : '', l.last ? `${A('last')} ${fmtDate(l.last)}` : ''))}</div>` : ''}
      <input data-m data-nocalc inputmode="numeric" maxlength="13" placeholder="${esc(A('mobile'))}"><label class="lc-1"><input type="checkbox" data-t${!l || l.test ? ' checked' : ''}> ${esc(A('test'))}</label>
      ${l ? `<button data-onoff="${l.active ? 'off' : 'on'}">${esc(l.active ? A('lOff') : A('lOn'))}</button>` : ''}`, l ? A('newPin') : A('makePin'));
    let going = false;
    s.querySelector('[data-ok]').onclick = async (e) => {
      if (going) return; going = true; e.currentTarget.disabled = true;   // one PIN per tap: the PIN is never kept in the save log
      let r; try { r = await rpc('ruh_vendor_login', { p: { key: k, mobile: s.querySelector('[data-m]').value, test: s.querySelector('[data-t]').checked } }); } catch { r = null; }
      going = false; if (!r || !r.ok) { e.currentTarget.disabled = false; return answer(r); }
      s.remove(); loadLogins();
      const z = sheet(fmtName(v.n), `<div class="lc-2">${esc(A('mobile'))} ${esc(r.mobile)}</div><div style="font-size:40px;text-align:center;font-variant-numeric:tabular-nums"><b>${esc(r.pin)}</b></div>
        <div class="muted">${esc(A('pinOnce'))}</div>`, '✓');
      z.querySelector('[data-ok]').onclick = () => z.remove();
    };
    const oo = s.querySelector('[data-onoff]');
    if (oo) oo.onclick = async () => { oo.disabled = true; let r; try { r = await rpc('ruh_vendor_login', { p: { key: k, do: oo.dataset.onoff } }); } catch { r = null; }
      if (answer(r)) { s.remove(); loadLogins(); } else oo.disabled = false; };
  }
  function setSheet(k) {
    const v = S.d.vendors.find((x) => x.k === k); if (!v) return;
    const s = sheet(fmtName(v.n), `<label class="label">${esc(A('ledger'))}</label><input data-l value="${esc(v.ledger || '')}">
      <label class="label">${esc(A('credit'))}</label><input data-c inputmode="numeric" value="${esc(v.credit ?? 30)}">
      <label class="lc-1"><input type="checkbox" data-t${v.test ? ' checked' : ''}> ${esc(A('test'))}</label>`, A('save'));
    s.querySelector('[data-ok]').onclick = async (e) => { if (await staff({ do: 'vset', key: k, ledger: s.querySelector('[data-l]').value, credit: s.querySelector('[data-c]').value,
      test: s.querySelector('[data-t]').checked }, e.currentTarget)) s.remove(); };
  }
  function sampleSheet(id) {
    const x = (id && S.d.samples.find((s) => s.id === id)) || {};
    const s = sheet(A('samples'), `<select data-v>${S.d.vendors.map((v) => `<option value="${esc(v.k)}"${x.k === v.k ? ' selected' : ''}>${esc(fmtName(v.n))}</option>`).join('')}</select>
      <input data-d value="${esc(x.d || '')}" placeholder="${esc(L('design'))}"><input data-w value="${esc(x.what || '')}" placeholder="${esc(A('what'))}">
      <div class="row2"><label class="label">${esc(A('sent'))}<input type="date" data-s value="${esc(x.sent || '')}"></label><label class="label">${esc(A('recd'))}<input type="date" data-r value="${esc(x.recd || '')}"></label></div>
      <select data-st>${['Sent', 'Received', 'Approved', 'Rejected'].map((o) => `<option value="${o}"${x.status === o ? ' selected' : ''}>${esc(L(o.toLowerCase()))}</option>`).join('')}</select>
      <input data-k value="${esc(x.docket || '')}" placeholder="${esc(A('docket'))}"><textarea data-n placeholder="${esc(A('note'))}">${esc(x.note || '')}</textarea>`, A('save'));
    const sd = s.querySelector('[data-s]'), rd = s.querySelector('[data-r]');   // received never before sent (server checks too)
    sd.onchange = () => { rd.min = sd.value; }; rd.min = sd.value;
    s.querySelector('[data-ok]').onclick = async (e) => { const g = (a) => s.querySelector(`[data-${a}]`).value;
      if (await staff({ do: 'sample', id: id || '', key: g('v'), d: g('d'), what: g('w'), sent: g('s'), recd: g('r'), status: g('st'), docket: g('k'), note: g('n') }, e.currentTarget)) s.remove(); };
  }
  function noticeSheet(id) {
    const n = (id && S.d.notices.find((x) => x.id === id)) || { active: true, for: 'All' };
    const s = sheet(A('notices'), `<input data-t value="${esc(n.title || '')}" placeholder="${esc(A('title'))}"><textarea data-x placeholder="English">${esc(n.text || '')}</textarea>
      <textarea data-hi placeholder="हिंदी">${esc(n.hi || '')}</textarea><textarea data-bn placeholder="বাংলা">${esc(n.bn || '')}</textarea><textarea data-gu placeholder="ગુજરાતી">${esc(n.gu || '')}</textarea>
      <input data-f value="${esc(n.for || 'All')}" placeholder="${esc(A('forw'))}">
      <div class="row2"><input type="date" data-a value="${esc(n.from || '')}"><input type="date" data-b value="${esc(n.to || '')}"></div>
      <label class="lc-1"><input type="checkbox" data-on${n.active ? ' checked' : ''}> ${esc(A('active'))}</label>`, A('save'));
    s.querySelector('[data-ok]').onclick = async (e) => { const g = (a) => s.querySelector(`[data-${a}]`).value;
      // "For": vendor names are turned into their keys here (same rule as the server: letters and digits only)
      const forw = /^\s*all\s*$/i.test(g('f')) || !g('f').trim() ? 'All' : g('f').split(',').map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean).join(',');
      if (await staff({ do: 'notice', id: id || '', title: g('t'), text: g('x'), hi: g('hi'), bn: g('bn'), gu: g('gu'), for: forw, from: g('a'), to: g('b'), active: s.querySelector('[data-on]').checked }, e.currentTarget)) s.remove(); };
  }
  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): one vendor opened by staff = /vendor/<his tab>/v/<vendor>; the plain address closes it (Back)
  const onRoute = (e) => { const q = e.detail || {}, it = q.item || []; if (q.app !== 'vendor' || !root.isConnected || busy()) return;
    if (it[0] === 'v' && it[1]) { const want = /^[a-z]{2,12}$/.test(q.tab || '') ? q.tab : 'pend';
      if (S.prev && S.prev.me && S.prev.me.key === it[1]) { if (S.ptab !== want && vTabs().some((x) => x.key === want)) { S.ptab = want; draw(); } return; }
      return void openPreview(it[1], true).then(() => { if (S.prev) { S.ptab = vTabs().some((x) => x.key === want) ? want : 'pend'; draw(); } }); }
    if (S.prev) { S.prev = null; if (S.lang0 && lang() !== S.lang0) setLang(S.lang0); S.lang0 = null; draw(); } };
  try { if (window.__ruhVnRoute) removeEventListener('ruh:route', window.__ruhVnRoute); window.__ruhVnRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  draw();
  // saved copy first, then only what changed (every 20 s; never while a form is open)
  feed = liveData({ key: 'ruh.vendor.home', load: () => rpc('ruh_vendor_home'), version: () => rpc('ruh_vendor_ver'), verOf: (d) => d && d.ver, busy,
    onData: (d) => { S.d = d; if (!S.lg) loadLogins(); if (!busy()) draw(); }, onLive: (ok) => { S.live = ok; } });
}

/** The vendor's own app (vendor sign-in — built, OFF until Ankit switches it on). Same screens as "Preview as vendor"; the
 *  server takes the vendor from the sign-in (vendor.my_key), never from this page, and every save is still TEST. */
export function openVendorSelf(root, onOut) {
  const V = { d: null, tab: 'pend', live: true, more: false }; useLook();
  const load = () => rpc('ruh_vendor_me').then((d) => { V.d = d; V.live = true; draw(); }).catch(() => { V.live = false; draw(); });
  function draw() {
    root.innerHTML = topBar({ title: L('app'), me: V.d ? V.d.me.name : '', homeId: 'vout', live: V.live }) + navHtml(vTabs(), V.tab, L('moreT'), V.more)
      + `<main class="rh-enter sl">${V.d ? vendorBody(V.d, V.tab, true, false) : skel(3)}</main>`;
    setTitle('Vendor App', V.tab); wireMenus(root, draw);
    root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { V.tab = b.dataset.tab; V.more = false; draw(); window.scrollTo(0, 0); }; });
    const mo = root.querySelector('[data-slmore]'); if (mo) mo.onclick = () => { V.more = !V.more; draw(); };
    const out = root.querySelector('#vout'); if (out) out.onclick = () => onOut && onOut();
    if (V.d) wireVendor(root, V.d, { act: (p, btn) => save('ruh_vendor_act', { p }, btn).then((r) => { const ok = answer(r, L('saved')); if (ok) load(); return ok; }).catch(() => { toast('?', true); return false; }),
      note: () => {}, say: (m) => toast(m, true) }, draw);
  }
  draw(); load();
  const t = setInterval(() => { if (!root.isConnected) return clearInterval(t); if (!document.hidden && !document.querySelector('.rh-sheet') && !document.body.dataset.saving) load(); }, 30000);
}
