// Ruh — ONE shared Statement builder (Ankit 16:01 / 16:04). Used by Customer, Collections, Vendor, Agent, Accounts.
//   openStatement({ side: 'customer' | 'vendor', name, load })   load(from, to) → the server's statement (the app's own door, e.g. ruh_cust_statement)
// Three choices: Full statement / Only ledger / Only outstanding. Each: see on screen · PDF · Image · Share (phone share sheet; nothing is sent by itself).
// FAIL CLOSED: if the server gives an error or nothing, only a plain message shows — never any other data.
import { pick } from './words.js';
import { esc } from './core.js';
import { fmtMoney, fmtDate, fmtName, fmtNum } from './format.js';
import { makeFile, saveBlob, shareFile } from './share.js';

const W = {
  en: { title: 'Statement of Account', full: 'Full statement', led: 'Only ledger', out: 'Only outstanding', pdf: 'PDF', image: 'Image', share: 'Share', close: 'Close',
    toPay: 'Amount to pay', weOwe: 'Amount we owe', asOn: 'As on', bills: 'Open bills', oldest: 'Oldest bill', days: 'days', over60: 'Over 60 days', how: 'How old',
    date: 'Date', no: 'Bill no.', amount: 'Amount', age: 'Age', type: 'Type', dr: 'Debit', cr: 'Credit', bal: 'Balance', opening: 'Opening balance', total: 'Total', closing: 'Closing balance',
    Bill: 'Bill', Payment: 'Payment', Return: 'Goods return', Credit: 'Credit note', TDS: 'TDS', unused: 'Unused credit', none: 'Nothing to show.', err: 'Could not open the statement. Please try again.',
    note: 'Debit = bills. Credit = payments, returns and credit notes.', wait: 'Making the file…', fail: 'Could not make the file. Please try again.', period: 'Period', loading: 'Loading…' },
  hi: { title: 'खाते का स्टेटमेंट', full: 'पूरा स्टेटमेंट', led: 'सिर्फ़ लेजर', out: 'सिर्फ़ बकाया', pdf: 'PDF', image: 'फ़ोटो', share: 'भेजें', close: 'बंद करें',
    toPay: 'देने की रकम', weOwe: 'हमें देनी रकम', asOn: 'तारीख तक', bills: 'खुले बिल', oldest: 'सबसे पुराना बिल', days: 'दिन', over60: '60 दिन से ज़्यादा', how: 'कितना पुराना',
    date: 'तारीख', no: 'बिल नं.', amount: 'रकम', age: 'उम्र', type: 'टाइप', dr: 'डेबिट', cr: 'क्रेडिट', bal: 'बैलेंस', opening: 'शुरू का बैलेंस', total: 'कुल', closing: 'आख़िरी बैलेंस',
    Bill: 'बिल', Payment: 'भुगतान', Return: 'माल वापसी', Credit: 'क्रेडिट नोट', TDS: 'TDS', unused: 'बचा क्रेडिट', none: 'दिखाने को कुछ नहीं।', err: 'स्टेटमेंट नहीं खुला। फिर कोशिश करें।',
    note: 'डेबिट = बिल। क्रेडिट = भुगतान, वापसी और क्रेडिट नोट।', wait: 'फ़ाइल बन रही है…', fail: 'फ़ाइल नहीं बनी। फिर कोशिश करें।', period: 'समय', loading: 'खुल रहा है…' },
  bn: { title: 'হিসাবের স্টেটমেন্ট', full: 'পুরো স্টেটমেন্ট', led: 'শুধু লেজার', out: 'শুধু বকেয়া', pdf: 'PDF', image: 'ছবি', share: 'পাঠান', close: 'বন্ধ করুন',
    toPay: 'দেওয়ার টাকা', weOwe: 'আমাদের দেনা', asOn: 'তারিখ পর্যন্ত', bills: 'খোলা বিল', oldest: 'সবচেয়ে পুরনো বিল', days: 'দিন', over60: '৬০ দিনের বেশি', how: 'কত পুরনো',
    date: 'তারিখ', no: 'বিল নং', amount: 'টাকা', age: 'বয়স', type: 'ধরন', dr: 'ডেবিট', cr: 'ক্রেডিট', bal: 'ব্যালেন্স', opening: 'শুরুর ব্যালেন্স', total: 'মোট', closing: 'শেষ ব্যালেন্স',
    Bill: 'বিল', Payment: 'পেমেন্ট', Return: 'মাল ফেরত', Credit: 'ক্রেডিট নোট', TDS: 'TDS', unused: 'বাকি ক্রেডিট', none: 'দেখানোর কিছু নেই।', err: 'স্টেটমেন্ট খোলা গেল না। আবার চেষ্টা করুন।',
    note: 'ডেবিট = বিল। ক্রেডিট = পেমেন্ট, ফেরত ও ক্রেডিট নোট।', wait: 'ফাইল তৈরি হচ্ছে…', fail: 'ফাইল তৈরি হল না। আবার চেষ্টা করুন।', period: 'সময়', loading: 'খুলছে…' } };
const L = pick(W);
const M = (v) => fmtMoney(v);
const CSS = `.st-wrap{position:fixed;inset:0;z-index:60;background:#f6f1ea;overflow:auto;padding:12px}.st-bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 auto 10px;max-width:760px}
.st-bar button{min-height:44px;flex:1}.st-paper{background:#fff;max-width:760px;margin:0 auto;padding:18px;border-radius:12px;color:#2B2421;font-variant-numeric:tabular-nums}
.st-head{display:flex;gap:12px;align-items:center;border-bottom:2px solid #6b1d2f;padding-bottom:10px}.st-head img{height:44px}.st-head b{font-size:16px}
.st-t{color:#6b1d2f;font-size:24px;margin:12px 0 2px}.st-p{font-size:20px;margin:0}
.st-hero{display:flex;gap:12px;flex-wrap:wrap;background:#6b1d2f;color:#fff;border-radius:12px;padding:14px;margin:12px 0}.st-hero>div{flex:1;min-width:130px}.st-hero big{display:block;font-size:28px;font-weight:700}
.st-hero small{opacity:.85}.st-b4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}.st-b4>div{border:1px solid #e7ddd0;border-radius:10px;padding:8px;text-align:center}
.st-b4 small{display:block;color:#8c837b}.st-age{display:flex;height:10px;border-radius:6px;overflow:hidden;background:#eee}.st-age i{display:block}
.st-paper table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}.st-paper th,.st-paper td{padding:6px 4px;border-bottom:1px solid #eee4d8;text-align:left}
.st-paper .r{text-align:right}.st-paper .g{color:#1f7a4d}.st-mon td{background:#f6f1ea;font-weight:600}.st-pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;color:#fff;background:#6b1d2f}
.st-pill.Payment,.st-pill.TDS{background:#1f7a4d}.st-pill.Return{background:#b7791f}.st-pill.Credit{background:#6d4aa8}.st-note{color:#8c837b;font-size:12px;margin-top:10px}
@media(max-width:480px){.st-b4{grid-template-columns:repeat(2,1fr)}.st-paper{padding:12px}}`;

/** the paper for one choice: 'full' | 'led' | 'out' (also used by tests) */
export function statementHtml(s, mode = 'full', name = '') {
  const vend = s.side === 'vendor', b = s.buckets || {}, ob = s.open_bills || [], tot = ob.reduce((a, x) => a + Number(x.amount || 0), 0) || 1;
  const old = ob.reduce((a, x) => Math.max(a, Number(x.days || 0)), 0), o60 = Number(b.d61_90 || 0) + Number(b.d90 || 0);
  const head = `<div class="st-head"><img src="./ruh-logo.png" alt="Ruh"><div><b>Shree Balaji · Ruh</b></div></div>
    <h2 class="st-t">${esc(L('title'))}</h2><p class="st-p">${esc(fmtName(s.party || name || ''))}</p>
    <small>${esc(L('asOn'))} ${esc(fmtDate(s.as_on))}${mode !== 'out' ? ` · ${esc(L('period'))} ${esc(fmtDate(s.from))} – ${esc(fmtDate(s.to))}` : ''}</small>`;
  const seg = [['d0_30', '0–30', '#1f7a4d'], ['d31_60', '31–60', '#b7791f'], ['d61_90', '61–90', '#c2410c'], ['d90', '90+', '#6b1d2f']];
  const out = `<div class="st-hero"><div><small>${esc(L(vend ? 'weOwe' : 'toPay'))}</small><big>${M(s.closing || 0)}</big></div>
      <div><small>${esc(L('bills'))}</small><b> ${fmtNum(ob.length)}</b><br><small>${esc(L('oldest'))}</small><b> ${fmtNum(old)} ${esc(L('days'))}</b><br><small>${esc(L('over60'))}</small><b> ${M(o60)}</b></div></div>
    <b>${esc(L('how'))}</b><div class="st-age">${seg.map(([k, , c]) => `<i style="width:${(100 * Number(b[k] || 0) / tot).toFixed(1)}%;background:${c}"></i>`).join('')}</div>
    <div class="st-b4">${seg.map(([k, n]) => `<div><small>${n} ${esc(L('days'))}</small><b>${M(b[k] || 0)}</b></div>`).join('')}</div>
    ${Number(s.unused_credits) ? `<p>${esc(L('unused'))}: <b class="g">${M(s.unused_credits)}</b></p>` : ''}
    ${ob.length ? `<table><thead><tr><th>${esc(L('date'))}</th><th>${esc(L('no'))}</th><th class="r">${esc(L('age'))}</th><th class="r">${esc(L('amount'))}</th></tr></thead><tbody>${
      ob.map((x) => `<tr><td>${esc(fmtDate(x.date))}</td><td>${esc(x.no || '')}</td><td class="r">${fmtNum(x.days)}</td><td class="r">${M(x.amount)}</td></tr>`).join('')}</tbody></table>` : `<p>${esc(L('none'))}</p>`}`;
  let bal = Number(s.opening || 0), mon = ''; const sign = vend ? -1 : 1;
  const rows = (s.ledger || []).map((e) => { const m = String(e.date || '').slice(0, 7); bal += sign * (Number(e.dr || 0) - Number(e.cr || 0));
    const band = m !== mon ? `<tr class="st-mon"><td colspan="6">${esc(fmtDate(m + '-01').replace(/^\d+\s/, ''))}</td></tr>` : ''; mon = m;
    return `${band}<tr><td>${esc(fmtDate(e.date))}</td><td><span class="st-pill ${esc(e.type)}">${esc(L(e.type) || e.type)}</span></td><td>${esc(e.no || '')}</td>
      <td class="r">${Number(e.dr) ? M(e.dr) : ''}</td><td class="r g">${Number(e.cr) ? M(e.cr) : ''}</td><td class="r">${M(bal)}</td></tr>`; }).join('');
  const led = `<table><thead><tr><th>${esc(L('date'))}</th><th>${esc(L('type'))}</th><th>${esc(L('no'))}</th><th class="r">${esc(L('dr'))}</th><th class="r">${esc(L('cr'))}</th><th class="r">${esc(L('bal'))}</th></tr></thead>
    <tbody><tr><td colspan="5"><b>${esc(L('opening'))}</b></td><td class="r"><b>${M(s.opening || 0)}</b></td></tr>${rows}
    <tr><td colspan="3"><b>${esc(L('total'))}</b></td><td class="r"><b>${M(s.dr || 0)}</b></td><td class="r g"><b>${M(s.cr || 0)}</b></td><td class="r"><b>${M(s.closing || 0)}</b></td></tr></tbody></table>
    <p class="st-note">${esc(L('note'))}</p>`;
  return head + (mode !== 'led' ? out : '') + (mode !== 'out' ? led : '');
}

/** the statement's styles on the page (once) — for a screen that shows the paper inline */
export function statementLook() { if (!document.getElementById('st-css')) { const st = document.createElement('style'); st.id = 'st-css'; st.textContent = CSS; document.head.appendChild(st); } }
export async function openStatement({ side = 'customer', name = '', load }) {
  statementLook();
  const el = document.createElement('div'); el.className = 'st-wrap'; let mode = 'full', s = null;
  const draw = (msg) => { el.innerHTML = `<div class="st-bar noprint"><button data-st-close>← ${esc(L('close'))}</button></div>${s ? `<div class="st-bar noprint">${[['full', L('full')], ['led', L('led')], ['out', L('out')]].map(([k, n]) =>
      `<button class="chip${mode === k ? ' on' : ''}" data-st-mode="${k}">${esc(n)}</button>`).join('')}</div>
    <div class="st-bar noprint"><button class="btn-main" data-st-file="pdf">${esc(L('pdf'))}</button><button data-st-file="image">${esc(L('image'))}</button><button data-st-share="pdf">${esc(L('share'))} · ${esc(L('pdf'))}</button><button data-st-share="image">${esc(L('share'))} · ${esc(L('image'))}</button></div>
    <p class="st-bar muted" data-st-msg></p><div class="st-paper" data-st-paper>${statementHtml(s, mode, name)}</div>` : `<div class="st-paper"><p>${esc(msg || L('loading'))}</p></div>`}`; };
  el.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-st-close')) return el.remove();
    if (b.dataset.stMode) { mode = b.dataset.stMode; return draw(); }
    const kind = b.dataset.stFile || b.dataset.stShare; if (!kind) return;
    const msg = el.querySelector('[data-st-msg]'); msg.textContent = L('wait');
    try { const f = await makeFile(el.querySelector('[data-st-paper]'), kind, `Ruh statement ${fmtName(s.party || name)} ${s.as_on || ''}`);
      if (b.dataset.stShare) await shareFile(f, L('title'), L('title')); else saveBlob(f.blob, f.name);
      msg.textContent = ''; } catch (_) { msg.textContent = L('fail'); } };
  draw(); document.body.appendChild(el);
  try { const r = await load(null, null); if (r && r.party_key && (r.side || 'customer') === side) { s = r; draw(); } else draw(L('none')); }
  catch (_) { s = null; draw(L('err')); }   // fail closed
  return el;
}
