// Accounts (rulebook "Rulebook – Accounts"; server build 30 Nov 2026 night, Ankit 21:07: read-only Expand views first, uploads next).
// Checklist (one upload box, one card per report with Where to find + Show me) · Expenses · Karigar pay · Ledgers (Expand, read-only).
// Parallel run = TEST: the upload box sorts each file (report + period) on the phone and records a TEST line; the real file still
// goes in through the Google Accounts app (the server cannot write into the Ruh Reports folder).
import { rpc } from '../../shared/auth.js';
import { viewReal } from '../../shared/config.js';
import { save } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, stats, menu } from '../../shared/clean.js';
import { navHtml, icon } from '../../shared/dash.js';
import { useLook, head, row, empty, skel } from '../../shared/list_look.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, fmtMonth } from '../../shared/format.js';
import { toast, printPaper, sure } from '../../shared/ui.js';
import { putFile, dataUrlBlob, signedUrl, safeName } from '../../shared/storage.js';
import { pickPhoto, cropPhoto, lightbox } from '../../shared/photo.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Accounts', check: 'Checklist', exp: 'Expenses', kar: 'Karigar pay', led: 'Ledgers', upAll: 'Upload all files', of: 'of', uploaded: 'Uploaded',
    done: 'Uploaded', late: 'Late', wait: 'Waiting', read: 'Read by Business Analysis', rows: 'rows', where: 'Where to find', show: 'Show me', which: 'Which report is this?',
    save: 'Save', saveAll: 'Save all', notSure: 'Not sure', date: 'Date', type: 'Type', amount: 'Amount ₹', paidBy: 'Paid by', paidTo: 'Paid to', bill: 'Bill no.',
    note: 'Note', add: 'Add expense', pcs: 'pcs', earned: 'Earned', paid: 'Paid', adv: 'Advance', old: 'Old due', bal: 'Balance', noRate: 'rate not set',
    pay: 'Payment', debtors: 'Customers', creditors: 'Vendors', due: 'Due', bills: 'Open bills', pays: 'Payments', back: 'Back', none: 'Nothing here', days: 'days',
    search: 'Search', test: 'TEST', dueBy: 'Due by', more: 'Rates & salary', rates: 'Rates', salary: 'Salary', stage: 'Stage', design: 'Design (blank = all)', rate: 'Rate ₹',
    staff: 'Staff', name: 'Name', monthly: 'Monthly salary ₹', month: 'Month', dPresent: 'Days present', extra: 'Extra ₹', ded: 'Deduction ₹', advCut: 'Advance cut ₹', net: 'Net', markPaid: 'Paid', addStaff: 'Add staff', h1: 'Tap the box, pick the files. The app finds the report and month.',
    h2: 'During the test, also upload the real file in the Google Accounts app.', coll: 'Collection', months: 'Monthly', o90: 'Over 90 days', oldest: 'Oldest bill',
    lastPay: 'Last payment', noPay: 'No payment', parties: 'Parties', sales: 'Sales', ret: 'Returns', got: 'Received', paidOut: 'Paid', asOn: 'As on', vouchers: 'bills', photo: 'Bill photo', photoOn: 'Photo added', print: 'Print', bills2: 'Bills to pay', ready: 'Ready to pay',
    paidOn: 'Paid', markPay: 'Mark paid', ref: 'Ref. no.', vdocs: 'Vendor invoices', supplier: 'Supplier', slip: 'Slip', karSlip: 'Karigar pay',
    salSlip: 'Salary slip', expSlip: 'Expense', sign: 'Signature', diff: 'Difference', view: 'View', replace: 'Replace old file?', sending: 'Uploading', failed: 'Not uploaded', open: 'Open', noRates: 'No rates set yet', addRates: 'Add rates', poCheck: 'Waiting for PO check', setRates: 'Set rates', pdf: 'PDF', excel: 'Excel', from: 'From', to: 'To', opening: 'Opening', closingX: 'Balance (Expand)', openBills: 'Open bills', ledgerM: 'Ledger (Expand)', entries: 'Bills & payments', diffNote: 'Not in the bill-to-payment file', balance: 'Balance', payable: 'Payable', receivable: 'Receivable', over60: 'Over 60 days', payNote: 'From the Expand ledger, up to', ledger: 'Ledger', karigars: 'karigars', allDesigns: 'All designs', err: 'Not saved. Try again.', needPhoto: 'Add the bill photo', dDays: 'Days', dExtra: 'Extra ₹', dDed: 'Cut ₹', dAdv: 'Advance ₹' },
  hi: { title: 'अकाउंट्स', check: 'चेकलिस्ट', exp: 'खर्च', kar: 'कारीगर भुगतान', led: 'खाते', upAll: 'सारी फ़ाइलें अपलोड', of: 'में से', uploaded: 'अपलोड',
    done: 'अपलोड हुआ', late: 'देर', wait: 'बाकी', read: 'बिज़नेस एनालिसिस ने पढ़ा', rows: 'लाइन', where: 'कहाँ मिलेगी', show: 'दिखाएँ', which: 'यह कौन सी रिपोर्ट है?',
    save: 'सेव', saveAll: 'सब सेव', notSure: 'पता नहीं', date: 'तारीख', type: 'प्रकार', amount: 'रकम ₹', paidBy: 'किसने दिया', paidTo: 'किसको', bill: 'बिल नं.',
    note: 'नोट', add: 'खर्च जोड़ें', pcs: 'पीस', earned: 'कमाई', paid: 'दिया', adv: 'एडवांस', old: 'पुराना बाकी', bal: 'बाकी', noRate: 'रेट नहीं',
    pay: 'भुगतान', debtors: 'ग्राहक', creditors: 'वेंडर', due: 'बाकी', bills: 'खुले बिल', pays: 'भुगतान', back: 'वापस', none: 'कुछ नहीं', days: 'दिन',
    search: 'खोजें', test: 'TEST', dueBy: 'आख़िरी तारीख', more: 'रेट और वेतन', rates: 'रेट', salary: 'वेतन', stage: 'स्टेज', design: 'डिज़ाइन (खाली = सभी)', rate: 'रेट ₹',
    staff: 'स्टाफ़', name: 'नाम', monthly: 'मासिक वेतन ₹', month: 'महीना', dPresent: 'हाज़िर दिन', extra: 'अतिरिक्त ₹', ded: 'कटौती ₹', advCut: 'एडवांस कटौती ₹', net: 'कुल', markPaid: 'दिया', addStaff: 'स्टाफ़ जोड़ें', h1: 'डिब्बा छुएँ, फ़ाइलें चुनें। ऐप रिपोर्ट और महीना पहचानता है।',
    h2: 'टेस्ट के दौरान असली फ़ाइल Google अकाउंट्स ऐप में भी डालें।', coll: 'वसूली', months: 'महीनेवार', o90: '90 दिन से ऊपर', oldest: 'सबसे पुराना बिल',
    lastPay: 'आख़िरी भुगतान', noPay: 'कोई भुगतान नहीं', parties: 'पार्टी', sales: 'बिक्री', ret: 'वापसी', got: 'मिला', paidOut: 'दिया', asOn: 'तारीख', vouchers: 'बिल', photo: 'बिल फोटो', photoOn: 'फोटो लगी', print: 'प्रिंट', bills2: 'देने वाले बिल', ready: 'देने को तैयार',
    paidOn: 'दिया', markPay: 'दिया लिखें', ref: 'रेफ़ नं.', vdocs: 'वेंडर बिल', supplier: 'सप्लायर', slip: 'पर्ची', karSlip: 'कारीगर भुगतान',
    salSlip: 'वेतन पर्ची', expSlip: 'खर्च', sign: 'हस्ताक्षर', diff: 'फ़र्क', view: 'देखें', replace: 'पुरानी फ़ाइल बदलें?', sending: 'अपलोड हो रहा है', failed: 'अपलोड नहीं हुआ', open: 'खोलें', noRates: 'अभी कोई रेट नहीं', addRates: 'रेट डालें', poCheck: 'PO जाँच बाकी', setRates: 'रेट डालें', pdf: 'PDF', excel: 'Excel', from: 'से', to: 'तक', opening: 'शुरुआती', closingX: 'बाकी (Expand)', openBills: 'खुले बिल', ledgerM: 'खाता (Expand)', entries: 'बिल और भुगतान', diffNote: 'बिल-से-भुगतान फ़ाइल में नहीं', balance: 'बाकी', payable: 'देना है', receivable: 'लेना है', over60: '60 दिन से ऊपर', payNote: 'Expand खाते से, तक', ledger: 'खाता', karigars: 'कारीगर', allDesigns: 'सभी डिज़ाइन', err: 'सेव नहीं हुआ, फिर करें।', needPhoto: 'बिल की फोटो लगाएँ', dDays: 'दिन', dExtra: 'अतिरिक्त ₹', dDed: 'कटौती ₹', dAdv: 'एडवांस ₹' },
  bn: { title: 'অ্যাকাউন্টস', check: 'চেকলিস্ট', exp: 'খরচ', kar: 'কারিগর পেমেন্ট', led: 'খাতা', upAll: 'সব ফাইল আপলোড', of: 'এর মধ্যে', uploaded: 'আপলোড',
    done: 'আপলোড হয়েছে', late: 'দেরি', wait: 'বাকি', read: 'বিজনেস অ্যানালিসিস পড়েছে', rows: 'লাইন', where: 'কোথায় পাবেন', show: 'দেখান', which: 'এটা কোন রিপোর্ট?',
    save: 'সেভ', saveAll: 'সব সেভ', notSure: 'জানি না', date: 'তারিখ', type: 'ধরন', amount: 'টাকা ₹', paidBy: 'কে দিল', paidTo: 'কাকে', bill: 'বিল নং',
    note: 'নোট', add: 'খরচ যোগ', pcs: 'পিস', earned: 'আয়', paid: 'দেওয়া', adv: 'অ্যাডভান্স', old: 'পুরনো বাকি', bal: 'বাকি', noRate: 'রেট নেই',
    pay: 'পেমেন্ট', debtors: 'গ্রাহক', creditors: 'ভেন্ডর', due: 'বাকি', bills: 'খোলা বিল', pays: 'পেমেন্ট', back: 'ফিরে যান', none: 'কিছু নেই', days: 'দিন',
    search: 'খুঁজুন', test: 'TEST', dueBy: 'শেষ তারিখ', more: 'রেট ও বেতন', rates: 'রেট', salary: 'বেতন', stage: 'ধাপ', design: 'ডিজাইন (খালি = সব)', rate: 'রেট ₹',
    staff: 'স্টাফ', name: 'নাম', monthly: 'মাসিক বেতন ₹', month: 'মাস', dPresent: 'হাজির দিন', extra: 'অতিরিক্ত ₹', ded: 'কাটা ₹', advCut: 'অ্যাডভান্স কাটা ₹', net: 'মোট', markPaid: 'দেওয়া', addStaff: 'স্টাফ যোগ', h1: 'বাক্সে চাপুন, ফাইল বাছুন। অ্যাপ রিপোর্ট আর মাস চিনে নেয়।',
    h2: 'টেস্টের সময় আসল ফাইল Google অ্যাকাউন্টস অ্যাপেও দিন।', coll: 'আদায়', months: 'মাসওয়ারি', o90: '৯০ দিনের বেশি', oldest: 'সবচেয়ে পুরনো বিল',
    lastPay: 'শেষ পেমেন্ট', noPay: 'পেমেন্ট নেই', parties: 'পার্টি', sales: 'বিক্রি', ret: 'ফেরত', got: 'পাওয়া', paidOut: 'দেওয়া', asOn: 'তারিখ', vouchers: 'বিল', photo: 'বিলের ছবি', photoOn: 'ছবি দেওয়া', print: 'প্রিন্ট', bills2: 'দেওয়ার বিল', ready: 'দেওয়ার জন্য তৈরি',
    paidOn: 'দেওয়া', markPay: 'দেওয়া লিখুন', ref: 'রেফ নং', vdocs: 'ভেন্ডর বিল', supplier: 'সাপ্লায়ার', slip: 'স্লিপ', karSlip: 'কারিগর পেমেন্ট',
    salSlip: 'বেতন স্লিপ', expSlip: 'খরচ', sign: 'সই', diff: 'পার্থক্য', view: 'দেখুন', replace: 'পুরনো ফাইল বদলাবেন?', sending: 'আপলোড হচ্ছে', failed: 'আপলোড হয়নি', open: 'খুলুন', noRates: 'এখনও কোনো রেট নেই', addRates: 'রেট দিন', poCheck: 'PO যাচাই বাকি', setRates: 'রেট দিন', pdf: 'PDF', excel: 'Excel', from: 'থেকে', to: 'পর্যন্ত', opening: 'শুরুর', closingX: 'বাকি (Expand)', openBills: 'খোলা বিল', ledgerM: 'খাতা (Expand)', entries: 'বিল ও পেমেন্ট', diffNote: 'বিল-থেকে-পেমেন্ট ফাইলে নেই', balance: 'বাকি', payable: 'দিতে হবে', receivable: 'পেতে হবে', over60: '৬০ দিনের বেশি', payNote: 'Expand খাতা থেকে, পর্যন্ত', ledger: 'খাতা', karigars: 'কারিগর', allDesigns: 'সব ডিজাইন', err: 'সেভ হয়নি, আবার করুন।', needPhoto: 'বিলের ছবি দিন', dDays: 'দিন', dExtra: 'অতিরিক্ত ₹', dDed: 'কাটা ₹', dAdv: 'অ্যাডভান্স ₹' },
};
const L = pick(W);
const M = (v) => fmtMoney(v);
/** the next due day: the 3rd of this month, or of next month once it has passed */
/** "2 of 18" in English, "18 में से 2" / "18 এর মধ্যে 2" in Hindi / Bengali */
const ofTxt = (n, m) => (lang() === 'en' ? `${n} ${L('of')} ${m}` : `${m} ${L('of')} ${n}`);
const byLang = (r, k) => (lang() === 'hi' && r[k + '_hi']) || (lang() === 'bn' && r[k + '_bn']) || r[k] || '';

/** which report a file is, from its name and the report's Match words (best = most words found) */
export function sortFile(name, reports) {
  const n = String(name || '').toLowerCase();
  let best = null, score = 0;
  for (const r of reports) {
    const words = String(r.match || '').toLowerCase().split(',').map((w) => w.trim()).filter(Boolean);
    const s = words.reduce((a, w) => a + (n.includes(w) ? w.length : 0), 0);
    if (s > score) { score = s; best = r; }
  }
  return best;
}
/** month of the file: a date in the name ("25-11-2026" → the month before, as ERP files are last month's) else last month */
export function filePeriod(name, fallback) {
  const m = String(name || '').match(/(\d{1,2})[-_.](\d{1,2})[-_.](20\d\d)/);
  if (!m) return fallback;
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, 1)); d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
}

/** the files inside a .zip / .xlsx (a zip), read with the phone's own unzip; want(name) picks which. Never sent anywhere. */
export async function zipEntries(file, want = () => true) {
  const buf = new Uint8Array(await file.arrayBuffer()); const dv = new DataView(buf.buffer); const out = [];
  let eocd = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0 || typeof DecompressionStream === 'undefined') return out;
  let off = dv.getUint32(eocd + 16, true); const n = dv.getUint16(eocd + 10, true);
  for (let k = 0; k < n; k++) {
    const method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true);
    const lho = dv.getUint32(off + 42, true); const name = new TextDecoder().decode(buf.slice(off + 46, off + 46 + nl)); off += 46 + nl + el + cl;
    if (name.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(name) || !want(name)) continue;
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true); const data = buf.slice(start, start + csize);
    out.push({ name, data: method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) });
  }
  return out;
}
/** the words inside a file, for sorting when the name says nothing: CSV text, or the headings / sheet names of an .xlsx. Old .xls / PDF: name only. */
export async function fileWords(file) {
  try {
    const name = String(file.name || '').toLowerCase();
    if (/\.(csv|txt)$/.test(name)) return (await file.slice(0, 20000).text()).toLowerCase();
    if (!/\.xlsx$/.test(name)) return '';
    return (await zipEntries(file, (n) => /^xl\/(sharedStrings\.xml|workbook\.xml)$/.test(n)))
      .map((e) => new TextDecoder().decode(e.data.slice(0, 200000)).replace(/<[^>]+>/g, ' ')).join(' ').toLowerCase();
  } catch { return ''; }
}
const TYPES = { pdf: 'application/pdf', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
/** files picked in the box; a .zip is opened and each file inside becomes one more file */
export async function expandFiles(list) {
  const out = [];
  for (const f of list) {
    if (/\.zip$/i.test(f.name)) { try { for (const e of await zipEntries(f)) { const nm = e.name.split('/').pop(); const ext = (nm.split('.').pop() || '').toLowerCase();
      out.push(new File([e.data], nm, { type: TYPES[ext] || 'application/octet-stream' })); } } catch { out.push(f); } }
    else out.push(f);
  }
  return out;
}

// Look (L4, 1 Dec 2026, Ruh Look Spec; round 2 08:25 "complete all apps"): screen only. Uses the shared list look
// (web/shared/list_look.js, as Sales + Collections): one head per screen with its one main button (top-right on PC,
// floating at the bottom on the phone, the shared CSS keeps room under the last row), one job per screen — every form
// opens on its own screen with a back arrow —, rows = name + one grey line + one chip + amount, the checklist is a tick
// list, light skeletons while loading, one short line when empty. No data or save changes: same rpc / save calls and hooks.
const IP = { up: 'M12 16V4M7 9l5-5 5 5M4 20h16', pin: 'M12 21s-6-5.5-6-11a6 6 0 1 1 12 0c0 5.5-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', ok: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.7 2.7L16 10',
  ring: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', late: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5v5.5M12 16.5h.01', chev: 'M9 6l6 6-6 6' };
const ic = (k, s = 18) => (IP[k] ? `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IP[k]}"/></svg>` : icon(k, s));
const CSS = `.acc .dtabs button,.acc .dtabs button:hover{background:transparent;font-size:14px;min-height:42px;padding:0 14px}
.acc-ck{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-top:1px solid var(--line);min-width:0}.acc-ck:first-of-type{border-top:0;padding-top:0}
.acc-ck>.ic{flex:none;margin-top:1px;color:var(--mute)}.acc-ck.done>.ic{color:var(--green)}.acc-ck.late>.ic{color:var(--red)}
.acc-ck>details{flex:1;min-width:0}.acc-ck>details>summary{list-style:none;cursor:pointer;display:grid;gap:2px;min-height:0;color:var(--ink);font-size:14px}
.acc-ck>details>summary::-webkit-details-marker{display:none}.acc-ck .sl-nm{font-size:15px}.acc-ck .sl-sub{font-size:13px;color:var(--mute)}
.acc-ck .help{padding:8px 0 0;color:var(--mute);font-size:13px;line-height:1.5}.acc-ck .help img{max-width:100%;border-radius:8px}
.acc-ck .where{display:inline-flex;align-items:center;gap:4px;color:var(--gold);font-size:13px}
.acc-ck>.st,.acc-ck>button{flex:none}
.acc-tbl{overflow-x:auto}.acc-tbl table{width:100%;border-collapse:collapse;font-size:13px}.acc-tbl th,.acc-tbl td{padding:8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;font-variant-numeric:tabular-nums}.acc-tbl th{color:var(--mute);font-weight:500}.acc-tbl .r{text-align:right}
.acc-ib{min-height:40px;width:40px;padding:0;border-radius:12px;display:grid;place-items:center;background:var(--gold-soft);color:var(--maroon);flex:none}
.acc-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.acc-g4 label{display:grid;gap:4px;font-size:13px;color:var(--mute);min-width:0}
.acc-g4 input{min-height:48px;font-size:18px;min-width:0}
.acc .sl-form input,.acc .sl-card>label input,.acc .sl-card select{min-height:48px;font-size:16px}
.acc .sl-card .btn-main.big{min-height:52px;font-size:16px}
.acc-ph{display:inline-flex;align-items:center;gap:8px;min-height:48px;background:#fff;box-shadow:inset 0 0 0 1px var(--sand)}.acc-ph.on{color:var(--green)}
.acc-file{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);min-width:0}.acc-file:first-of-type{border-top:0}
.acc-file>span{flex:1;min-width:0;display:grid;gap:2px}.acc-file b{font-weight:500;overflow-wrap:anywhere}.acc-file small{color:var(--mute);font-size:13px}.acc-file select{max-width:55%;flex:none;min-height:44px}
.acc .sl-main{display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}.acc .sl-main .ic{flex:none}
.acc-chips{display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;flex:none}
@media (max-width:600px){.acc .sl-row{grid-template-columns:auto minmax(0,1fr) auto auto auto;grid-template-areas:"lead tx chip chip chip" "lead tx amt act menu"}
.acc .sl-row>.acc-chips{grid-area:chip;justify-self:end}.acc .sl-row>.sl-amt{grid-area:amt;justify-self:end;align-self:center}
.acc .sl-row>a,.acc .sl-row>button:not(.sl-tx){grid-area:act}.acc .sl-row>.rmenu{grid-area:menu}}
@media (max-width:600px){.acc-g4{grid-template-columns:repeat(2,minmax(0,1fr))}.acc-file{flex-wrap:wrap}.acc-file select{max-width:none;width:100%}}`;
function lookCss() { useLook(); if (typeof document === 'undefined' || document.getElementById('acc-look')) return;
  const st = document.createElement('style'); st.id = 'acc-look'; st.textContent = CSS; document.head.appendChild(st); }

export function openAccounts(root, goHome, me) {
  lookCss();
  const S = { d: LS.json('ruh.acc'), tab: 'check', files: [], kar: null, led: null, side: 'Debtor', party: null, pdata: null, q: '', show: '', late: false };
  const D0 = () => S.d || { me: {}, reports: [], expenses: [], lists: { type: [], paid_by: [] } };
  /** Real-only view (shell switch): TEST rows are left out everywhere — uploads, expenses, rates, staff, salary, bills, vendor files */
  const D = () => { const d = D0(); if (!viewReal()) return d;
    return { ...d, reports: d.reports.map((r) => ({ ...r, test_last: null })), expenses: d.expenses.filter((e) => !e.test) }; };
  const realMore = (m) => (!m || !viewReal() ? m : { ...m, rates: m.rates.filter((r) => !r.test), staff: m.staff.filter((x) => !x.test), salary: m.salary.filter((x) => !x.test) });
  const realBills = (v) => (!v || !viewReal() ? v : { bills: v.bills.filter((b) => !b.test).map((b) => (b.paid_test ? { ...b, paid: null, paid_by: null, paid_test: false } : b)),
    docs: v.docs.filter((x) => !x.test) });
  const karRpc = () => (viewReal() ? rpc('ruh_acc_karigar_v', { p_real: true }) : rpc('ruh_acc_karigar'));
  const state = (r) => { if (r.st) return viewReal() ? r.st : (r.st_all || r.st);   // server works it out (Google rule, per report frequency) — H5
    const d = D(); const last = r.test_last || r.last; const at = last && String(last.at).slice(0, 10);
    const thisMonth = at && at >= d.today.slice(0, 8) + '01';
    return thisMonth ? 'done' : (d.today > d.due && (r.freq || 'Monthly') === 'Monthly') ? 'late' : 'wait'; };
  // look helpers (screen only)
  const SK = skel(3);
  /** file names keep their own text, but a date inside reads like every other date: "Sales Register 25-11-2026.xlsx" → "Sales Register 25 Nov 2026.xlsx" (L10) */
  const fname = (n) => String(n || '').replace(/(\d{1,2})[-_.](\d{1,2})[-_.](20\d\d)/g, (m, d, mo, y) => (+mo >= 1 && +mo <= 12 ? fmtDate(`${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`) : m));
  const EMPTY = (btn = '') => empty(L('none'), btn);
  const subTabs = (list, cur, attr) => `<div class="dtabs scroll-x" role="tablist">${list.map(([k, w]) => `<button class="${cur === k ? 'on' : ''}" ${attr}="${k}" role="tab" aria-selected="${cur === k}">${esc(L(w))}</button>`).join('')}</div>`;
  const test = (x) => (x ? statusChip(L('test'), 'amber') : '');
  /** all of a row's chips in one box, so they never sit on top of each other on a phone */
  const chips = (...c) => { const h = c.filter(Boolean).join(''); return h ? `<span class="acc-chips">${h}</span>` : ''; };
  /** a form screen open (expense, karigar pay, bill paid, rate, staff, one staff's salary): the 30 s refresh never redraws it */
  const formOpen = () => (S.tab === 'exp' && S.eform) || (S.tab === 'kar' && S.kpay) || (S.tab === 'led' && S.vb) || (S.tab === 'more' && (S.rform || S.tform || S.sopen));
  const checkHtml = () => {
    const d = D(); const rs = d.reports.filter((r) => !S.late || state(r) === 'late'); const n = d.reports.filter((r) => state(r) === 'done').length;
    return `${head({ title: esc(L('check')), note: esc(fmtMonth(d.today, 'year')), main: d.me.can_add ? `<label class="btn btn-main sl-main"${S.files.length ? ' hidden' : ''}>${ic('up', 20)}<span>${esc(L('upAll'))}</span>
        <input id="af" type="file" multiple accept=".xls,.xlsx,.csv,.pdf,.jpg,.jpeg,.png,.zip" style="display:none"></label>` : '' })}
      ${stats([{ label: L('uploaded'), q: ofTxt(n, d.reports.length) }, { label: L('late'), q: d.reports.filter((r) => state(r) === 'late').length, tone: 'bad', go: 'late' },
        { label: L('dueBy'), q: fmtDate(d.due) }])}
      ${S.bad && S.bad.length ? `<div class="sl-warn"><b>${esc(L('failed'))}</b>${S.bad.map((x) => `<span class="bad">${esc(x)}</span>`).join('')}</div>` : ''}
      ${S.files.length ? `<section class="sl-card"><h3><span>${esc(L('upAll'))}</span><small>${fmtNum(S.files.length)}</small></h3><div>${S.files.map((f, i) => `<div class="acc-file"><span><b>${esc(fname(f.name))}</b>
        <small>${esc(fmtMonth(f.period, 'year'))}${f.rid ? '' : ` · <span class="bad">${esc(L('which'))}</span>`}</small></span><select data-fr="${i}" aria-label="${esc(L('which'))}"><option value="">${esc(L('notSure'))}</option>${d.reports.map((r) =>
        `<option value="${esc(r.id)}"${f.rid === r.id ? ' selected' : ''}>${esc(r.report)}</option>`).join('')}</select></div>`).join('')}</div>
        <button class="btn-main big" data-fsave ${S.files.some((f) => !f.rid) ? 'disabled' : ''}>${esc(L('saveAll'))}</button>${howTo(esc(L('h2')))}</section>` : ''}
      ${rs.length ? `<section class="sl-card">${rs.map((r) => { const st = state(r); const last = r.test_last || r.last; const path = (r.last && r.last.path) || (r.test_last && r.test_last.path);
        const where = byLang(r, 'where'), steps = r.steps ? byLang(r, 'steps').split('\n').filter(Boolean) : [], pics = String(r.pics || '').split('\n').filter(Boolean);
        const sub = dots(last ? esc(dots(fname(last.file), fmtDate(String(last.at).slice(0, 10)))) : '', r.last && r.last.rows != null ? `${esc(L('read'))} · ${fmtNum(r.last.rows)} ${esc(L('rows'))}` : '');
        return `<div class="acc-ck ${st}">${ic(st === 'done' ? 'ok' : st === 'late' ? 'late' : 'ring', 24)}
          <details class="howto"><summary><span class="sl-nm">${esc(r.report)}</span>${sub ? `<span class="sl-sub">${sub}</span>` : ''}${where || steps.length ? `<span class="where">${ic('pin', 14)}${esc(L('where'))}</span>` : ''}</summary>
            <div class="help">${where ? `<p>${esc(where)}</p>` : ''}${steps.map((s, i) => `<p><b>${i + 1}.</b> ${esc(s)}</p>${pics[i] ? `<img src="https://lh3.googleusercontent.com/d/${esc(pics[i])}=w800" alt="" loading="lazy">` : ''}`).join('')}</div></details>
          ${test(r.test_last)}${st === 'done' ? '' : statusChip(L(st), st === 'late' ? 'red' : 'amber')}${path ? `<button class="acc-ib" data-fopen="${esc(path)}" title="${esc(L('open'))}" aria-label="${esc(L('open'))}">${ic('eye', 18)}</button>` : ''}</div>`; }).join('')}</section>` : EMPTY()}
      ${howTo(esc(L('h1')))}`;
  };
  const expForm = () => { const d = D();
    return `${head({ title: esc(L('add')), back: 'data-eclose' })}<section class="sl-card">
      <div class="sl-form"><label>${esc(L('amount'))}<input id="ea" type="number" inputmode="decimal" min="0"></label><label>${esc(L('date'))}<input id="ed" type="date" value="${esc(d.today)}" max="${esc(d.today)}"></label></div>
      <label>${esc(L('type'))}<span class="sl-chips">${d.lists.type.map((x) => `<button class="chip${S.etype === x ? ' on' : ''}" data-et="${esc(x)}">${esc(x)}</button>`).join('')}</span></label>
      <label>${esc(L('paidBy'))}<span class="sl-chips">${d.lists.paid_by.map((x) => `<button class="chip${S.eby === x ? ' on' : ''}" data-eb="${esc(x)}">${esc(x)}</button>`).join('')}</span></label>
      <div class="sl-form"><label>${esc(L('paidTo'))}<input id="eto" maxlength="80"></label><label>${esc(L('bill'))}<input id="ebill" maxlength="40"></label><label>${esc(L('note'))}<input id="enote" maxlength="200"></label></div>
      <div class="sl-acts" style="align-items:center"><button class="acc-ph${S.ephoto ? ' on' : ''}" data-ephoto>${icon(S.ephoto ? 'check' : 'camera', 20)}${esc(S.ephoto ? L('photoOn') : L('photo'))}</button>${S.ephoto ? `<img src="${S.ephoto}" alt="" data-eview style="height:52px;border-radius:8px;cursor:pointer">` : ''}</div>
      <button class="btn-main big" data-esave>${esc(L('save'))}</button></section>`; };
  const expHtml = () => {
    const d = D(); if (S.eform && d.me.can_add) return expForm();
    const addBtn = d.me.can_add ? `<button class="btn-main sl-main" data-enew>${icon('plus', 20)}<span>${esc(L('add'))}</span></button>` : '';
    return `${head({ title: esc(L('exp')), main: addBtn })}${d.expenses.length ? `<div class="sl-list">${d.expenses.map((e) => row({ name: esc(e.type || L('exp')), sub: esc(dots(fmtDate(e.date), e.by, e.to, e.bill, e.note)),
        chip: chips(test(e.test)), amt: M(e.amount), act: e.photo ? `<button class="acc-ib" data-ph="${esc(e.id)}" aria-label="${esc(L('view'))}">${icon('camera', 18)}</button>` : '',
        menu: menu('e' + e.id, [{ label: L('print'), attr: `data-eprint="${esc(e.id)}"` }]) })).join('')}</div>` : EMPTY()}`;
  };
  const karHtml = () => {
    const k = S.kar; if (!k) return head({ title: esc(L('kar')) }) + SK; const r = D().me.rates;
    if (S.kpay && r) { const x = k.find((y) => y.k === S.kpay) || { k: S.kpay };
      return `${head({ title: esc(fmtName(S.kpay)), back: 'data-kclose', note: x.balance != null ? `${esc(L('bal'))} ${M(x.balance)}` : '' })}<section class="sl-card" id="kform">
        <label>${esc(L('pay'))}<span class="sl-chips">${['Payment', 'Advance', 'Old due'].map((y) => `<button class="chip${S.kkind === y ? ' on' : ''}" data-kk="${y}">${esc(L({ Payment: 'pay', Advance: 'adv', 'Old due': 'old' }[y]))}</button>`).join('')}</span></label>
        <label>${esc(L('amount'))}<input id="ka" type="number" inputmode="decimal" min="0"></label><button class="btn-main big" data-ksave>${esc(L('save'))}</button></section>`; }
    const none = k.length > 0 && k.every((x) => !x.earned);   // no rate anywhere yet: one notice, not a chip on every karigar
    return `${head({ title: esc(L('kar')) })}${none && r ? `<div class="sl-warn"><b>${esc(L('noRates'))}</b><button class="btn-main" data-tab="more">${esc(L('addRates'))}</button></div>` : ''}
      ${k.length ? `<div class="sl-list">${k.map((x) => row({ name: esc(fmtName(x.k)),
        sub: dots(`${fmtNum(x.pcs)} ${esc(L('pcs'))}`, r ? `${esc(L('earned'))} ${M(x.earned || 0)}` : '', r ? `${esc(L('paid'))} ${M(x.paid)}` : '', r && x.adv ? `${esc(L('adv'))} ${M(x.adv)}` : ''),
        chip: chips(x.no_rate && !none ? statusChip(`${fmtNum(x.no_rate)} · ${L('noRate')}`, 'amber') : ''), amt: r ? M(x.balance) : '',
        act: r ? `<button class="sl-soft" data-kp="${esc(x.k)}">${esc(L('pay'))}</button>` : '', menu: r ? menu('k' + x.k, [{ label: L('print'), attr: `data-kprint="${esc(x.k)}"` }]) : '' })).join('')}</div>` : EMPTY()}`;
  };
  const moreHtml = () => {
    const m = realMore(S.more); if (!m) return head({ title: esc(L('more')) }) + SK;
    const sub = S.msub || 'rates';
    const tabsHtml = subTabs([['rates', 'rates'], ['salary', 'salary']], sub, 'data-msub');
    if (sub === 'rates') {
      if (S.rform) return `${head({ title: esc(L('addRates')), back: 'data-rclose' })}<section class="sl-card">
        <label>${esc(L('stage'))}<select id="rs">${m.stages.map((x) => `<option value="${esc(x)}">${esc(fmtName(x))}</option>`).join('')}</select></label>
        <div class="sl-form"><label>${esc(L('design'))}<select id="rd"><option value="">${esc(L('allDesigns'))}</option>${(m.designs || []).map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></label><label>${esc(L('rate'))}<input id="rr" type="number" inputmode="decimal" min="0"></label></div>
        <button class="btn-main big" data-rsave>${esc(L('save'))}</button></section>`;
      const miss = m.missing || [];   // stages with received work and no rate yet: one box each (H5)
      const setRates = miss.length ? `<section class="sl-card"><h3><span>${esc(L('setRates'))}</span></h3><div>${miss.map((x, i) => `<div class="acc-file"><span><b>${esc(fmtName(x.stage))}</b>
        <small>${fmtNum(x.pcs)} ${esc(L('pcs'))} · ${fmtNum(x.karigars)} ${esc(L('karigars'))}</small></span><input data-rq="${i}" type="number" inputmode="decimal" min="0" placeholder="₹" style="max-width:110px;min-height:44px" aria-label="${esc(L('rate'))}">
        <button class="sl-soft" data-rqs="${i}">${esc(L('save'))}</button></div>`).join('')}</div></section>` : '';
      return `${head({ title: esc(L('more')), main: `<button class="btn-main sl-main" data-rnew>${icon('plus', 20)}<span>${esc(L('addRates'))}</span></button>` })}${tabsHtml}${setRates}
        ${m.rates.length ? `<div class="sl-list">${m.rates.map((r) => row({ name: esc(fmtName(r.stage)), sub: esc(r.design || 'All'), chip: chips(test(r.test)), amt: M(r.rate) })).join('')}</div>` : EMPTY()}`; }
    const month = S.month || D().period;
    if (S.tform) return `${head({ title: esc(L('addStaff')), back: 'data-tclose' })}<section class="sl-card"><div class="sl-form"><label>${esc(L('name'))}<input id="tn" maxlength="60"></label><label>${esc(L('monthly'))}<input id="ts" type="number" inputmode="numeric"></label></div>
        <button class="btn-main big" data-tadd>${esc(L('addStaff'))}</button></section>`;
    const st = S.sopen && m.staff.find((x) => x.id === S.sopen);
    if (st) { const r = m.salary.find((x) => x.staff === st.id && x.month === month);
      return `${head({ title: esc(fmtName(st.name)), back: 'data-sclose', note: esc(fmtMonth(month, 'year')),
          extra: r ? menu('s' + st.id, [!r.paid ? { label: L('markPaid'), attr: `data-spaid="${esc(r.id)}"` } : null, { label: L('print'), attr: `data-sprint="${esc(st.id)}"` }]) : '' })}
        <section class="sl-card"><h3><span>${esc(L('monthly'))} ${M(st.salary)}</span>${test(st.test)}${r && r.paid ? statusChip(L('markPaid'), 'green') : ''}${r ? `<small>${esc(L('net'))} <b>${M(r.net)}</b></small>` : ''}</h3>
          <div class="acc-g4"><label>${esc(L('dDays'))}<input data-sd="${esc(st.id)}" type="number" inputmode="numeric" min="0" max="31" placeholder="${esc(L('dPresent'))}" value="${r ? r.days : ''}"></label>
            <label>${esc(L('dExtra'))}<input data-se="${esc(st.id)}" type="number" inputmode="numeric" value="${r && r.extra ? r.extra : ''}"></label>
            <label>${esc(L('dDed'))}<input data-sx="${esc(st.id)}" type="number" inputmode="numeric" value="${r && r.ded ? r.ded : ''}"></label>
            <label>${esc(L('dAdv'))}<input data-sa="${esc(st.id)}" type="number" inputmode="numeric" value="${r && r.adv ? r.adv : ''}"></label></div>
          <button class="btn-main big" data-ssave="${esc(st.id)}" data-sn="${esc(st.name)}">${esc(L('save'))}</button></section>`; }
    return `${head({ title: esc(L('more')), main: `<button class="btn-main sl-main" data-tnew>${icon('plus', 20)}<span>${esc(L('addStaff'))}</span></button>`,
        extra: `<input id="sm" type="month" value="${esc(month)}" aria-label="${esc(L('month'))}" style="width:auto;min-height:40px">` })}${tabsHtml}
      ${m.staff.length ? `<div class="sl-list">${m.staff.map((x) => { const r = m.salary.find((y) => y.staff === x.id && y.month === month);
        return row({ name: esc(fmtName(x.name)), open: `data-sopen="${esc(x.id)}"`, sub: dots(`${esc(L('monthly'))} ${M(x.salary)}`, r ? `${esc(L('dDays'))} ${fmtNum(r.days)}` : ''),
          chip: chips(test(x.test), r && r.paid ? statusChip(L('markPaid'), 'green') : ''), amt: r ? M(r.net) : '' }); }).join('')}</div>` : EMPTY()}`;
  };
  // Collection (read only): party, agent, total due, over 90 days, oldest bill, last payment — latest outstanding file
  const collHtml = (q) => { const c = S.coll; if (!c) return SK;
    const rows = c.rows.filter((r) => !q || [r.p, r.agent, r.city].some((x) => String(x || '').toLowerCase().includes(q)));
    const sum = (k) => rows.reduce((a, r) => a + (+r[k] || 0), 0);
    return `${stats([{ label: L('due'), q: M(sum('total')) }, { label: L('o90'), q: M(sum('o90')), tone: 'bad' }, { label: L('parties'), q: fmtNum(rows.length) }])}
      <input id="lq" class="sl-search" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${c.as_on ? `<div class="sl-sec"><span>${esc(L('asOn'))} ${esc(fmtDate(c.as_on))}</span></div>` : ''}
      ${rows.length ? `<div class="sl-list">${rows.slice(0, 80).map((r) => row({ name: esc(fmtName(r.p)), open: `data-ck="${esc(r.key)}"`,
        chip: chips(r.o90 > 0 ? statusChip(`${L('o90')} ${M(r.o90)}`, 'red') : ''), amt: M(r.total),
        sub: dots(esc(dots(r.agent ? fmtName(r.agent) : '', r.city || '')),
          r.oldest ? `${esc(L('oldest'))} ${esc(fmtDate(r.oldest))} (${fmtNum(r.days)} ${esc(L('days'))})` : '',
          r.last ? `${esc(L('lastPay'))} ${esc(fmtDate(r.last))} · ${M(r.last_amt)}` : `<span class="bad">${esc(L('noPay'))}</span>`) })).join('')}</div>` : EMPTY()}`; };
  // Monthly Expand figures (read only): sales, returns, received from customers, paid to suppliers; tap a month for its bills
  const monthsHtml = () => { const e = S.erp; if (!e) return SK;
    return e.rows.length ? `<div class="sl-list">${e.rows.map((r) => row({ name: esc(fmtMonth(r.m, 'year')), open: `data-em="${esc(r.m)}"`, amt: r.sale ? M(r.sale) : '',
      sub: dots(r.sale ? `${fmtNum(r.sale_pcs)} ${esc(L('pcs'))}` : '', r.ret ? `${esc(L('ret'))} ${M(r.ret)}` : '',
        r.got ? `${esc(L('got'))} ${M(r.got)}` : '', r.paid ? `${esc(L('paidOut'))} ${M(r.paid)}` : '') })).join('')}</div>` : EMPTY(); };
  /** one month's bills (its own screen: back + month, one row of sub-tabs) */
  const monthHtml = () => { const lst = S.elist; const kinds = [['sales', 'sales'], ['returns', 'ret'], ['got', 'got'], ['paid', 'paidOut']];
    return `${head({ title: esc(fmtMonth(S.em, 'year')), back: 'data-eback' })}${subTabs(kinds, S.ev, 'data-ev')}
      ${!lst ? SK : lst.length ? `<div class="sl-list">${lst.map((x) => row({ name: esc(fmtName(x.party || '')), amt: M(x.amount),
        sub: esc(dots(fmtDate(x.date), x.bill || x.voucher, x.ch && x.ch !== 'B2B' ? x.ch : '', x.against ? '↩ ' + x.against : '', x.reason,
          x.pcs != null ? `${fmtNum(x.pcs)} ${L('pcs')}` : '', x.bills > 1 ? `${fmtNum(x.bills)} ${L('vouchers')}` : '')) })).join('')}</div>` : EMPTY()}`; };
  // Vendor bills "Ready to pay" (PO app) → Mark paid (TEST line); vendor invoices / debit notes from the Vendor App (read only)
  const billsHtml = () => { const v = realBills(S.bills); if (!v) return SK; const d = D();
    const open = v.bills.filter((b) => !b.paid && !b.waiting);   // bills PO has not passed yet are shown, not counted (H5)
    return `${stats([{ label: L('ready'), q: M(open.reduce((a, b) => a + (+b.amount || 0), 0)) }, { label: L('bills2'), q: fmtNum(open.length) }])}
      ${v.bills.length ? `<div class="sl-list">${v.bills.map((b) => row({ name: esc(fmtName(b.v)), sub: esc(dots(b.no, fmtDate(b.date), (b.pos || []).join(', '), (b.grn_rows || []).map((g) => dots(g.grn, g.qty != null ? fmtNum(g.qty) : '', g.challan)).join(' · ') || b.grns, b.diff ? `${L('diff')} ${M(b.diff)}` : '', b.paid_by)),
        chip: chips(test(b.test || b.paid_test), b.paid ? statusChip(`${L('paidOn')} ${fmtDate(b.paid)}`, 'green') : b.waiting ? statusChip(L('poCheck'), 'amber') : ''), amt: M(b.amount),
        act: b.paid || b.waiting ? '' : `<button class="sl-soft" data-vb="${esc(b.id)}">${esc(L('markPay'))}</button>` })).join('')}</div>` : EMPTY()}
      <div class="sl-sec"><span>${esc(L('vdocs'))}</span></div>
      ${v.docs.length ? `<div class="sl-list">${v.docs.map((x) => row({ name: esc(fmtName(x.v || '')), sub: esc(dots(x.kind, fmtDate(String(x.at || '').slice(0, 10)), x.po, x.name, x.status)), chip: chips(test(x.test)),
        act: x.test ? `<button class="acc-ib" data-vf="${esc(x.id)}" aria-label="${esc(L('view'))}">${ic('eye', 18)}</button>` : x.file ? `<a class="btn acc-ib" target="_blank" rel="noopener" aria-label="${esc(L('view'))}" href="https://drive.google.com/file/d/${esc(x.file)}/view">${ic('eye', 18)}</a>` : '' })).join('')}</div>` : EMPTY()}`; };
  /** mark one vendor bill paid: its own screen */
  const billPayHtml = () => { const v = realBills(S.bills) || { bills: [] }; const b = v.bills.find((x) => x.id === S.vb) || {}; const d = D();
    return `${head({ title: esc(fmtName(b.v || '')), back: 'data-vclose', note: esc(dots(b.no, M(b.amount))) })}<section class="sl-card">
      <label>${esc(L('paidBy'))}<span class="sl-chips">${d.lists.paid_by.map((x) => `<button class="chip${S.vby === x ? ' on' : ''}" data-vby="${esc(x)}">${esc(x)}</button>`).join('')}</span></label>
      <div class="sl-form"><label>${esc(L('date'))}<input id="vd" type="date" value="${esc(d.today)}" max="${esc(d.today)}"></label><label>${esc(L('ref'))}<input id="vr" maxlength="40"></label></div>
      <button class="btn-main big" data-vsave>${esc(L('save'))}</button></section>`; };
  // one party's ledger (view only): Expand month by month with running balance (main), then bills & payments, open bills — H5
  const bal = (v) => { const n = Math.round(+v || 0); return `${M(Math.abs(n))} ${n >= 0 ? 'Dr' : 'Cr'}`; };
  const partyHtml = () => { const g = S.lg, p = S.pdata, side = S.party.side || S.side;
    const top = head({ title: esc(fmtName(S.party.p)), back: 'data-back', extra: `<button class="sl-soft" data-lpdf>${esc(L('pdf'))}</button><button class="sl-soft" data-lxls>${esc(L('excel'))}</button>` });
    const filt = `<div class="sl-form" style="grid-template-columns:1fr 1fr"><label>${esc(L('from'))}<input id="lf" type="date" value="${esc((g && g.from) || '')}"></label><label>${esc(L('to'))}<input id="lt" type="date" value="${esc((g && g.to) || '')}"></label></div>`;
    if (!g) return top + filt + SK;
    const diff = Math.round((+g.closing || 0) - (+g.books_balance || 0));
    const mrows = (g.months || []).map((x) => `<tr><td>${esc(fmtMonth(x.m, 'year'))}</td><td class="r">${x.dr ? M(x.dr) : ''}</td><td class="r">${x.cr ? M(x.cr) : ''}</td><td class="r"><b>${bal(x.bal)}</b></td></tr>`).join('');
    const erows = (g.entries || []).map((x) => `<tr><td>${esc(fmtDate(x.date))}</td><td>${esc(dots(x.kind === 'Bill' ? L('bill') : x.kind, x.ref))}</td><td class="r">${+x.dr ? M(x.dr) : ''}</td><td class="r">${+x.cr ? M(x.cr) : ''}</td><td class="r">${bal(x.bal)}</td></tr>`).join('');
    return `${top}${filt}${stats([{ label: L('opening'), q: bal(g.opening) }, { label: L('closingX'), q: bal(g.books_balance) }, { label: L('openBills'), q: M(S.party.open != null ? S.party.open : S.party.total || 0) }])}
      <section class="sl-card"><h3><span>${esc(L('ledgerM'))}</span>${g.books_upto ? `<small>${esc(fmtMonth(g.books_upto, 'year'))}</small>` : ''}</h3>
        ${mrows ? `<div class="acc-tbl"><table><thead><tr><th>${esc(L('month'))}</th><th class="r">Dr</th><th class="r">Cr</th><th class="r">${esc(L('balance'))}</th></tr></thead><tbody>${mrows}</tbody></table></div>` : `<p class="muted">${esc(L('none'))}</p>`}</section>
      <section class="sl-card"><h3><span>${esc(L('entries'))}</span></h3>
        ${erows ? `<div class="acc-tbl"><table><thead><tr><th>${esc(L('date'))}</th><th></th><th class="r">Dr</th><th class="r">Cr</th><th class="r">${esc(L('balance'))}</th></tr></thead><tbody>${erows}</tbody></table></div>` : `<p class="muted">${esc(L('none'))}</p>`}
        ${erows && Math.abs(diff) > 1 ? `<p class="muted">${esc(L('diffNote'))}: ${bal(diff)}</p>` : ''}</section>
      ${p && side === 'Debtor' ? `<section class="sl-card"><h3><span>${esc(L('openBills'))}</span></h3><div>${p.bills.map((b) =>
        `<div class="sl-li"><span>${esc(b.bill || '')}<br><small>${esc(fmtDate(b.date))}</small></span>${statusChip(`${fmtNum(b.days)} ${L('days')}`, b.days > 90 ? 'red' : '')}<b class="sl-amt">${M(b.amount)}</b></div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</div></section>` : ''}`; };
  const loadLedger = async () => { const f = (document.getElementById('lf') || {}).value || '', t = (document.getElementById('lt') || {}).value || ''; S.lg = null; draw();
    try { S.lg = await rpc('ruh_acc_ledger', { p_side: S.party.side || S.side, p_key: S.party.key, p_from: f || null, p_to: t || null }); } catch { S.lg = { months: [], entries: [] }; } draw(); };
  const ledgerRows = () => { const g = S.lg || {}; return [[L('month'), 'Dr', 'Cr', L('balance')], ...(g.months || []).map((x) => [x.m, x.dr || 0, x.cr || 0, Math.round(x.bal || 0)]), [],
    [L('date'), L('entries'), 'Dr', 'Cr', L('balance')], ...(g.entries || []).map((x) => [x.date, dots(x.kind, x.ref), x.dr || 0, x.cr || 0, Math.round(x.bal || 0)])]; };
  const ledHtml = () => {
    if (S.party) return partyHtml();
    if (S.side === 'Months' && S.em) return monthHtml();
    if (S.side === 'Bills' && S.vb) return billPayHtml();
    const l = S.led; const q = S.q.trim().toLowerCase();
    const tabsHtml = head({ title: esc(L('led')) }) + subTabs([['Debtor', 'debtors'], ['Creditor', 'creditors'], ['Coll', 'coll'], ['Months', 'months'], D().me.bills ? ['Bills', 'bills2'] : null].filter(Boolean), S.side, 'data-side');
    if (S.side === 'Coll') return tabsHtml + collHtml(q);
    if (S.side === 'Months') return tabsHtml + monthsHtml();
    if (S.side === 'Bills') return tabsHtml + billsHtml();
    const tot = (l && l.totals) || {};
    const list = l ? l.rows.filter((r) => !q || String(r.p).toLowerCase().includes(q)).slice(0, 80) : null;
    return `${tabsHtml}
      ${l ? stats([{ label: L(S.side === 'Creditor' ? 'payable' : 'receivable'), q: M(tot.total || 0) }, { label: L('over60'), q: M(tot.o60 || 0), tone: 'bad' }, { label: L('o90'), q: M(tot.o90 || 0), tone: 'bad' }, { label: L('parties'), q: fmtNum(tot.parties || 0) }]) : ''}
      ${l && l.books_upto ? `<div class="sl-sec"><span>${esc(S.side === 'Creditor' ? L('payNote') : L('asOn'))} ${esc(S.side === 'Creditor' ? fmtMonth(l.books_upto, 'year') : fmtDate(l.as_on))}</span></div>` : ''}
      <input id="lq" class="sl-search" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${!list ? SK : list.length ? `<div class="sl-list">${list.map((r) => row({ name: esc(fmtName(r.p)), open: `data-pk="${esc(r.key)}"`, amt: M(r.total),
        chip: chips(r.o90 > 0 ? statusChip(`>90 ${M(r.o90)}`, 'red') : ''),
        sub: esc(dots(r.bills ? `${fmtNum(r.bills)} ${L('bills')}` : '', r.open ? `${L('openBills')} ${M(r.open)}` : '', r.oldest ? `${L('oldest')} ${fmtDate(r.oldest)}` : '',
          S.side !== 'Creditor' && r.balance != null ? `${L('balance')} ${M(r.balance)}` : '')) })).join('')}</div>` : EMPTY()}`;
  };
  /** every save: a server error never stays silent (one short line in the person's language) */
  const sv = async (fn, args, b) => { try { const r = await save(fn, args, b); return r || { ok: false, msg: L('err') }; } catch { return { ok: false, msg: L('err') }; } };
  const draw = () => {
    const d = D(); const ledOk = ['Super Admin', 'Admin', 'Manager'].includes(d.me.level);
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'ach' }) +
      navHtml([{ key: 'check', name: L('check'), ic: 'file', n: d.reports.filter((r) => state(r) === 'late').length }, { key: 'exp', name: L('exp'), ic: 'rupee' },
        { key: 'kar', name: L('kar'), ic: 'scissors' }, ledOk ? { key: 'led', name: L('led'), ic: 'list' } : null, d.me.rates ? { key: 'more', name: L('more'), ic: 'gear' } : null].filter(Boolean), S.tab) +
      `<main class="rh-enter ag acc sl">${!S.d ? SK
        : S.tab === 'exp' ? expHtml() : S.tab === 'kar' ? karHtml() : S.tab === 'led' ? ledHtml() : S.tab === 'more' ? moreHtml() : checkHtml()}</main>`;
    setTitle('Accounts', L({ check: 'check', exp: 'exp', kar: 'kar', led: 'led', more: 'more' }[S.tab] || 'check'));   // tab name in the person's language, not the key
    wireMenus(root, draw);
    root.querySelectorAll('.acc .dtabs > .on').forEach((b) => { b.parentElement.scrollLeft = Math.max(0, b.offsetLeft - 24); });   // the open sub-tab always in view on a phone
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const after = async (r) => { if (r && r.ok) { toast(r.msg); await load(); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#ach', () => goHome());
    on('[data-tab]', async (b) => { S.tab = b.dataset.tab; S.party = null; S.eform = false; S.kpay = ''; S.vb = ''; S.rform = false; S.tform = false; S.sopen = ''; draw();
      if (S.tab === 'kar') { try { S.kar = await karRpc(); } catch { } draw(); }
      if (S.tab === 'more') { try { S.more = await rpc(viewReal() ? 'ruh_acc_more' : 'ruh_acc_more_test'); } catch { } draw(); }
      if (S.tab === 'led' && !S.led) { try { S.led = await rpc('ruh_acc_ledgers', { p_side: S.side }); } catch { } draw(); } });
    on('.stats [data-go="late"]', () => { S.late = !S.late; draw(); });
    const af = root.querySelector('#af');
    if (af) af.onchange = async () => {
      S.files = await Promise.all((await expandFiles(Array.from(af.files || []))).map(async (f) => { const r = sortFile(f.name, D().reports) || sortFile(await fileWords(f), D().reports);
        return { f, name: f.name, size: f.size, rid: r ? r.id : '', period: filePeriod(f.name, D().period) }; }));
      draw(); };
    root.querySelectorAll('[data-fr]').forEach((s) => s.onchange = () => { S.files[+s.dataset.fr].rid = s.value; draw(); });
    on('[data-fsave]', async (b) => { b.disabled = true; let ok = 0; const bad = []; const user = D().me.user || (me && me.username);
      const bar = root.querySelector('#fprog') || b.insertAdjacentElement('afterend', Object.assign(document.createElement('div'), { id: 'fprog' }));
      for (const [i, f] of S.files.entries()) {
        bar.innerHTML = `<progress max="${S.files.length}" value="${i}" style="width:100%"></progress><small>${esc(L('sending'))} ${esc(ofTxt(i + 1, S.files.length))}</small>`;
        try {
          const rr = D().reports.find((x) => x.id === f.rid) || {}; let rep = false;
          if ((rr.test_last && rr.test_last.period === f.period) || (rr.last && rr.last.period === f.period)) { if (!await sure(`${L('replace')} ${f.name}`)) continue; rep = true; }
          const up = user && f.f ? await putFile('accounts-files', `${user}/${f.period}/${f.rid}-${safeName(f.name)}`, f.f) : { ok: false, msg: L('failed') };
          if (!up.ok) { bad.push(`${f.name}: ${up.msg}`); continue; }
          const p = { kind: 'upload', report_id: f.rid, file: f.name, size_kb: Math.round(f.size / 1024), period: f.period, file_path: up.path, replace: rep };
          let r = await sv('ruh_acc_save', { p }, null);
          if (r && r.code === 'EXISTS' && await sure(`${L('replace')} ${f.name}`)) r = await sv('ruh_acc_save', { p: { ...p, replace: true } }, null);
          if (r && r.ok) ok++; else if (!(r && r.code === 'EXISTS')) bad.push(`${f.name}: ${(r && r.msg) || L('failed')}`);
        } catch (e) { bad.push(`${f.name}: ${L('failed')}`); }
      }
      toast(`${ok} ${L('uploaded')}`, !!bad.length); S.files = []; S.bad = bad; await load(); draw(); });
    on('[data-et]', (b) => { S.etype = b.dataset.et; root.querySelectorAll('[data-et]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-eb]', (b) => { S.eby = b.dataset.eb; root.querySelectorAll('[data-eb]').forEach((x) => x.classList.toggle('on', x === b)); });
    const keep = () => ({ ed: val('ed'), ea: val('ea'), eto: val('eto'), ebill: val('ebill'), enote: val('enote') });
    const putBack = (k) => Object.keys(k).forEach((id) => { const el = root.querySelector('#' + id); if (el && k[id]) el.value = k[id]; });
    on('[data-ephoto]', async () => { const k = keep(); const raw = await pickPhoto(false); if (!raw) return; const c = await cropPhoto(raw); if (c) { S.ephoto = c; S.epath = ''; } draw(); putBack(k); });
    on('[data-eview]', () => lightbox(S.ephoto));
    on('[data-esave]', async (b) => { let path = '';
      if (!S.ephoto) return toast(L('needPhoto'), true);
      if (S.esaving) return;                     // one save at a time: a double tap does nothing (lock before the photo upload)
      S.esaving = true; b.disabled = true; b.setAttribute('aria-busy', 'true');
      try { await expSave(b); } finally { S.esaving = false; if (b.isConnected) { b.disabled = false; b.removeAttribute('aria-busy'); } } });
    const expSave = async (b) => { let path = '';
      if (S.ephoto && !S.epath) { const up = await putFile('accounts-files', `${D().me.user || (me && me.username)}/${String(val('ed') || D().today).slice(0, 7)}/bill-${Date.now()}.jpg`, dataUrlBlob(S.ephoto));
        if (!up.ok) return toast(up.msg || L('failed'), true); S.epath = up.path; }
      path = S.epath || '';
      if (await after(await sv('ruh_acc_save', { p: { kind: 'expense', date: val('ed'), amount: val('ea'), type: S.etype || '', paid_by: S.eby || '', paid_to: val('eto'), bill: val('ebill'), note: val('enote'), photo_path: path } }, b))) { S.etype = ''; S.eby = ''; S.ephoto = ''; S.epath = ''; S.eform = false; draw(); } };
    on('[data-fopen]', async (b) => { const u = await signedUrl('accounts-files', b.dataset.fopen); if (u) window.open(u, '_blank', 'noopener'); else toast(L('failed'), true); });
    on('[data-ph]', async (b) => { try { const ph = await rpc('ruh_acc_photo', { p_id: b.dataset.ph });
      const u = /^sb:/.test(ph || '') ? await signedUrl('accounts-files', ph.slice(3)) : ph; if (u) lightbox(u); else toast(L('failed'), true); } catch { } });
    const row2 = (k, v) => `<tr><td>${esc(k)}</td><td style="text-align:right">${v}</td></tr>`;
    const paper = (title, rows, who) => printPaper(title, `<table style="width:100%;border-collapse:collapse">${rows.filter(Boolean).join('')}</table>
      <p style="margin-top:40px;display:flex;justify-content:space-between"><span>${esc(L('sign'))}: ${esc(who || '')}</span><span>${esc(L('sign'))}: Ruh</span></p>`);
    on('[data-eprint]', (b) => { const e = D().expenses.find((x) => String(x.id) === b.dataset.eprint); if (!e) return;
      paper(`${L('expSlip')} · ${e.id}`, [row2(L('date'), esc(fmtDate(e.date))), row2(L('type'), esc(e.type || '')), row2(L('amount'), `<b>${M(e.amount)}</b>`), row2(L('paidBy'), esc(e.by || '')),
        e.to ? row2(L('paidTo'), esc(e.to)) : '', e.bill ? row2(L('bill'), esc(e.bill)) : '', e.note ? row2(L('note'), esc(e.note)) : ''], e.to); });
    on('[data-kprint]', (b) => { const x = (S.kar || []).find((y) => y.k === b.dataset.kprint); if (!x) return;
      paper(`${L('karSlip')} · ${fmtName(x.k)}`, [row2(L('pcs'), fmtNum(x.pcs)), row2(L('earned'), M(x.earned || 0)), x.old ? row2(L('old'), M(x.old)) : '', row2(L('paid'), M(x.paid || 0)),
        x.adv ? row2(L('adv'), M(x.adv)) : '', row2(L('bal'), `<b>${M(x.balance || 0)}</b>`)], fmtName(x.k)); });
    on('[data-sprint]', (b) => { const m = realMore(S.more) || {}; const month = S.month || D().period; const st = (m.staff || []).find((y) => y.id === b.dataset.sprint);
      const r = (m.salary || []).find((y) => y.staff === b.dataset.sprint && y.month === month); if (!st || !r) return;
      paper(`${L('salSlip')} · ${fmtName(st.name)} · ${fmtMonth(month, 'year')}`, [row2(L('monthly'), M(st.salary)), row2(L('dPresent'), fmtNum(r.days)), r.extra ? row2(L('extra'), M(r.extra)) : '',
        r.ded ? row2(L('ded'), M(r.ded)) : '', r.adv ? row2(L('advCut'), M(r.adv)) : '', row2(L('net'), `<b>${M(r.net)}</b>`), r.paid ? row2(L('markPaid'), '✓') : ''], fmtName(st.name)); });
    on('[data-vb]', (b) => { S.vb = S.vb === b.dataset.vb ? '' : b.dataset.vb; S.vby = ''; draw(); });
    on('[data-vby]', (b) => { S.vby = b.dataset.vby; root.querySelectorAll('[data-vby]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-vsave]', async (b) => { const r = await sv('ruh_acc_save', { p: { kind: 'vb_paid', bill_id: S.vb, paid_by: S.vby || '', date: val('vd'), ref: val('vr') } }, b);
      if (r && r.ok) { toast(r.msg); S.vb = ''; try { S.bills = await rpc('ruh_acc_bills'); } catch { } draw(); } else toast((r && r.msg) || 'Error', true); });
    on('[data-vf]', async (b) => { try { const f = await rpc('ruh_acc_vfile', { p_id: b.dataset.vf }); if (!f || !f.data) return;
      if (/^image\//.test(f.type || '') || /^data:image/.test(f.data)) lightbox(f.data); else window.open(URL.createObjectURL(await (await fetch(f.data)).blob()), '_blank', 'noopener'); } catch { } });
    on('[data-kp]', (b) => { S.kpay = S.kpay === b.dataset.kp ? '' : b.dataset.kp; S.kkind = 'Payment'; draw();
      const f = root.querySelector('#kform'); if (f) { f.scrollIntoView({ block: 'center' }); const a = f.querySelector('#ka'); if (a) a.focus({ preventScroll: true }); } });
    on('[data-kk]', (b) => { S.kkind = b.dataset.kk; root.querySelectorAll('[data-kk]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-ksave]', async (b) => { const r = await sv('ruh_acc_save', { p: { kind: 'karigar_pay', karigar: S.kpay, kind2: S.kkind, amount: val('ka') } }, b);
      if (r && r.ok) { toast(r.msg); S.kpay = ''; try { S.kar = await karRpc(); } catch { } draw(); } else toast((r && r.msg) || 'Error', true); });
    const moreSave = async (p, b) => { const r = await sv('ruh_acc_more_save', { p }, b); if (r && r.ok) { toast(r.msg); S.rform = false; S.tform = false; try { S.more = await rpc(viewReal() ? 'ruh_acc_more' : 'ruh_acc_more_test'); } catch { } draw(); } else toast((r && r.msg) || 'Error', true); };
    on('[data-msub]', (b) => { S.msub = b.dataset.msub; S.rform = false; S.tform = false; S.sopen = ''; draw(); });
    // look only: open / close the form screens (one job per screen)
    const ui = (sel, f) => on(sel, (b) => { f(b); draw(); window.scrollTo(0, 0); const i = root.querySelector('.sl-card input:not([type=date]):not([type=month])'); if (i && !('ontouchstart' in window)) i.focus({ preventScroll: true }); });
    ui('[data-enew]', () => { S.eform = true; }); ui('[data-eclose]', () => { S.eform = false; });
    ui('[data-kclose]', () => { S.kpay = ''; }); ui('[data-vclose]', () => { S.vb = ''; });
    ui('[data-rnew]', () => { S.rform = true; }); ui('[data-rclose]', () => { S.rform = false; });
    ui('[data-tnew]', () => { S.tform = true; }); ui('[data-tclose]', () => { S.tform = false; });
    ui('[data-sopen]', (b) => { S.sopen = b.dataset.sopen; }); ui('[data-sclose]', () => { S.sopen = ''; });
    on('[data-rsave]', (b) => moreSave({ kind: 'rate', stage: val('rs'), design: val('rd'), rate: val('rr') }, b));
    on('[data-rqs]', (b) => { const x = ((realMore(S.more) || {}).missing || [])[+b.dataset.rqs]; const v = (root.querySelector(`[data-rq="${b.dataset.rqs}"]`) || {}).value || '';
      if (x) moreSave({ kind: 'rate', stage: x.stage, design: '', rate: v }, b); });
    on('[data-tadd]', (b) => moreSave({ kind: 'staff', name: val('tn'), salary: val('ts') }, b));
    on('[data-ssave]', (b) => { const id = b.dataset.ssave; const g = (a) => (root.querySelector(`[data-${a}="${id}"]`) || {}).value || '';
      moreSave({ kind: 'salary', month: S.month || D().period, staff: id, name: b.dataset.sn, days: g('sd'), extra: g('se'), ded: g('sx'), adv: g('sa') }, b); });
    on('[data-spaid]', (b) => moreSave({ kind: 'paid', id: b.dataset.spaid }, b));
    const sm = root.querySelector('#sm'); if (sm) sm.onchange = () => { S.month = sm.value; draw(); };
    on('[data-side]', async (b) => { S.side = b.dataset.side; S.q = ''; S.party = null; S.em = '';
      if (S.side === 'Coll') { draw(); try { S.coll = await rpc('ruh_acc_collect'); } catch { } return draw(); }
      if (S.side === 'Months') { draw(); try { S.erp = await rpc('ruh_acc_erp', { p_view: 'months' }); } catch { } return draw(); }
      if (S.side === 'Bills') { draw(); try { S.bills = await rpc('ruh_acc_bills'); } catch { } return draw(); }
      S.led = null; draw(); try { S.led = await rpc('ruh_acc_ledgers', { p_side: S.side }); } catch { } draw(); });
    on('[data-ck]', async (b) => { const r = (S.coll.rows || []).find((x) => x.key === b.dataset.ck); S.party = { key: r.key, p: r.p }; S.pdata = null; draw();
      try { S.pdata = await rpc('ruh_acc_party', { p_side: 'Debtor', p_key: r.key }); } catch { } draw(); });
    const eload = async () => { S.elist = null; draw(); try { S.elist = await rpc('ruh_acc_erp', { p_view: S.ev, p_month: S.em }); } catch { S.elist = []; } draw(); };
    on('[data-em]', (b) => { S.em = b.dataset.em; S.ev = 'sales'; eload(); });
    on('[data-ev]', (b) => { S.ev = b.dataset.ev; eload(); });
    on('[data-eback]', () => { S.em = ''; draw(); });
    on('[data-pk]', async (b) => { S.party = { ...(S.led.rows || []).find((r) => r.key === b.dataset.pk), side: S.side }; S.pdata = null; S.lg = null; draw();
      loadLedger(); try { S.pdata = await rpc('ruh_acc_party', { p_side: S.side, p_key: S.party.key }); } catch { } draw(); });
    root.querySelectorAll('#lf, #lt').forEach((x) => { x.onchange = () => loadLedger(); });
    on('[data-lpdf]', () => { const g = S.lg; if (!g) return; const rows = ledgerRows();
      printPaper(`${L('ledger')} · ${fmtName(g.p || S.party.p)} · ${fmtDate(g.from)} – ${fmtDate(g.to)}`, `<table style="width:100%;border-collapse:collapse;font-size:12px">${rows.map((r) =>
        `<tr>${r.map((c, i) => `<td style="padding:3px 6px;border-bottom:1px solid #eee;${i >= r.length - 3 && typeof c === 'number' ? 'text-align:right' : ''}">${esc(typeof c === 'number' ? fmtNum(c) : String(c ?? ''))}</td>`).join('')}</tr>`).join('')}</table>
        <p style="font-size:12px">${esc(L('closingX'))}: ${esc(bal(g.books_balance))}</p>`); });
    on('[data-lxls]', () => { const g = S.lg; if (!g) return; const csv = [['Ruh — ' + L('ledger'), g.p || S.party.p, g.from + ' to ' + g.to], [], ...ledgerRows(), [], [L('closingX'), '', '', '', Math.round(g.books_balance || 0)]]
        .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = `Ruh ledger ${String(g.p || S.party.p).replace(/[^\w -]/g, '')}.csv`; a.click(); });
    on('[data-back]', () => { S.party = null; draw(); });
    const lq = root.querySelector('#lq');
    if (lq) lq.oninput = () => { S.q = lq.value; draw(); const n = root.querySelector('#lq'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const load = async () => { try { S.d = await rpc(viewReal() ? 'ruh_acc_home' : 'ruh_acc_home_test'); LS.put('ruh.acc', S.d); } catch { } if (!typing() && !S.files.length && !formOpen()) draw(); };
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#ach')) return clearInterval(timer); if (!typing() && !S.files.length && !formOpen()) load(); }, 30000);
}
