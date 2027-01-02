// Accounts › Bills and GST › Return — the month's GST working (2 Jan 2027).
// From the GST registers already uploaded (sales, sales returns, purchases, debit notes) and the month's 2B if it is loaded.
// The server adds the registers up (ruh_gst_month); this file only does the last small sum — tax on sales less input credit,
// head by head — and draws it. It is a working for the accounts person, not the filed return.
// Pure: no server call, no DOM. The Bills and GST screen mounts what this returns.
const WORDS = {
  en: { ret: 'Return', none: 'No GST register is uploaded yet.', running: 'This month is not over yet.', short: 'Check the upload for this month',
    kSales: 'Sales', kRet: 'Sales returns', kPur: 'Purchases', kDn: 'Debit notes', bills: 'bills', base: 'Before GST',
    b2b: 'Buyers with GST number', b2c: 'Buyers without GST number', rate: 'Rate', total: 'Total', credit: 'Input credit',
    books: 'As per our registers', portal: 'As per 2B', no2b: '2B of this month is not loaded.', gap: 'Ours more than 2B', gapLess: '2B more than ours', same: 'Same as 2B',
    noItc: 'Purchases with no credit', noItc2b: 'In 2B with no credit', cn2b: 'Credit notes in 2B', ourDn: 'our debit notes', pay: 'Tax to pay', onSales: 'On sales, less returns', lessCredit: 'Less input credit', toPay: 'To pay', left: 'Credit left',
    note: 'A working from the Expand GST registers. Not the filed return.', note2: 'Credit between heads, old credit, reverse charge and interest are not applied.',
    title: 'GST month working', cPart: 'Part', cLine: 'Line', cBills: 'Bills', cIgst: 'Integrated GST', cCgst: 'Central GST', cSgst: 'State GST', cTax: 'GST total' },
  hi: { ret: 'रिटर्न', none: 'अभी कोई GST रजिस्टर अपलोड नहीं हुआ।', running: 'यह महीना अभी पूरा नहीं हुआ।', short: 'इस महीने का अपलोड जाँचें',
    kSales: 'बिक्री', kRet: 'बिक्री वापसी', kPur: 'खरीद', kDn: 'डेबिट नोट', bills: 'बिल', base: 'GST से पहले',
    b2b: 'GST नंबर वाले ग्राहक', b2c: 'बिना GST नंबर के ग्राहक', rate: 'दर', total: 'कुल', credit: 'इनपुट क्रेडिट',
    books: 'हमारे रजिस्टर के अनुसार', portal: '2B के अनुसार', no2b: 'इस महीने का 2B लोड नहीं है।', gap: 'हमारा 2B से ज़्यादा', gapLess: '2B हमारे से ज़्यादा', same: '2B के बराबर',
    noItc: 'बिना क्रेडिट की खरीद', noItc2b: '2B में बिना क्रेडिट', cn2b: '2B के क्रेडिट नोट', ourDn: 'हमारे डेबिट नोट', pay: 'देय टैक्स', onSales: 'बिक्री पर, वापसी घटाकर', lessCredit: 'इनपुट क्रेडिट घटाकर', toPay: 'देना है', left: 'क्रेडिट बचा',
    note: 'Expand के GST रजिस्टर से बना हिसाब। यह भरा हुआ रिटर्न नहीं है।', note2: 'हेड के बीच क्रेडिट, पिछला क्रेडिट, रिवर्स चार्ज और ब्याज इसमें नहीं हैं।',
    title: 'GST महीने का हिसाब', cPart: 'भाग', cLine: 'पंक्ति', cBills: 'बिल', cIgst: 'इंटीग्रेटेड GST', cCgst: 'सेंट्रल GST', cSgst: 'स्टेट GST', cTax: 'कुल GST' },
  bn: { ret: 'রিটার্ন', none: 'এখনও কোনো GST রেজিস্টার আপলোড হয়নি।', running: 'এই মাস এখনও শেষ হয়নি।', short: 'এই মাসের আপলোড দেখে নিন',
    kSales: 'বিক্রি', kRet: 'বিক্রি ফেরত', kPur: 'কেনা', kDn: 'ডেবিট নোট', bills: 'বিল', base: 'GST-র আগে',
    b2b: 'GST নম্বর আছে এমন ক্রেতা', b2c: 'GST নম্বর ছাড়া ক্রেতা', rate: 'হার', total: 'মোট', credit: 'ইনপুট ক্রেডিট',
    books: 'আমাদের রেজিস্টার অনুযায়ী', portal: '2B অনুযায়ী', no2b: 'এই মাসের 2B লোড করা নেই।', gap: 'আমাদের 2B-র চেয়ে বেশি', gapLess: '2B আমাদের চেয়ে বেশি', same: '2B-র সমান',
    noItc: 'ক্রেডিট ছাড়া কেনা', noItc2b: '2B-তে ক্রেডিট ছাড়া', cn2b: '2B-র ক্রেডিট নোট', ourDn: 'আমাদের ডেবিট নোট', pay: 'দেয় কর', onSales: 'বিক্রিতে, ফেরত বাদে', lessCredit: 'ইনপুট ক্রেডিট বাদে', toPay: 'দিতে হবে', left: 'ক্রেডিট বাকি',
    note: 'Expand-এর GST রেজিস্টার থেকে তৈরি হিসাব। এটি জমা দেওয়া রিটার্ন নয়।', note2: 'হেডের মধ্যে ক্রেডিট, আগের ক্রেডিট, রিভার্স চার্জ ও সুদ এতে নেই।',
    title: 'GST মাসের হিসাব', cPart: 'অংশ', cLine: 'লাইন', cBills: 'বিল', cIgst: 'ইন্টিগ্রেটেড GST', cCgst: 'সেন্ট্রাল GST', cSgst: 'স্টেট GST', cTax: 'মোট GST' },
};
export const gmWord = (lg, k) => (WORDS[lg] || WORDS.en)[k] ?? WORDS.en[k] ?? k;
const HEADS = ['igst', 'cgst', 'sgst'];
const r2 = (x) => Math.round((+x || 0) * 100) / 100;
const num = (b, k) => +((b || {})[k]) || 0;
const taxOf = (b) => r2(HEADS.reduce((a, h) => a + num(b, h), 0));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** The last small sum. out = tax on sales less returns; itc = credit on purchases less debit notes and less purchases with no credit;
 *  pay = out − itc, head by head (a minus figure is credit left in that head). itc2b = the credit the 2B shows, when loaded. */
export function gstMonthCalc(d) {
  const o = { out: {}, itc: {}, pay: {}, b2: null };
  for (const h of HEADS) { o.out[h] = r2(num(d.sales, h) - num(d.ret, h)); o.itc[h] = r2(num(d.pur, h) - num(d.dn, h) - num(d.no_itc, h)); o.pay[h] = r2(o.out[h] - o.itc[h]); }
  for (const k of ['out', 'itc', 'pay']) o[k].total = r2(HEADS.reduce((a, h) => a + o[k][h], 0));
  o.purTax = r2(taxOf(d.pur) - taxOf(d.no_itc));   // what the 2B is compared with: credit on purchases, before debit notes
  if (d.b2) { o.b2 = { tax: taxOf(d.b2), bills: num(d.b2, 'bills'), noCredit: num(d.b2, 'no_credit') }; o.b2.gap = r2(o.purTax - o.b2.tax); }
  if (d.b2_notes) o.b2.notes = { n: num(d.b2_notes, 'n'), credit: num(d.b2_notes, 'credit'), debit: num(d.b2_notes, 'debit'), ours: taxOf(d.dn) };   // suppliers' credit notes, beside our own debit notes
  return o;
}

/** Registers to check for this month: no file that reaches into the month was uploaded after the month ended (the server says which). */
export function gstMonthShort(d) {
  if (!d || !d.period) return [];
  const up = d.upto || {}, full = d.full || {};
  return [['sales', 'kSales'], ['return', 'kRet'], ['purchase', 'kPur'], ['debit', 'kDn']].filter(([k]) => full[k] !== true).map(([k, w]) => ({ k, w, upto: up[k] || '' }));
}

/** The whole tab as HTML. f = { lang, money(v), date(iso), month('YYYY-MM'), numFmt(n), dl: html of the download buttons, howTo(text) }. */
export function gstMonthHtml(d, f) {
  const L = (k) => gmWord(f.lang, k);
  if (!d || !d.period) return `<div class="bg-card bg-mut" data-gm-none>${esc(L('none'))}</div>`;
  const c = gstMonthCalc(d), M = f.money, short = gstMonthShort(d);
  const line = (label, right, sub, cls) => `<div class="bg-line"><span>${esc(label)}${sub ? `<br><small class="bg-mut">${esc(sub)}</small>` : ''}</span><b class="${cls || ''}">${esc(right)}</b></div>`;
  const blk = (b) => `${f.numFmt(num(b, 'docs'))} ${L('bills')} · ${L('base')} ${M(num(b, 'taxable'))}`;
  const chips = `<div class="bg-chips">${(d.months || []).slice(0, 8).map((p) => `<button type="button" class="bg-chip ${d.period === p ? 'on' : ''}" data-gm-per="${esc(p)}">${esc(f.month(p))}</button>`).join('')}</div>`;
  const warn = (d.running ? `<div class="bg-bad" data-gm-running>${esc(L('running'))}</div>` : '')
    + (short.length && !d.running ? `<div class="bg-bad" data-gm-short>${esc(L('short'))}: ${short.map((s) => esc(L(s.w)) + (s.upto ? ' ' + esc(f.date(s.upto)) : '')).join(' · ')}</div>` : '');
  const sales = `<div class="bg-card" data-gm="sales"><div class="bg-top"><b>${esc(L('kSales'))}</b><b>${esc(M(taxOf(d.sales)))}</b></div><div class="bg-mut">${esc(blk(d.sales))}</div>
      ${line(L('b2b'), M(taxOf(d.b2b)), blk(d.b2b))}${line(L('b2c'), M(taxOf(d.b2c)), blk(d.b2c))}
      ${(d.rates || []).map((r) => line(`${L('rate')} ${r.rate}%`, M(r.tax), `${L('base')} ${M(r.taxable)}`)).join('')}</div>`;
  const ret = `<div class="bg-card" data-gm="ret"><div class="bg-top"><b>${esc(L('kRet'))}</b><b>${esc(M(taxOf(d.ret)))}</b></div><div class="bg-mut">${esc(blk(d.ret))}</div></div>`;
  const b2 = c.b2 ? line(L('portal'), M(c.b2.tax), `${f.numFmt(c.b2.bills)} ${L('bills')}`) + line(L(Math.abs(c.b2.gap) < 1 ? 'same' : c.b2.gap > 0 ? 'gap' : 'gapLess'), Math.abs(c.b2.gap) < 1 ? '' : M(Math.abs(c.b2.gap)), '', Math.abs(c.b2.gap) < 1 ? '' : 'bg-bad')
      + (c.b2.noCredit ? line(L('noItc2b'), M(c.b2.noCredit)) : '')
      + (c.b2.notes && c.b2.notes.credit ? line(L('cn2b'), '− ' + M(c.b2.notes.credit), `${L('ourDn')} ${M(c.b2.notes.ours)}`) : '') : `<div class="bg-line bg-mut" data-gm-no2b>${esc(L('no2b'))}</div>`;
  const pur = `<div class="bg-card" data-gm="pur"><div class="bg-top"><b>${esc(L('credit'))}</b><b>${esc(M(c.itc.total))}</b></div>
      ${line(L('kPur'), M(taxOf(d.pur)), blk(d.pur))}${num(d.no_itc, 'docs') ? line(L('noItc'), '− ' + M(taxOf(d.no_itc)), blk(d.no_itc)) : ''}${line(L('kDn'), '− ' + M(taxOf(d.dn)), blk(d.dn))}
      ${line(L('books'), M(c.purTax))}${b2}</div>`;
  const head = (h, name) => line(name, (c.pay[h] < 0 ? L('left') + ' ' : L('toPay') + ' ') + M(Math.abs(c.pay[h])), `${L('onSales')} ${M(c.out[h])} · ${L('lessCredit')} ${M(c.itc[h])}`, c.pay[h] < 0 ? 'bg-good' : '');
  const pay = `<div class="bg-card" data-gm="pay"><div class="bg-top"><b>${esc(L('pay'))}</b><b data-gm-total>${esc((c.pay.total < 0 ? L('left') + ' ' : '') + M(Math.abs(c.pay.total)))}</b></div>
      ${head('igst', L('cIgst'))}${head('cgst', L('cCgst'))}${head('sgst', L('cSgst'))}</div>`;
  return chips + warn + pay + sales + ret + pur + `<div class="bg-btns" data-gm-dl>${f.dl || ''}</div>` + f.howTo(L('note') + ' ' + L('note2'));
}

/** One sheet (Excel) or one paper (PDF): every figure of the tab, head by head. */
export function gstMonthExport(d, lang) {
  const L = (k) => gmWord(lang, k);
  if (!d || !d.period) return { rows: [] };
  const c = gstMonthCalc(d), row = (part, label, b) => [part, label, num(b, 'docs') || '', num(b, 'taxable') || (b ? 0 : ''), num(b, 'igst'), num(b, 'cgst'), num(b, 'sgst'), taxOf(b)];
  const calc = (label, o) => [L('pay'), label, '', '', o.igst, o.cgst, o.sgst, o.total];
  const rows = [row(L('kSales'), L('total'), d.sales), row(L('kSales'), L('b2b'), d.b2b), row(L('kSales'), L('b2c'), d.b2c),
    ...(d.rates || []).map((r) => [L('kSales'), `${L('rate')} ${r.rate}%`, '', r.taxable, '', '', '', r.tax]),
    row(L('kRet'), L('total'), d.ret), row(L('kPur'), L('total'), d.pur), ...(num(d.no_itc, 'docs') ? [row(L('kPur'), L('noItc'), d.no_itc)] : []), row(L('kDn'), L('total'), d.dn),
    ...(d.b2 ? [[L('credit'), L('portal'), num(d.b2, 'bills'), num(d.b2, 'taxable'), num(d.b2, 'igst'), num(d.b2, 'cgst'), num(d.b2, 'sgst'), taxOf(d.b2)]] : []),
    ...(d.b2 && d.b2_notes && num(d.b2_notes, 'credit') ? [[L('credit'), L('cn2b'), num(d.b2_notes, 'n'), '', '', '', '', -num(d.b2_notes, 'credit')]] : []),
    calc(L('onSales'), c.out), calc(L('lessCredit'), c.itc), calc(L('toPay'), c.pay)];
  return { title: `${L('title')} ${d.period}`, head: [L('cPart'), L('cLine'), L('cBills'), L('base'), L('cIgst'), L('cCgst'), L('cSgst'), L('cTax')], rows, note: L('note') + ' ' + L('note2') };
}
