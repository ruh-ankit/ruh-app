// Accounts › Bills and GST (Ankit 1 Jan 2027, decisions 17, 18 and 27). Three small jobs, one at a time:
//   Bank  — each payment line of the uploaded bank statement with the bills the app suggests; the accounts person confirms.
//   Bills — every supplier bill with its payments (cash, staff, bank) and what is still owed; one total per expense head.
//   GST   — the month's GSTR-2B against our bills: matched, in 2B only, in our bills only, amounts differ.
// Nothing is worked out here that matters: the server checks and adds everything up again. Mounts inside the element given.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { viewReal } from '../../shared/config.js';
import { pick, lang } from '../../shared/words.js';
import { stats, statusChip, howTo } from '../../shared/clean.js';
import { fmtMoney, fmtDate, fmtNum, fmtMonth } from '../../shared/format.js';
import { toast, sure } from '../../shared/ui.js';
import { readAny } from '../../shared/smart_read.js';
import { parse2b } from './gst_2b.js';

const W = {
  en: { bank: 'Bank', bills: 'Bills', gst: 'GST', wait: 'Opening…', fail: 'Could not open. Try again.', noBank: 'No bank statement is in the app yet.', bankDone: 'Every bank payment is matched.',
    paidTo: 'Paid to', pickSup: 'Pick the supplier', noSup: 'Supplier not found', left: 'not matched yet', why_same: 'Same amount as this bill', why_all: 'Adds up to all his bills', why_old: 'Oldest bills first',
    confirm: 'Confirm', notBill: 'Not a supplier bill', owed: 'Owed', noOwed: 'Nothing is owed to this supplier.', set: 'Set against bills', more: 'More than this payment.', saved: 'Saved', many: 'More than one supplier fits. Check.',
    weOwe: 'We owe', paid: 'Paid', waiting: 'Waiting for approval', noBills: 'No supplier bill is entered yet.', cash: 'Cash', staff: 'Staff', bankV: 'Bank', undo: 'Undo', undoSure: 'Undo this bank match? The bill will be owed again.',
    cancelled: 'Cancelled', heads: 'Spent, head by head', hCash: 'Cash', hBill: 'Billed', total: 'Total', all: 'All', owing: 'Owed', cleared: 'Cleared',
    month: 'Month', up2b: 'Upload the 2B file', src_bills: 'App bills', src_expand: 'Expand register', in2b: 'GST in 2B', matched: 'Matched', only2b: 'In 2B only', onlyOurs: 'In our bills only', differs: 'Amount differs',
    no2b: 'No 2B file is loaded yet.', noItc: 'No credit', ours: 'Ours', theirs: '2B', read: 'Read', bills2: 'bills', loadQ: 'Load this file for', notSaved: 'Practice: the file was read, nothing was saved.', not2b: 'This is not a GSTR-2B file.',
    pickMonth: 'Pick the month of this file', load: 'Load', none: 'Nothing here.', beforeGst: 'before GST', tax: 'GST',
    howBank: 'The app only suggests. A bill is cleared when you press Confirm.', how2b: 'Download GSTR-2B as Excel from gst.gov.in and upload it here.' },
  hi: { bank: 'बैंक', bills: 'बिल', gst: 'GST', wait: 'खुल रहा है…', fail: 'नहीं खुला। फिर कोशिश करें।', noBank: 'ऐप में अभी कोई बैंक स्टेटमेंट नहीं है।', bankDone: 'हर बैंक भुगतान मिल गया है।',
    paidTo: 'किसे दिया', pickSup: 'सप्लायर चुनें', noSup: 'सप्लायर नहीं मिला', left: 'अभी नहीं मिला', why_same: 'इस बिल जितनी ही रकम', why_all: 'उसके सब बिलों का जोड़', why_old: 'सबसे पुराने बिल पहले',
    confirm: 'पक्का करें', notBill: 'सप्लायर बिल नहीं', owed: 'बाकी', noOwed: 'इस सप्लायर का कुछ बाकी नहीं।', set: 'बिलों में लगाया', more: 'इस भुगतान से ज़्यादा है।', saved: 'सेव हुआ', many: 'एक से ज़्यादा सप्लायर मिलते हैं। जाँचें।',
    weOwe: 'देना है', paid: 'दिया', waiting: 'मंज़ूरी बाकी', noBills: 'अभी कोई सप्लायर बिल दर्ज नहीं है।', cash: 'कैश', staff: 'स्टाफ़', bankV: 'बैंक', undo: 'वापस लें', undoSure: 'यह बैंक मिलान वापस लें? बिल फिर बाकी हो जाएगा।',
    cancelled: 'रद्द', heads: 'खर्च, मद के हिसाब से', hCash: 'कैश', hBill: 'बिल से', total: 'कुल', all: 'सब', owing: 'बाकी', cleared: 'चुकता',
    month: 'महीना', up2b: '2B फ़ाइल अपलोड करें', src_bills: 'ऐप के बिल', src_expand: 'Expand रजिस्टर', in2b: '2B में GST', matched: 'मिल गए', only2b: 'सिर्फ़ 2B में', onlyOurs: 'सिर्फ़ हमारे बिलों में', differs: 'रकम अलग',
    no2b: 'अभी कोई 2B फ़ाइल लोड नहीं है।', noItc: 'क्रेडिट नहीं', ours: 'हमारा', theirs: '2B', read: 'पढ़े', bills2: 'बिल', loadQ: 'यह फ़ाइल लोड करें, महीना', notSaved: 'अभ्यास: फ़ाइल पढ़ी गई, कुछ सेव नहीं हुआ।', not2b: 'यह GSTR-2B फ़ाइल नहीं है।',
    pickMonth: 'इस फ़ाइल का महीना चुनें', load: 'लोड करें', none: 'यहाँ कुछ नहीं।', beforeGst: 'GST से पहले', tax: 'GST',
    howBank: 'ऐप सिर्फ़ सुझाव देता है। पक्का करें दबाने पर ही बिल चुकता है।', how2b: 'gst.gov.in से GSTR-2B Excel में डाउनलोड करें और यहाँ अपलोड करें।' },
  bn: { bank: 'ব্যাংক', bills: 'বিল', gst: 'GST', wait: 'খুলছে…', fail: 'খোলা গেল না। আবার চেষ্টা করুন।', noBank: 'অ্যাপে এখনও কোনো ব্যাংক স্টেটমেন্ট নেই।', bankDone: 'সব ব্যাংক পেমেন্ট মিলে গেছে।',
    paidTo: 'কাকে দেওয়া', pickSup: 'সাপ্লায়ার বাছুন', noSup: 'সাপ্লায়ার পাওয়া যায়নি', left: 'এখনও মেলেনি', why_same: 'এই বিলের সমান টাকা', why_all: 'তার সব বিলের যোগফল', why_old: 'সবচেয়ে পুরনো বিল আগে',
    confirm: 'নিশ্চিত করুন', notBill: 'সাপ্লায়ার বিল নয়', owed: 'বাকি', noOwed: 'এই সাপ্লায়ারের কিছু বাকি নেই।', set: 'বিলে বসানো', more: 'এই পেমেন্টের চেয়ে বেশি।', saved: 'সেভ হয়েছে', many: 'একাধিক সাপ্লায়ার মিলছে। দেখে নিন।',
    weOwe: 'দিতে হবে', paid: 'দেওয়া', waiting: 'অনুমোদন বাকি', noBills: 'এখনও কোনো সাপ্লায়ার বিল তোলা হয়নি।', cash: 'ক্যাশ', staff: 'স্টাফ', bankV: 'ব্যাংক', undo: 'ফিরিয়ে নিন', undoSure: 'এই ব্যাংক মিল ফিরিয়ে নেবেন? বিল আবার বাকি হবে।',
    cancelled: 'বাতিল', heads: 'খরচ, খাত ধরে', hCash: 'ক্যাশ', hBill: 'বিলে', total: 'মোট', all: 'সব', owing: 'বাকি', cleared: 'মিটে গেছে',
    month: 'মাস', up2b: '2B ফাইল আপলোড করুন', src_bills: 'অ্যাপের বিল', src_expand: 'Expand রেজিস্টার', in2b: '2B-তে GST', matched: 'মিলেছে', only2b: 'শুধু 2B-তে', onlyOurs: 'শুধু আমাদের বিলে', differs: 'টাকা আলাদা',
    no2b: 'এখনও কোনো 2B ফাইল লোড হয়নি।', noItc: 'ক্রেডিট নেই', ours: 'আমাদের', theirs: '2B', read: 'পড়া হল', bills2: 'বিল', loadQ: 'এই ফাইল লোড করুন, মাস', notSaved: 'অনুশীলন: ফাইল পড়া হল, কিছু সেভ হয়নি।', not2b: 'এটা GSTR-2B ফাইল নয়।',
    pickMonth: 'এই ফাইলের মাস বাছুন', load: 'লোড করুন', none: 'এখানে কিছু নেই।', beforeGst: 'GST-র আগে', tax: 'GST',
    howBank: 'অ্যাপ শুধু প্রস্তাব দেয়। নিশ্চিত করুন চাপলে তবেই বিল মেটে।', how2b: 'gst.gov.in থেকে GSTR-2B Excel-এ নামিয়ে এখানে আপলোড করুন।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const M = (v) => fmtMoney(v, { short: false });
const r2 = (x) => Math.round((+x || 0) * 100) / 100;
const cleanAmt = (v) => { const t = String(v || '').replace(/[^0-9.]/g, ''); const i = t.indexOf('.'); return i < 0 ? t : t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, '').slice(0, 2); };
const msgOf = (r) => (r && (r['msg_' + lang()] || r.msg)) || L('fail');
const monthName = (p) => { try { return fmtMonth(p + '-01'); } catch { return p; } };

const CSS = `<style>
  .bg-tabs{display:flex;gap:8px;margin:10px 0}
  .bg-tab{flex:1;min-height:46px;border-radius:12px;border:1px solid var(--edge);background:var(--card);font-size:15px;font-weight:600;color:var(--ink)}
  .bg-tab.on{background:var(--maroon);color:var(--on-brand);border-color:var(--maroon)}
  .bg-card{background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:12px;margin:10px 0}
  .bg-top{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
  .bg-top b{font-size:17px}
  .bg-mut{color:var(--mute);font-size:13px}
  .bg-row{display:grid;grid-template-columns:40px 1fr 110px;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--edge)}
  .bg-tick{width:34px;height:34px;border-radius:10px;border:2px solid var(--edge);background:var(--card);font-size:18px;line-height:1;color:var(--on-brand)}
  .bg-tick.on{background:var(--maroon);border-color:var(--maroon)}
  .bg-in{width:100%;min-height:44px;border:1px solid var(--edge);border-radius:12px;padding:6px 10px;font-size:16px;background:var(--card);color:var(--ink);box-sizing:border-box}
  .bg-amt{text-align:right;font-weight:600}
  .bg-btns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
  .bg-btn{flex:1;min-height:46px;border-radius:12px;border:1px solid var(--edge);background:var(--card);font-size:15px;font-weight:600;color:var(--ink);padding:0 12px}
  .bg-btn.main{background:var(--maroon);color:var(--on-brand);border-color:var(--maroon)}
  .bg-btn:disabled{opacity:.5}
  .bg-chip{min-height:38px;padding:4px 12px;border-radius:999px;border:1px solid var(--edge);background:var(--card);font-size:14px;color:var(--ink)}
  .bg-chip.on{background:var(--maroon);color:var(--on-brand);border-color:var(--maroon)}
  .bg-chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
  .bg-line{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--edge)}
  .bg-line:first-child{border-top:0}
  .bg-line > span{min-width:0}
  .bg-line b{white-space:nowrap}
  .bg-bad{color:var(--red);font-weight:600}
  .bg-pay{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:var(--mute);padding:4px 0}
  .bg-link{border:0;background:none;color:var(--info);text-decoration:underline;font-size:13px;padding:4px}
</style>`;

export function mountBillsGst(el, { superAdmin = false } = {}) {
  const test = !viewReal();
  const S = { tab: 'bank', bank: null, led: null, gst: null, err: '', pays: {}, sup: {}, open: '', bf: 'owing', per: '', src: 'bills', glist: 'only2b', up: null, msg: '' };

  // ---------- Bank ----------
  const billsOf = (l) => { const v = String(S.sup[l.id] ?? l.v ?? '').toUpperCase().trim(); return v ? ((S.bank && S.bank.open) || []).filter((b) => String(b.v).toUpperCase().trim() === v) : []; };
  const paysOf = (l) => { if (!S.pays[l.id]) { const p = {}; if ((S.sup[l.id] ?? l.v) === l.v) (l.bills || []).forEach((b) => { if (b.set > 0) p[b.id] = String(b.set); }); S.pays[l.id] = p; } return S.pays[l.id]; };
  const sumOf = (l) => r2(Object.values(paysOf(l)).reduce((a, v) => a + (+v || 0), 0));
  const bankHtml = () => { const d = S.bank; if (!d) return `<p class="bg-mut">${esc(L(S.err ? 'fail' : 'wait'))}</p>`;
    if (!d.rows) return `<div class="bg-card bg-mut" data-bg-nobank>${esc(L('noBank'))}</div>`;
    if (!d.lines.length) return `<div class="bg-card bg-mut">${esc(L('bankDone'))}</div>`;
    return howTo(L('howBank')) + d.lines.map((l) => { const v = S.sup[l.id] ?? l.v ?? '', bs = billsOf(l), p = paysOf(l), tot = sumOf(l), over = tot > l.left;
      return `<div class="bg-card" data-bg-line="${esc(l.id)}">
        <div class="bg-top"><span>${esc(fmtDate(l.date))}</span><b>${M(l.left)}</b></div>
        <div class="bg-mut">${esc(l.text || '')}${l.left < l.amount ? ` · ${M(l.amount)}, ${M(l.left)} ${esc(L('left'))}` : ''}</div>
        <label class="bg-mut" style="display:block;margin-top:8px">${esc(L('paidTo'))}
          <select class="bg-in" data-bg-sup="${esc(l.id)}"><option value="">${esc(L(l.v ? 'pickSup' : 'noSup'))}</option>${d.suppliers.map((s) => `<option value="${esc(s.v)}" ${s.v === v ? 'selected' : ''}>${esc(s.v)} · ${M(s.owed)}</option>`).join('')}</select></label>
        ${l.many ? `<div class="bg-mut bg-bad">${esc(L('many'))}</div>` : ''}
        ${v && (S.sup[l.id] ?? l.v) === l.v && l.why ? `<div class="bg-mut" style="margin-top:6px">${esc(L({ 'same amount': 'why_same', 'all bills': 'why_all', 'oldest first': 'why_old' }[l.why] || 'why_old'))}</div>` : ''}
        ${v ? (bs.length ? bs.map((b) => { const on = b.id in p; return `<div class="bg-row">
            <button type="button" class="bg-tick ${on ? 'on' : ''}" data-bg-tick="${esc(l.id)}|${esc(b.id)}" aria-pressed="${on}" aria-label="${esc(b.no || b.id)}">${on ? '✓' : ''}</button>
            <span><b>${esc(b.no || b.id)}</b><br><small class="bg-mut">${esc(fmtDate(b.date))} · ${esc(L('owed'))} ${M(b.owed)}</small></span>
            ${on ? `<input class="bg-in bg-amt" inputmode="decimal" data-bg-amt="${esc(l.id)}|${esc(b.id)}" value="${esc(p[b.id])}" aria-label="${esc(L('set'))}">` : '<span></span>'}</div>`; }).join('')
          : `<div class="bg-mut" style="margin-top:8px">${esc(L('noOwed'))}</div>`) : ''}
        ${tot > 0 ? `<div class="bg-top" style="margin-top:8px"><span class="bg-mut">${esc(L('set'))}</span><b data-bg-sum>${M(tot)}</b></div>` : ''}
        ${over ? `<div class="bg-bad" data-bg-over>${esc(L('more'))}</div>` : ''}
        <div class="bg-btns"><button type="button" class="bg-btn" data-bg-not="${esc(l.id)}">${esc(L('notBill'))}</button>
          <button type="button" class="bg-btn main" data-bg-ok="${esc(l.id)}" ${tot > 0 && !over ? '' : 'disabled'}>${esc(L('confirm'))}</button></div>
      </div>`; }).join(''); };

  // ---------- Bills ----------
  const viaName = (v) => L({ cash: 'cash', staff: 'staff', bank: 'bankV' }[v] || 'bankV');
  const billsHtml = () => { const d = S.led; if (!d) return `<p class="bg-mut">${esc(L(S.err ? 'fail' : 'wait'))}</p>`;
    const all = d.bills || [], owing = all.filter((b) => b.owed > 0), list = S.bf === 'owing' ? owing : S.bf === 'cleared' ? all.filter((b) => !(b.owed > 0)) : all;
    const heads = d.heads || [];
    return stats([{ label: L('weOwe'), q: M(r2(owing.reduce((a, b) => a + b.owed, 0))) }, { label: L('waiting'), q: M(r2(all.reduce((a, b) => a + (b.waiting || 0), 0))), hideZero: true }])
      + `<div class="bg-chips">${['owing', 'cleared', 'all'].map((k) => `<button type="button" class="bg-chip ${S.bf === k ? 'on' : ''}" data-bg-bf="${k}">${esc(L(k))}</button>`).join('')}</div>`
      + (all.length ? '' : `<div class="bg-card bg-mut" data-bg-nobills>${esc(L('noBills'))}</div>`)
      + list.map((b) => `<div class="bg-card" data-bg-bill="${esc(b.id)}">
          <div class="bg-top"><b>${esc(b.v)}</b>${b.owed > 0 ? statusChip(`${L('owed')} ${M(b.owed)}`, b.paid > 0 ? 'amber' : 'red') : statusChip(L('cleared'), 'green')}</div>
          <div class="bg-mut">${esc(b.no || b.id)} · ${esc(fmtDate(b.date))} · ${M(b.amount)}${b.head ? ` · ${esc(b.head)}` : ''}${b.waiting > 0 ? ` · ${M(b.waiting)} ${esc(L('waiting'))}` : ''}</div>
          ${(b.pays || []).map((p) => `<div class="bg-pay"><span>${esc(fmtDate(p.on))} · ${esc(viaName(p.via))}${p.staff ? ` · ${esc(p.staff)}` : ''}${p.status === 'waiting' ? ` · ${esc(L('waiting'))}` : p.status === 'cancelled' ? ` · ${esc(L('cancelled'))}` : ''}</span>
            <span>${p.status === 'cancelled' ? `<s>${M(p.amount)}</s>` : M(p.amount)}${superAdmin && p.via === 'bank' && p.status === 'confirmed' ? ` <button type="button" class="bg-link" data-bg-undo="${esc(p.id)}">${esc(L('undo'))}</button>` : ''}</span></div>`).join('')}
        </div>`).join('')
      + (heads.length ? `<div class="bg-card" data-bg-heads><b>${esc(L('heads'))}</b><div class="bg-mut">${esc(fmtDate(d.from))} – ${esc(fmtDate(d.to))}</div>
          ${heads.map((h) => `<div class="bg-line"><span>${esc(h.head)}<br><small class="bg-mut">${esc(L('hCash'))} ${M(h.cash)} · ${esc(L('hBill'))} ${M(h.billed)}</small></span><b>${M(h.total)}</b></div>`).join('')}</div>` : ''); };

  // ---------- GST ----------
  const gRow = (x, kind) => `<div class="bg-line"><span><b>${esc(x.v || x.gstin)}</b><br><small class="bg-mut">${esc(x.no)} · ${esc(fmtDate(x.date))} · ${esc(x.gstin)}${x.noItc ? ` · <span class="bg-bad">${esc(L('noItc'))}</span>` : ''}</small>
      ${kind === 'differs' ? `<br><small class="bg-mut">${esc(L('ours'))}: ${M(x.ourTaxable)} + ${M(x.ourTax)} · ${esc(L('theirs'))}: ${M(x.taxable)} + ${M(x.tax)}</small>` : ''}</span>
      <b>${M(x.tax)}<br><small class="bg-mut">${M(x.taxable)} ${esc(L('beforeGst'))}</small></b></div>`;
  const gstHtml = () => { const d = S.gst; if (!d) return `<p class="bg-mut">${esc(L(S.err ? 'fail' : 'wait'))}</p>`;
    const f = d.fig || {}, lists = { only2b: d.only2b || [], onlyOurs: d.onlyOurs || [], differs: d.differs || [], matched: d.matched || [] };
    const upBox = S.up ? `<div class="bg-card" data-bg-up><b>${esc(S.up.name)}</b><div class="bg-mut">${esc(L('read'))}: ${fmtNum(S.up.g.rows.length)} ${esc(L('bills2'))}</div>
        <label class="bg-mut" style="display:block;margin-top:8px">${esc(L('pickMonth'))}<input class="bg-in" type="month" data-bg-upm value="${esc(S.up.period)}"></label>
        ${S.msg ? `<div class="bg-bad">${esc(S.msg)}</div>` : ''}
        <div class="bg-btns"><button type="button" class="bg-btn" data-bg-upx>✕</button><button type="button" class="bg-btn main" data-bg-upgo ${S.up.period ? '' : 'disabled'}>${esc(L('load'))}</button></div></div>` : '';
    return howTo(L('how2b')) + `<div class="bg-btns"><label class="bg-btn main" style="display:flex;align-items:center;justify-content:center;cursor:pointer">${esc(L('up2b'))}<input type="file" accept=".xlsx,.xls" data-bg-file hidden></label></div>`
      + (S.msg && !S.up ? `<div class="bg-bad" data-bg-msg>${esc(S.msg)}</div>` : '') + upBox
      + `<div class="bg-chips">${['bills', 'expand'].map((k) => `<button type="button" class="bg-chip ${S.src === k ? 'on' : ''}" data-bg-src="${k}">${esc(L('src_' + k))}</button>`).join('')}</div>`
      + (!(d.periods || []).length ? `<div class="bg-card bg-mut" data-bg-no2b>${esc(L('no2b'))}</div>`
        : `<div class="bg-chips">${d.periods.map((p) => `<button type="button" class="bg-chip ${d.period === p ? 'on' : ''}" data-bg-per="${esc(p)}">${esc(monthName(p))}</button>`).join('')}</div>`
          + stats([{ label: L('in2b'), q: M(f.their_tax) }, { label: L('matched'), q: M(f.matched_tax), tone: 'good' }, { label: L('only2b'), q: M(f.only_2b_tax), tone: f.only_2b_n ? 'bad' : '' }, { label: L('onlyOurs'), q: M(f.only_ours_tax), tone: f.only_ours_n ? 'bad' : '' }])
          + `<div class="bg-chips">${['only2b', 'onlyOurs', 'differs', 'matched'].map((k) => `<button type="button" class="bg-chip ${S.glist === k ? 'on' : ''}" data-bg-gl="${k}">${esc(L(k))} ${fmtNum(lists[k].length)}</button>`).join('')}</div>`
          + `<div class="bg-card" data-bg-glist="${S.glist}">${lists[S.glist].length ? lists[S.glist].map((x) => gRow(x, S.glist)).join('') : `<span class="bg-mut">${esc(L('none'))}</span>`}</div>`); };

  // ---------- draw + wire ----------
  const draw = () => {
    el.innerHTML = CSS + `<div data-bg="${S.tab}"><div class="bg-tabs">${['bank', 'bills', 'gst'].map((k) => `<button type="button" class="bg-tab ${S.tab === k ? 'on' : ''}" data-bg-tab="${k}">${esc(L(k))}</button>`).join('')}</div>
      ${S.tab === 'bank' ? bankHtml() : S.tab === 'bills' ? billsHtml() : gstHtml()}</div>`;
    const on = (sel, f) => el.querySelectorAll(sel).forEach((b) => b.onclick = (e) => f(e.currentTarget));
    const lineOf = (id) => S.bank.lines.find((l) => l.id === id);
    on('[data-bg-tab]', (b) => { S.tab = b.dataset.bgTab; S.msg = ''; draw(); load(); });
    el.querySelectorAll('[data-bg-sup]').forEach((s) => { s.onchange = () => { S.sup[s.dataset.bgSup] = s.value; delete S.pays[s.dataset.bgSup]; draw(); }; });
    on('[data-bg-tick]', (b) => { const [lid, bid] = b.dataset.bgTick.split('|'), l = lineOf(lid), p = paysOf(l), bill = billsOf(l).find((x) => x.id === bid);
      if (bid in p) delete p[bid]; else p[bid] = String(Math.max(Math.min(bill.owed, r2(l.left - sumOf(l))), 0) || bill.owed); draw(); });
    el.querySelectorAll('[data-bg-amt]').forEach((i) => { const [lid, bid] = i.dataset.bgAmt.split('|'); i.oninput = () => { i.value = cleanAmt(i.value); paysOf(lineOf(lid))[bid] = i.value; }; i.onchange = () => draw(); });
    on('[data-bg-ok]', async (b) => { const l = lineOf(b.dataset.bgOk), pays = Object.entries(paysOf(l)).filter(([, v]) => +v > 0).map(([bill, amount]) => ({ bill, amount: String(r2(amount)) }));
      const r = await save('ruh_billpay_bank_confirm', { p: { line: l.id, pays, test } }, b).catch(() => null);
      if (r && r.ok) { toast(L('saved')); delete S.pays[l.id]; delete S.sup[l.id]; S.led = null; await load(); } else toast(msgOf(r), true); });
    on('[data-bg-not]', async (b) => { const r = await save('ruh_billpay_bank_confirm', { p: { line: b.dataset.bgNot, not_a_bill: true, test } }, b).catch(() => null);
      if (r && r.ok) { toast(L('saved')); if (test) { S.bank.lines = S.bank.lines.filter((l) => l.id !== b.dataset.bgNot); draw(); } else await load(); } else toast(msgOf(r), true); });
    on('[data-bg-bf]', (b) => { S.bf = b.dataset.bgBf; draw(); });
    on('[data-bg-undo]', async (b) => { if (!(await sure(L('undoSure')))) return; const r = await save('ruh_billpay_undo', { p: { id: b.dataset.bgUndo } }, b).catch(() => null);
      if (r && r.ok) { toast(L('saved')); S.bank = null; await load(); } else toast(msgOf(r), true); });
    on('[data-bg-src]', (b) => { S.src = b.dataset.bgSrc; S.gst = null; S.msg = ''; draw(); load(); });
    on('[data-bg-per]', (b) => { S.per = b.dataset.bgPer; load(); });
    on('[data-bg-gl]', (b) => { S.glist = b.dataset.bgGl; draw(); });
    const file = el.querySelector('[data-bg-file]');
    if (file) file.onchange = async () => { const f = file.files && file.files[0]; if (!f) return; S.msg = ''; S.up = null;
      let g = null; try { const rd = await readAny(f); g = rd && rd.ok ? parse2b(rd.tables, f.name) : null; } catch { g = null; }
      if (!g || !g.rows.length) { S.msg = L('not2b'); return draw(); }
      S.up = { name: f.name, g, period: g.period }; draw(); };
    const upm = el.querySelector('[data-bg-upm]'); if (upm) upm.onchange = () => { S.up.period = /^20\d\d-(0[1-9]|1[0-2])$/.test(upm.value) ? upm.value : ''; draw(); };
    on('[data-bg-upx]', () => { S.up = null; S.msg = ''; draw(); });
    on('[data-bg-upgo]', async (b) => { const u = S.up; if (!u || !u.period) return;
      if (test) { S.up = null; S.msg = L('notSaved'); return draw(); }
      const id = 'G2B' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), n = Math.ceil(u.g.rows.length / 2000); let r = null;
      for (let c = 0; c < n; c++) { r = await save('ruh_gst2b_load', { p: { id, period: u.period, gstin: u.g.gstin, file: u.name, rows: u.g.rows.slice(c * 2000, c * 2000 + 2000), last: c === n - 1 } }, b).catch(() => null); if (!r || !r.ok) break; }
      if (r && r.ok) { toast(`${L('saved')} · ${fmtNum(r.rows)}`); S.up = null; S.msg = ''; S.per = u.period; S.gst = null; await load(); } else { S.msg = msgOf(r); draw(); } });
  };
  const load = async () => { S.err = '';
    try {
      if (S.tab === 'bank') { const d = await rpc('ruh_billpay_bank_data', { p_test: test }); if (d && d.ok) S.bank = d; else S.err = '1'; }
      else if (S.tab === 'bills') { const d = await rpc('ruh_billpay_ledger', { p: { test } }); if (d && d.ok) S.led = d; else S.err = '1'; }
      else { const d = await rpc('ruh_gst_match', { p: { test, src: S.src, period: S.per } }); if (d && d.ok) { S.gst = d; S.per = d.period || ''; } else S.err = '1'; }
    } catch { S.err = '1'; }
    draw(); };
  draw(); load();
  return { reload: load };
}
