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
    pend: 'Bills still to pay', pendV: 'Bills we still have to pay', pendT: 'Total still to pay', ledT: 'Full account: every bill, payment and return', daysOld: 'days old',
    date: 'Date', no: 'Bill no.', amount: 'Amount', age: 'Age', type: 'Type', dr: 'Debit', cr: 'Credit', bal: 'Balance', opening: 'Opening balance', total: 'Total', closing: 'Closing balance',
    Bill: 'Bill', Payment: 'Payment', Return: 'Goods return', Credit: 'Credit note', TDS: 'TDS', unused: 'Unused credit', none: 'Nothing to show.', err: 'Could not open the statement. Please try again.',
    note: 'Debit = bills. Credit = payments, returns and credit notes.', wait: 'Making the file…', fail: 'Could not make the file. Please try again.', period: 'Period', loading: 'Loading…' },
  hi: { title: 'खाते का स्टेटमेंट', full: 'पूरा स्टेटमेंट', led: 'सिर्फ़ लेजर', out: 'सिर्फ़ बकाया', pdf: 'PDF', image: 'फ़ोटो', share: 'भेजें', close: 'बंद करें',
    toPay: 'देने की रकम', weOwe: 'हमें देनी रकम', asOn: 'तारीख तक', bills: 'खुले बिल', oldest: 'सबसे पुराना बिल', days: 'दिन', over60: '60 दिन से ज़्यादा', how: 'कितना पुराना',
    pend: 'बिल जिनका पैसा बाकी है', pendV: 'बिल जिनका पैसा हमें देना है', pendT: 'कुल बाकी', ledT: 'पूरा खाता: हर बिल, पेमेंट और वापसी', daysOld: 'दिन पुराना',
    date: 'तारीख', no: 'बिल नं.', amount: 'रकम', age: 'उम्र', type: 'टाइप', dr: 'डेबिट', cr: 'क्रेडिट', bal: 'बैलेंस', opening: 'शुरू का बैलेंस', total: 'कुल', closing: 'आख़िरी बैलेंस',
    Bill: 'बिल', Payment: 'भुगतान', Return: 'माल वापसी', Credit: 'क्रेडिट नोट', TDS: 'TDS', unused: 'बचा क्रेडिट', none: 'दिखाने को कुछ नहीं।', err: 'स्टेटमेंट नहीं खुला। फिर कोशिश करें।',
    note: 'डेबिट = बिल। क्रेडिट = भुगतान, वापसी और क्रेडिट नोट।', wait: 'फ़ाइल बन रही है…', fail: 'फ़ाइल नहीं बनी। फिर कोशिश करें।', period: 'समय', loading: 'खुल रहा है…' },
  bn: { title: 'হিসাবের স্টেটমেন্ট', full: 'পুরো স্টেটমেন্ট', led: 'শুধু লেজার', out: 'শুধু বকেয়া', pdf: 'PDF', image: 'ছবি', share: 'পাঠান', close: 'বন্ধ করুন',
    toPay: 'দেওয়ার টাকা', weOwe: 'আমাদের দেনা', asOn: 'তারিখ পর্যন্ত', bills: 'খোলা বিল', oldest: 'সবচেয়ে পুরনো বিল', days: 'দিন', over60: '৬০ দিনের বেশি', how: 'কত পুরনো',
    pend: 'যে বিলের টাকা বাকি', pendV: 'যে বিলের টাকা আমাদের দিতে হবে', pendT: 'মোট বাকি', ledT: 'পুরো খাতা: প্রতিটি বিল, পেমেন্ট ও ফেরত', daysOld: 'দিন পুরনো',
    date: 'তারিখ', no: 'বিল নং', amount: 'টাকা', age: 'বয়স', type: 'ধরন', dr: 'ডেবিট', cr: 'ক্রেডিট', bal: 'ব্যালেন্স', opening: 'শুরুর ব্যালেন্স', total: 'মোট', closing: 'শেষ ব্যালেন্স',
    Bill: 'বিল', Payment: 'পেমেন্ট', Return: 'মাল ফেরত', Credit: 'ক্রেডিট নোট', TDS: 'TDS', unused: 'বাকি ক্রেডিট', none: 'দেখানোর কিছু নেই।', err: 'স্টেটমেন্ট খোলা গেল না। আবার চেষ্টা করুন।',
    note: 'ডেবিট = বিল। ক্রেডিট = পেমেন্ট, ফেরত ও ক্রেডিট নোট।', wait: 'ফাইল তৈরি হচ্ছে…', fail: 'ফাইল তৈরি হল না। আবার চেষ্টা করুন।', period: 'সময়', loading: 'খুলছে…' } };
const L = pick(W);
const M = (v) => fmtMoney(v);
const CSS = `.st-wrap{position:fixed;inset:0;z-index:60;background:var(--ivory,#F6F2E8);overflow-y:auto;overflow-x:hidden;padding:12px}.st-paper,.st-bar{box-sizing:border-box;min-width:0}.st-bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 auto 10px;max-width:760px}
.st-bar button{min-height:44px;flex:1}.st-paper{background:#fff;max-width:760px;margin:0 auto;padding:18px;border-radius:12px;color:var(--ink,#14211E);font-variant-numeric:tabular-nums}
.st-head{display:flex;gap:12px;align-items:center;border-bottom:2px solid var(--maroon,#0F3B33);padding-bottom:10px}.st-head img{height:44px}.st-head b{font-size:16px}
.st-t{color:var(--maroon,#0F3B33);font-size:24px;margin:12px 0 2px}.st-p{font-size:20px;margin:0}
.st-hero{display:flex;gap:12px;flex-wrap:wrap;background:var(--maroon,#0F3B33);color:#fff;border-radius:12px;padding:14px;margin:12px 0}.st-hero>div{flex:1;min-width:0}.st-hero big{display:block;font-size:26px;font-weight:700;white-space:nowrap}.st-hero .st-f{display:flex;gap:10px;flex-wrap:wrap;font-size:12px}.st-hero .st-f span{white-space:nowrap}
.st-hero small{opacity:.85}.st-b4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}.st-b4>div{border:1px solid var(--edge,#DCD9CA);border-radius:10px;padding:8px;text-align:center}
.st-b4 small{display:block;color:var(--mute,#56645F)}.st-sec{margin:18px 0 6px;padding:7px 10px;background:var(--ivory,#F6F2E8);border-left:4px solid var(--maroon,#0F3B33);border-radius:6px;color:var(--maroon,#0F3B33);font-size:14px}.st-tot{background:var(--ivory,#F6F2E8);border-top:2px solid var(--maroon,#0F3B33)}.st-age{display:flex;height:10px;border-radius:6px;overflow:hidden;background:var(--tint,#F1EDE2)}.st-age i{display:block}
.st-paper table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}.st-paper th,.st-paper td{padding:6px 4px;border-bottom:1px solid var(--tint,#F1EDE2);text-align:left}
.st-paper .r{text-align:right}.st-paper .g{color:var(--green,#1B6E45)}.st-mon td{background:var(--ivory,#F6F2E8);font-weight:600}.st-pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;color:#fff;background:var(--maroon,#0F3B33)}
.st-pill.Payment,.st-pill.TDS{background:var(--green,#1B6E45)}.st-pill.Return{background:var(--amber,#9A4D08)}.st-pill.Credit{background:var(--violet,#5A3D91)}.st-note{color:var(--mute,#56645F);font-size:12px;margin-top:10px}
@media(max-width:480px){.st-b4{grid-template-columns:repeat(2,1fr)}.st-paper{padding:12px}.st-hero{display:grid;gap:8px;padding:12px}.st-wrap{padding:8px}.st-bar button{padding-left:8px;padding-right:8px}}`;

/** the paper for one choice: 'full' | 'led' | 'out' (also used by tests) */
export function statementHtml(s, mode = 'full', name = '') {
  const vend = s.side === 'vendor', b = s.buckets || {}, ob = s.open_bills || [], tot = Math.max(1, ob.reduce((a, x) => a + Math.max(0, Number(x.amount || 0)), 0));   // BUG-08: positive-only denominator so credit adjustments can't make bar widths negative
  const old = ob.reduce((a, x) => Math.max(a, Number(x.days || 0)), 0), o60 = Number(b.d61_90 || 0) + Number(b.d90 || 0);
  const head = `<div class="st-head"><img src="./ruh-logo.png" alt="Ruh"><div><b>Shree Balaji · Ruh</b><br><small>12, Sir Hariram Goenka Street, 3rd Floor, Kolkata - 700 007 · GSTIN 19AFWPA1706Q1ZW</small></div></div>
    <h2 class="st-t">${esc(L('title'))}</h2><p class="st-p">${esc(fmtName(s.party || name || ''))}</p>
    <small>${esc(L('asOn'))} ${esc(fmtDate(s.as_on))}${mode !== 'out' ? ` · ${esc(L('period'))} ${esc(fmtDate(s.from))} – ${esc(fmtDate(s.to))}` : ''}</small>`;
  const seg = [['d0_30', '0–30', '#1B6E45'], ['d31_60', '31–60', '#9A4D08'], ['d61_90', '61–90', '#A8322A'], ['d90', '90+', '#0F3B33']];
  const out = `<div class="st-hero"><div><small>${esc(L(vend ? 'weOwe' : 'toPay'))}</small><big>${M(s.closing || 0)}</big></div>
      <div class="st-f"><span>${esc(L('bills'))} <b>${fmtNum(ob.length)}</b></span><span>${esc(L('oldest'))} <b>${fmtNum(old)} ${esc(L('days'))}</b></span><span>${esc(L('over60'))} <b>${M(o60)}</b></span></div></div>
    <b>${esc(L('how'))}</b><div class="st-age">${seg.map(([k, , c]) => `<i style="width:${Math.max(0, Math.min(100, 100 * Number(b[k] || 0) / tot)).toFixed(1)}%;background:${c}"></i>`).join('')}</div>
    <div class="st-b4">${seg.map(([k, n]) => `<div><small>${n} ${esc(L('days'))}</small><b>${M(b[k] || 0)}</b></div>`).join('')}</div>
    ${Number(s.unused_credits) ? `<p>${esc(L('unused'))}: <b class="g">${M(s.unused_credits)}</b></p>` : ''}
    ${ob.length ? `<h3 class="st-sec">${esc(L(vend ? 'pendV' : 'pend'))} · ${fmtNum(ob.length)}</h3><div class="cr cr-h"><span>${esc(L('date'))}</span><span>${esc(L('no'))}</span><span class="cr-a">${esc(L('amount'))}</span></div>${
      ob.map((x) => `<div class="cr"><span class="cr-d">${esc(fmtDate(x.date))}</span><span class="cr-m">${esc(x.no || '')}</span><span class="cr-a${Number(x.days) > 90 ? ' old' : ''}">${M(x.amount)}<small>${fmtNum(x.days)} ${esc(L('daysOld'))}</small></span></div>`).join('')}<div class="cr st-tot"><span></span><span class="cr-m"><b>${esc(L('pendT'))}</b></span><span class="cr-a"><b>${M(ob.reduce((t, x) => t + Number(x.amount || 0), 0))}</b></span></div>` : `<p>${esc(L('none'))}</p>`}`;
  let bal = Number(s.opening || 0), mon = ''; const sign = vend ? -1 : 1;
  const rows = (s.ledger || []).map((e) => { const m = String(e.date || '').slice(0, 7); bal += sign * (Number(e.dr || 0) - Number(e.cr || 0));
    const band = m !== mon ? `<div class="cr-mon">${esc(fmtDate(m + '-01').replace(/^\d+\s/, ''))}</div>` : ''; mon = m;
    // FIN-01 (10 Dec 2026): the green "−" is the row that REDUCES the balance — a customer's payment is a credit, a vendor's payment is a debit.
    const red = (vend ? Number(e.dr) : Number(e.cr)) > 0, amt = Number(e.dr) || Number(e.cr) || 0;
    return `${band}<div class="cr"><span class="cr-d">${esc(fmtDate(e.date))}</span><span class="cr-m"><span class="cr-t ${esc(e.type)}">${esc(L(e.type) || e.type)}</span>${esc(e.no || '')}</span>
      <span class="cr-a${red ? ' g' : ''}">${red ? '− ' + M(amt) : M(amt)}<small>${esc(L('bal'))} ${M(bal)}</small></span></div>`; }).join('');
  const led = `<h3 class="st-sec">${esc(L('ledT'))}</h3><div class="cr cr-h"><span>${esc(L('date'))}</span><span>${esc(L('type'))} · ${esc(L('no'))}</span><span class="cr-a">${esc(L('amount'))}</span></div>
    <div class="cr"><span></span><span class="cr-m"><b>${esc(L('opening'))}</b></span><span class="cr-a">${M(s.opening || 0)}</span></div>${rows}
    <div class="cr cr-tot"><span></span><span class="cr-m">${esc(L('dr'))}</span><span class="cr-a">${M(s.dr || 0)}</span></div>
    <div class="cr"><span></span><span class="cr-m">${esc(L('cr'))}</span><span class="cr-a g">− ${M(s.cr || 0)}</span></div>
    <div class="cr cr-tot" data-st-closing><span></span><span class="cr-m">${esc(L('closing'))}</span><span class="cr-a">${M(s.closing || 0)}</span></div>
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
    try { const f = await makeFile(el.querySelector('[data-st-paper]'), kind, `Ruh statement ${fmtName(s.party || name)} ${s.as_on || ''}`, 'auto');   // B4: only the rules the statement uses
      if (b.dataset.stShare) await shareFile(f, L('title'), L('title')); else saveBlob(f.blob, f.name);
      msg.textContent = ''; } catch (_) { msg.textContent = L('fail'); } };
  draw(); document.body.appendChild(el);
  try { const r = await load(null, null); if (r && r.party_key && (r.side || 'customer') === side) { s = r; draw(); } else draw(L('none')); }
  catch (_) { s = null; draw(L('err')); }   // fail closed
  return el;
}
