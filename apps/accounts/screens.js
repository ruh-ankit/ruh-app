// Accounts (rulebook "Rulebook – Accounts"; server build 30 Nov 2026 night, Ankit 21:07: read-only Expand views first, uploads next).
// Checklist (one upload box, one card per report with Where to find + Show me) · Expenses · Karigar pay · Ledgers (Expand, read-only).
// Parallel run = TEST: the upload box sorts each file (report + period) on the phone and records a TEST line; the real file still
// goes in through the Google Accounts app (the server cannot write into the Ruh Reports folder).
import { softly, softSet } from '../../shared/soft.js';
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
import { readAny } from '../../shared/smart_read.js';
import { pickReport, expandKind } from '../../shared/expand_read.js';
import { readRaw, RAW } from '../../shared/expand_raw.js';
import { ERP_W, ERP_CSS, erpCoverHtml, erpResultHtml } from './erp_in.js';
import { parseStockValuation } from './stock_valuation.js';
import { parseGroupBalances } from './group_balances.js';
import { parseGst, gstKind } from './gst_files.js';

// Expand Stock Valuation -> closing stock per SKU on the master (core.skus). Auto-detected on upload, like the book reports.
async function accLoadStock(file) {
  const rd = await readAny(file); if (!rd || !rd.ok) return { loaded: false };
  const sv = parseStockValuation(rd.tables); if (!sv || !sv.rows.length) return { loaded: false };
  let upd = 0, cr = 0; const n = Math.ceil(sv.rows.length / 2000);
  for (let c = 0; c < n; c++) {
    let r = null;
    for (let k = 0; k < 3; k++) { try { r = await rpc('ruh_sku_stock_load', { p: { asof: sv.asof || undefined, rows: sv.rows.slice(c * 2000, c * 2000 + 2000) } }); if (r) break; } catch (e) { } await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); }
    if (!r || r.ok === false) return { loaded: upd + cr > 0, updated: upd, created: cr, partial: true };
    upd += r.updated || 0; cr += r.created || 0;
  }
  return { loaded: true, updated: upd, created: cr };
}

// Expand Group Balances (Sundry Debtors / Creditors): closing balance of every party with its agent group and sub-group -> erp.party_balances (25 Dec 2026).
// A snapshot for its "to" date; it changes no ledger, no Collections figure and no party record.
async function accLoadBalances(file, name) {
  const rd = await readAny(file); if (!rd || !rd.ok) return { loaded: false };
  const gb = parseGroupBalances(rd.tables); if (!gb || !gb.rows.length || !gb.asof) return { loaded: false };
  const id = 'AGB' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), n = Math.ceil(gb.rows.length / 2000); let r = null;
  for (let c = 0; c < n; c++) { r = null;
    for (let k = 0; k < 3 && !r; k++) { try { r = await rpc('ruh_group_balances_load', { p: { id, group: gb.group, asof: gb.asof, from: gb.from || undefined, file: name, rows: gb.rows.slice(c * 2000, c * 2000 + 2000), last: c === n - 1 } }); } catch (e) { } if (!r) await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); }
    if (!r || r.ok === false) return { loaded: false, partial: c > 0 }; }
  return { loaded: true, group: gb.group, ...(r || {}) };
}

// Expand reports with no place in the books (orders, POs, GRNs, masters, stock listing, audit): kept in erp.x_rows via ruh_expand_load.
// A dated file replaces its own period; a master or stock file replaces the whole report. Rows gone from the ERP are archived by the server.
async function accLoadRaw(pk, rd, name) {
  let pr = null; for (const t of rd.tables || []) { const x = readRaw(pk.expand, t.rows || []); if (x && (!pr || x.rows.length > pr.rows.length)) pr = x; }
  if (!pr || !pr.rows.length) return { loaded: false, why: 'fail', report: 'held', expand: pk.expand };
  const id = 'AXL' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), n = Math.ceil(pr.rows.length / 2000); let r = null;
  for (let c = 0; c < n; c++) { r = null;
    for (let k = 0; k < 3 && !r; k++) { try { r = await rpc('ruh_expand_load', { p: { id, report: String(pk.expand), file: name, from: pr.from || undefined, to: pr.to || undefined, rows: pr.rows.slice(c * 2000, c * 2000 + 2000), last: c === n - 1 } }); } catch (e) { } if (!r) await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); }
    if (!r || r.ok === false) return { loaded: false, report: 'held', expand: pk.expand, partial: c > 0 }; }
  return { loaded: true, report: 'held', expand: pk.expand, ...(r || {}) };
}

// Reports whose numbers go INTO the books (same engine as Business Analysis).
// The file is read on the phone, the report is recognised from its own columns,
// then loaded via ruh_acc_load (gated on the Accounts "upload" right, not BA).
const isSheet = (n) => /\.(xlsx?|csv)$/i.test(String(n || ''));
const BOOK_REPORTS = new Set(['sales', 'returns', 'purchase', 'expense', 'debtors', 'creditors', 'bank', 'debtorsLedger', 'creditorsLedger', 'books', 'stockAge', 'salary', 'ads', 'market']);
// Expand's GST registers (GSTR Domestic Sales, Sales Return, GSTR-2 Purchase, Debit Note): read by gst_files.js into erp.gst_lines via ruh_gst_load (25 Dec 2026).
// They are a GST register BESIDE the books: never sent to ruh_acc_load (read as ordinary reports they blank rate / discount, or add wrong-dated rows with no bill number).
async function accLoadGst(rd, name) {
  const g = parseGst(rd.tables); if (!g || !g.rows.length) return { loaded: false, why: 'gst' };
  const id = 'AGS' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), n = Math.ceil(g.rows.length / 2000); let r = null;
  for (let c = 0; c < n; c++) { r = null;
    for (let k = 0; k < 3 && !r; k++) { try { r = await rpc('ruh_gst_load', { p: { id, kind: g.kind, file: name, from: g.from, to: g.to, rows: g.rows.slice(c * 2000, c * 2000 + 2000), last: c === n - 1 } }); } catch (e) { } if (!r) await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); }
    if (!r || r.ok === false) return { loaded: false, why: 'gst', partial: c > 0 }; }
  return { loaded: true, report: `${L('gst_' + g.kind)} · ${fmtDate(g.from)} – ${fmtDate(g.to)}`, new: r.new || 0, again: r.changed || 0, archived: r.archived || 0 };
}
async function accLoadToBooks(file, name) {
  if (file && file.size > 60 * 1048576) return { loaded: false, why: 'big' };   // a 284 MB stock file with photos would freeze the phone
  const rd = await readAny(file); if (!rd || !rd.ok) return { loaded: false, why: 'fail', need: rd && rd.need };
  if (gstKind(rd.tables)) return accLoadGst(rd, name);
  const pk = pickReport(name, rd.tables); if (pk && (pk.report === 'held' || pk.report === 'contacts') && RAW[pk.expand]) return accLoadRaw(pk, rd, name);
  if (!pk || !pk.parsed || !BOOK_REPORTS.has(pk.report)) return { loaded: false, report: pk && pk.report };
  const type = rd.type, pr = pk.parsed;
  const send = async (p) => { for (let k = 0; k < 3; k++) { try { const r = await rpc('ruh_acc_load', { p }); if (r) return r; } catch (e) { } await new Promise((ok) => setTimeout(ok, 1500 * (k + 1))); } return null; };
  const newId = () => 'ACL' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const main = pr.rows || [], id = newId(), n = Math.max(1, Math.ceil(main.length / 2000)), ds = main.map((r) => r.date || r.paid_date || r.as_on || '').filter(Boolean).sort(); let r = null;
  for (let c = 0; c < n; c++) { r = await send({ id, report: pk.report, file: name, type, n: main.length, head: (pr.head || []).filter(Boolean).slice(0, 60), chunk: c, rows: main.slice(c * 2000, c * 2000 + 2000), last: c === n - 1, skipped: pr.skipped || 0, as_on: pr.asOn || undefined, from: ds[0], to: ds[ds.length - 1] });
    if (!r || r.ok === false) return { loaded: false, report: pk.report, msg: r && (r.msg || r.msg_hi) }; }
  if (pr.also && pr.also.rows && pr.also.rows.length) { const id2 = newId(), rw = pr.also.rows, n2 = Math.ceil(rw.length / 2000), d2 = rw.map((x) => x.date).filter(Boolean).sort();
    for (let c = 0; c < n2; c++) { const r2 = await send({ id: id2, report: pr.also.report, file: name, type, n: rw.length, head: [], chunk: c, rows: rw.slice(c * 2000, c * 2000 + 2000), last: c === n2 - 1, skipped: 0, from: d2[0], to: d2[d2.length - 1] });
      if (!r2 || r2.ok === false) return { loaded: false, report: pk.report }; } }
  if (pk.expand && RAW[pk.expand]) { try { await accLoadRaw(pk, rd, name); } catch (e) { } }   // the same file, every useful column, kept beside the books
  return { loaded: true, report: pk.report, expand: pk.expand, ...(r || {}) };
}
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Accounts', check: 'Checklist', exp: 'Expenses', kar: 'Karigar pay', led: 'Ledgers', bg: 'Bills and GST', upAll: 'Upload all files', of: 'of', uploaded: 'Uploaded', intoBooks: 'into the books', balMap: 'newly mapped to agents', balNoAg: 'with no agent', balDiff: 'under another agent', balOut: 'not in party list', gst_sales: 'GST sales register', gst_return: 'GST sales returns', gst_purchase: 'GST purchases', gst_debit: 'GST debit notes', balRes: 'Party balances · saved with agent groups', stockRes: 'Stock valuation · SKU stock updated', intoStock: 'into stock',
    gExpand: 'From Expand ERP', gOnline: 'Online marketplaces', gUni: 'Unicommerce (Uniware)', gBank: 'Bank', gMonthly: 'Monthly', gOther: 'Other',
    kBooks: 'Books', kOnline: 'Online', kFile: 'File',
    done: 'Uploaded', late: 'Late', wait: 'Waiting', read: 'Read by Business Analysis', rows: 'rows', where: 'Where to find', show: 'Show me', which: 'Which report is this?',
    save: 'Save', saveAll: 'Save all', notSure: 'Not sure', date: 'Date', type: 'Type', amount: 'Amount ₹', paidBy: 'Paid by', paidTo: 'Paid to', bill: 'Bill no.',
    note: 'Note', add: 'Add expense', pcs: 'pcs', earned: 'Earned', paid: 'Paid', adv: 'Advance', old: 'Old due', bal: 'Balance', noRate: 'rate not set',
    pay: 'Payment', debtors: 'Customers', creditors: 'Vendors', due: 'Due', bills: 'Open bills', pays: 'Payments', back: 'Back', none: 'Nothing here', days: 'days',
    search: 'Search', test: 'TEST', dueBy: 'Due by', more: 'Rates & salary', rates: 'Rates', salary: 'Salary', stage: 'Stage', design: 'Design (blank = all)', rate: 'Rate ₹',
    staff: 'Staff', name: 'Name', monthly: 'Monthly salary ₹', month: 'Month', dPresent: 'Days present', extra: 'Extra ₹', ded: 'Deduction ₹', advCut: 'Advance cut ₹', net: 'Net', markPaid: 'Paid', addStaff: 'Add staff', h1: 'Tap the box, pick the files. The app finds the report and month.',
    h2: 'During the test, also upload the real file in the Google Accounts app.', coll: 'Collection', months: 'Monthly', o90: 'Over 90 days', oldest: 'Oldest bill',
    lastPay: 'Last payment', noPay: 'No payment', parties: 'Parties', sales: 'Sales', ret: 'Returns', got: 'Received', paidOut: 'Paid', asOn: 'As on', vouchers: 'bills', photo: 'Bill photo', photoOn: 'Photo added', print: 'Print', bills2: 'Bills to pay', ready: 'Ready to pay',
    paidOn: 'Paid', markPay: 'Mark paid', ref: 'Ref. no.', vdocs: 'Vendor invoices', supplier: 'Supplier', slip: 'Slip', karSlip: 'Karigar pay',
    salSlip: 'Salary slip', expSlip: 'Expense', sign: 'Signature', diff: 'Difference', view: 'View', replace: 'Replace old file?', sending: 'Uploading', failed: 'Not uploaded', open: 'Open', noRates: 'No rates set yet', addRates: 'Add rates', poCheck: 'Waiting for PO check', setRates: 'Set rates', wWait: 'Waiting', wApp: 'Approve', wRej: 'Reject', wRejd: 'Rejected', wToApp: 'Waiting for approval', wSpent: 'Spent this month', wMonth: 'This month', wMine: 'Mine', wAll: 'All', wFix: 'Report mistake', wChange: 'Change', wWhat: 'What is wrong?', wNew: 'Correct value', wWhy: 'Why?', wSend: 'Send', wReqs: 'Requests', wWd: 'Withdraw', wArc: 'Archive', wOther: 'Other', wToPayK: 'To pay karigars', wPcsM: 'Pieces this month', wMissPcs: 'Rate missing (pcs)', wOff: 'Switch off', wOn: 'Switch on', wIsOff: 'Off', wPhone: 'Phone', wHist: 'Upload history', wSetup: 'Reports', wFreq: 'How often', wFor: 'Used by app', wDue: 'Due day (1–28)', wOwner: 'Uploads it (username)', wMatch: 'Words in the file', wMust: 'Columns it must have', wWhere: 'Where to find', wSteps: 'Steps, one per line', wPics: 'Picture IDs, one per line', wAddRep: 'Add report', wAlready: 'Salary for this month is already made', wRepName: 'Report name', wPend: 'Pending', wApd: 'Approved', wWdn: 'Withdrawn', wReplaced: 'Replaced', wDaily: 'Daily', wWeekly: 'Weekly', w15: 'Every 15 days', wMonthly: 'Monthly', pdf: 'PDF', excel: 'Excel', from: 'From', to: 'To', opening: 'Opening', closingX: 'Balance (Expand)', openBills: 'Open bills', ledgerM: 'Ledger (Expand)', entries: 'Bills & payments', diffNote: 'Not in the bill-to-payment file', balance: 'Balance', payable: 'Payable', receivable: 'Receivable', over60: 'Over 60 days', payNote: 'From the Expand ledger, up to', ledger: 'Ledger', karigars: 'karigars', allDesigns: 'All designs', err: 'Not saved. Try again.', needPhoto: 'Add the bill photo', dDays: 'Days', dExtra: 'Extra ₹', dDed: 'Cut ₹', dAdv: 'Advance ₹', c3Title: 'Every 3 days — keep balances correct', c3Fresh: 'Balances match Expand', c3Do: 'Update now', c3Next: 'Next by', c3Old: 'over 3 days old', c3Today: 'today', c3Yday: 'yesterday', c3Ago: 'days ago', c3Never: 'Not uploaded', c3Up: 'Upload these now', c3Week: 'Also once a week: Contact register', c3Cust: 'Customer dues', c3Vend: 'Vendor dues', c3Ledger: 'Ledger (balances)', c3CustPay: 'Customer bill → receipt', c3VendPay: 'Vendor bill → payment' },
  hi: { title: 'अकाउंट्स', check: 'चेकलिस्ट', exp: 'खर्च', kar: 'कारीगर भुगतान', led: 'खाते', bg: 'बिल और GST', upAll: 'सारी फ़ाइलें अपलोड', of: 'में से', uploaded: 'अपलोड', intoBooks: 'किताबों में', balMap: 'नए एजेंट से जुड़े', balNoAg: 'बिना एजेंट', balDiff: 'दूसरे एजेंट के नीचे', balOut: 'पार्टी सूची में नहीं', gst_sales: 'GST बिक्री रजिस्टर', gst_return: 'GST बिक्री वापसी', gst_purchase: 'GST खरीद', gst_debit: 'GST डेबिट नोट', balRes: 'पार्टी बैलेंस · एजेंट ग्रुप के साथ सेव हुआ', stockRes: 'स्टॉक वैल्यूएशन · SKU स्टॉक अपडेट हुआ', intoStock: 'स्टॉक में',
    gExpand: 'Expand ERP से', gOnline: 'ऑनलाइन मार्केटप्लेस', gUni: 'Unicommerce (Uniware)', gBank: 'बैंक', gMonthly: 'हर महीने', gOther: 'अन्य',
    kBooks: 'किताबें', kOnline: 'ऑनलाइन', kFile: 'फ़ाइल',
    done: 'अपलोड हुआ', late: 'देर', wait: 'बाकी', read: 'बिज़नेस एनालिसिस ने पढ़ा', rows: 'लाइन', where: 'कहाँ मिलेगी', show: 'दिखाएँ', which: 'यह कौन सी रिपोर्ट है?',
    save: 'सेव', saveAll: 'सब सेव', notSure: 'पता नहीं', date: 'तारीख', type: 'प्रकार', amount: 'रकम ₹', paidBy: 'किसने दिया', paidTo: 'किसको', bill: 'बिल नं.',
    note: 'नोट', add: 'खर्च जोड़ें', pcs: 'पीस', earned: 'कमाई', paid: 'दिया', adv: 'एडवांस', old: 'पुराना बाकी', bal: 'बाकी', noRate: 'रेट नहीं',
    pay: 'भुगतान', debtors: 'ग्राहक', creditors: 'वेंडर', due: 'बाकी', bills: 'खुले बिल', pays: 'भुगतान', back: 'वापस', none: 'कुछ नहीं', days: 'दिन',
    search: 'खोजें', test: 'TEST', dueBy: 'आख़िरी तारीख', more: 'रेट और वेतन', rates: 'रेट', salary: 'वेतन', stage: 'स्टेज', design: 'डिज़ाइन (खाली = सभी)', rate: 'रेट ₹',
    staff: 'स्टाफ़', name: 'नाम', monthly: 'मासिक वेतन ₹', month: 'महीना', dPresent: 'हाज़िर दिन', extra: 'अतिरिक्त ₹', ded: 'कटौती ₹', advCut: 'एडवांस कटौती ₹', net: 'कुल', markPaid: 'दिया', addStaff: 'स्टाफ़ जोड़ें', h1: 'डिब्बा छुएँ, फ़ाइलें चुनें। ऐप रिपोर्ट और महीना पहचानता है।',
    h2: 'टेस्ट के दौरान असली फ़ाइल Google अकाउंट्स ऐप में भी डालें।', coll: 'वसूली', months: 'महीनेवार', o90: '90 दिन से ऊपर', oldest: 'सबसे पुराना बिल',
    lastPay: 'आख़िरी भुगतान', noPay: 'कोई भुगतान नहीं', parties: 'पार्टी', sales: 'बिक्री', ret: 'वापसी', got: 'मिला', paidOut: 'दिया', asOn: 'तारीख', vouchers: 'बिल', photo: 'बिल फोटो', photoOn: 'फोटो लगी', print: 'प्रिंट', bills2: 'देने वाले बिल', ready: 'देने को तैयार',
    paidOn: 'दिया', markPay: 'दिया लिखें', ref: 'रेफ़ नं.', vdocs: 'वेंडर बिल', supplier: 'सप्लायर', slip: 'पर्ची', karSlip: 'कारीगर भुगतान',
    salSlip: 'वेतन पर्ची', expSlip: 'खर्च', sign: 'हस्ताक्षर', diff: 'फ़र्क', view: 'देखें', replace: 'पुरानी फ़ाइल बदलें?', sending: 'अपलोड हो रहा है', failed: 'अपलोड नहीं हुआ', open: 'खोलें', noRates: 'अभी कोई रेट नहीं', addRates: 'रेट डालें', poCheck: 'PO जाँच बाकी', setRates: 'रेट डालें', wWait: 'मंज़ूरी बाकी', wApp: 'मंज़ूर करें', wRej: 'नामंज़ूर करें', wRejd: 'नामंज़ूर', wToApp: 'मंज़ूरी बाकी', wSpent: 'इस महीने खर्च', wMonth: 'इस महीने', wMine: 'मेरे', wAll: 'सभी', wFix: 'गलती बताएँ', wChange: 'बदलें', wWhat: 'क्या गलत है?', wNew: 'सही जानकारी', wWhy: 'क्यों?', wSend: 'भेजें', wReqs: 'अनुरोध', wWd: 'वापस लें', wArc: 'आर्काइव', wOther: 'और कुछ', wToPayK: 'कारीगरों को देना है', wPcsM: 'इस महीने के पीस', wMissPcs: 'रेट नहीं (पीस)', wOff: 'बंद करें', wOn: 'चालू करें', wIsOff: 'बंद', wPhone: 'फ़ोन', wHist: 'अपलोड का रिकॉर्ड', wSetup: 'रिपोर्ट', wFreq: 'कितनी बार', wFor: 'किस ऐप में', wDue: 'कब तक (1–28)', wOwner: 'कौन अपलोड करता है', wMatch: 'फ़ाइल के शब्द', wMust: 'ज़रूरी कॉलम', wWhere: 'कहाँ मिलेगी', wSteps: 'कदम, हर लाइन में एक', wPics: 'तस्वीर ID, हर लाइन में एक', wAddRep: 'रिपोर्ट जोड़ें', wAlready: 'इस महीने का वेतन पहले ही बन चुका है', wRepName: 'रिपोर्ट का नाम', wPend: 'बाकी', wApd: 'मंज़ूर', wWdn: 'वापस लिया', wReplaced: 'बदली गई', wDaily: 'रोज़', wWeekly: 'हर हफ़्ते', w15: 'हर 15 दिन', wMonthly: 'हर महीने', pdf: 'PDF', excel: 'Excel', from: 'से', to: 'तक', opening: 'शुरुआती', closingX: 'बाकी (Expand)', openBills: 'खुले बिल', ledgerM: 'खाता (Expand)', entries: 'बिल और भुगतान', diffNote: 'बिल-से-भुगतान फ़ाइल में नहीं', balance: 'बाकी', payable: 'देना है', receivable: 'लेना है', over60: '60 दिन से ऊपर', payNote: 'Expand खाते से, तक', ledger: 'खाता', karigars: 'कारीगर', allDesigns: 'सभी डिज़ाइन', err: 'सेव नहीं हुआ, फिर करें।', needPhoto: 'बिल की फोटो लगाएँ', dDays: 'दिन', dExtra: 'अतिरिक्त ₹', dDed: 'कटौती ₹', dAdv: 'एडवांस ₹', c3Title: 'हर 3 दिन — बकाया सही रखें', c3Fresh: 'बकाया Expand से मिलते हैं', c3Do: 'अभी अपडेट करें', c3Next: 'अगली बार', c3Old: '3 दिन से पुरानी', c3Today: 'आज', c3Yday: 'कल', c3Ago: 'दिन पहले', c3Never: 'अपलोड नहीं', c3Up: 'अभी ये अपलोड करें', c3Week: 'हफ़्ते में एक बार: Contact register', c3Cust: 'ग्राहक बकाया', c3Vend: 'वेंडर बकाया', c3Ledger: 'खाता (बैलेंस)', c3CustPay: 'ग्राहक बिल → रसीद', c3VendPay: 'वेंडर बिल → भुगतान' },
  bn: { title: 'অ্যাকাউন্টস', check: 'চেকলিস্ট', exp: 'খরচ', kar: 'কারিগর পেমেন্ট', led: 'খাতা', bg: 'বিল ও GST', upAll: 'সব ফাইল আপলোড', of: 'এর মধ্যে', uploaded: 'আপলোড', intoBooks: 'বইয়ে', balMap: 'নতুন এজেন্টের সাথে যুক্ত', balNoAg: 'এজেন্ট ছাড়া', balDiff: 'অন্য এজেন্টের অধীনে', balOut: 'পার্টি তালিকায় নেই', gst_sales: 'GST বিক্রি রেজিস্টার', gst_return: 'GST বিক্রি ফেরত', gst_purchase: 'GST ক্রয়', gst_debit: 'GST ডেবিট নোট', balRes: 'পার্টির বাকি · এজেন্ট দল সহ সেভ হয়েছে', stockRes: 'স্টক ভ্যালুয়েশন · SKU স্টক আপডেট হয়েছে', intoStock: 'স্টকে',
    gExpand: 'Expand ERP থেকে', gOnline: 'অনলাইন মার্কেটপ্লেস', gUni: 'Unicommerce (Uniware)', gBank: 'ব্যাংক', gMonthly: 'প্রতি মাসে', gOther: 'অন্যান্য',
    kBooks: 'বই', kOnline: 'অনলাইন', kFile: 'ফাইল',
    done: 'আপলোড হয়েছে', late: 'দেরি', wait: 'বাকি', read: 'বিজনেস অ্যানালিসিস পড়েছে', rows: 'লাইন', where: 'কোথায় পাবেন', show: 'দেখান', which: 'এটা কোন রিপোর্ট?',
    save: 'সেভ', saveAll: 'সব সেভ', notSure: 'জানি না', date: 'তারিখ', type: 'ধরন', amount: 'টাকা ₹', paidBy: 'কে দিল', paidTo: 'কাকে', bill: 'বিল নং',
    note: 'নোট', add: 'খরচ যোগ', pcs: 'পিস', earned: 'আয়', paid: 'দেওয়া', adv: 'অ্যাডভান্স', old: 'পুরনো বাকি', bal: 'বাকি', noRate: 'রেট নেই',
    pay: 'পেমেন্ট', debtors: 'গ্রাহক', creditors: 'ভেন্ডর', due: 'বাকি', bills: 'খোলা বিল', pays: 'পেমেন্ট', back: 'ফিরে যান', none: 'কিছু নেই', days: 'দিন',
    search: 'খুঁজুন', test: 'TEST', dueBy: 'শেষ তারিখ', more: 'রেট ও বেতন', rates: 'রেট', salary: 'বেতন', stage: 'ধাপ', design: 'ডিজাইন (খালি = সব)', rate: 'রেট ₹',
    staff: 'স্টাফ', name: 'নাম', monthly: 'মাসিক বেতন ₹', month: 'মাস', dPresent: 'হাজির দিন', extra: 'অতিরিক্ত ₹', ded: 'কাটা ₹', advCut: 'অ্যাডভান্স কাটা ₹', net: 'মোট', markPaid: 'দেওয়া', addStaff: 'স্টাফ যোগ', h1: 'বাক্সে চাপুন, ফাইল বাছুন। অ্যাপ রিপোর্ট আর মাস চিনে নেয়।',
    h2: 'টেস্টের সময় আসল ফাইল Google অ্যাকাউন্টস অ্যাপেও দিন।', coll: 'আদায়', months: 'মাসওয়ারি', o90: '৯০ দিনের বেশি', oldest: 'সবচেয়ে পুরনো বিল',
    lastPay: 'শেষ পেমেন্ট', noPay: 'পেমেন্ট নেই', parties: 'পার্টি', sales: 'বিক্রি', ret: 'ফেরত', got: 'পাওয়া', paidOut: 'দেওয়া', asOn: 'তারিখ', vouchers: 'বিল', photo: 'বিলের ছবি', photoOn: 'ছবি দেওয়া', print: 'প্রিন্ট', bills2: 'দেওয়ার বিল', ready: 'দেওয়ার জন্য তৈরি',
    paidOn: 'দেওয়া', markPay: 'দেওয়া লিখুন', ref: 'রেফ নং', vdocs: 'ভেন্ডর বিল', supplier: 'সাপ্লায়ার', slip: 'স্লিপ', karSlip: 'কারিগর পেমেন্ট',
    salSlip: 'বেতন স্লিপ', expSlip: 'খরচ', sign: 'সই', diff: 'পার্থক্য', view: 'দেখুন', replace: 'পুরনো ফাইল বদলাবেন?', sending: 'আপলোড হচ্ছে', failed: 'আপলোড হয়নি', open: 'খুলুন', noRates: 'এখনও কোনো রেট নেই', addRates: 'রেট দিন', poCheck: 'PO যাচাই বাকি', setRates: 'রেট দিন', wWait: 'অনুমোদন বাকি', wApp: 'অনুমোদন করুন', wRej: 'বাতিল করুন', wRejd: 'বাতিল', wToApp: 'অনুমোদন বাকি', wSpent: 'এই মাসে খরচ', wMonth: 'এই মাসে', wMine: 'আমার', wAll: 'সব', wFix: 'ভুল জানান', wChange: 'বদলান', wWhat: 'কী ভুল?', wNew: 'সঠিক তথ্য', wWhy: 'কেন?', wSend: 'পাঠান', wReqs: 'অনুরোধ', wWd: 'ফিরিয়ে নিন', wArc: 'আর্কাইভ', wOther: 'অন্য কিছু', wToPayK: 'কারিগরদের দিতে হবে', wPcsM: 'এই মাসের পিস', wMissPcs: 'রেট নেই (পিস)', wOff: 'বন্ধ করুন', wOn: 'চালু করুন', wIsOff: 'বন্ধ', wPhone: 'ফোন', wHist: 'আপলোডের তালিকা', wSetup: 'রিপোর্ট', wFreq: 'কতবার', wFor: 'কোন অ্যাপে', wDue: 'কবে (1–28)', wOwner: 'কে আপলোড করে', wMatch: 'ফাইলের শব্দ', wMust: 'দরকারি কলাম', wWhere: 'কোথায় পাবেন', wSteps: 'ধাপ, প্রতি লাইনে একটি', wPics: 'ছবির ID, প্রতি লাইনে একটি', wAddRep: 'রিপোর্ট যোগ', wAlready: 'এই মাসের বেতন আগেই তৈরি হয়েছে', wRepName: 'রিপোর্টের নাম', wPend: 'বাকি', wApd: 'অনুমোদিত', wWdn: 'ফেরানো', wReplaced: 'বদলানো', wDaily: 'প্রতিদিন', wWeekly: 'প্রতি সপ্তাহে', w15: 'প্রতি ১৫ দিনে', wMonthly: 'প্রতি মাসে', pdf: 'PDF', excel: 'Excel', from: 'থেকে', to: 'পর্যন্ত', opening: 'শুরুর', closingX: 'বাকি (Expand)', openBills: 'খোলা বিল', ledgerM: 'খাতা (Expand)', entries: 'বিল ও পেমেন্ট', diffNote: 'বিল-থেকে-পেমেন্ট ফাইলে নেই', balance: 'বাকি', payable: 'দিতে হবে', receivable: 'পেতে হবে', over60: '৬০ দিনের বেশি', payNote: 'Expand খাতা থেকে, পর্যন্ত', ledger: 'খাতা', karigars: 'কারিগর', allDesigns: 'সব ডিজাইন', err: 'সেভ হয়নি, আবার করুন।', needPhoto: 'বিলের ছবি দিন', dDays: 'দিন', dExtra: 'অতিরিক্ত ₹', dDed: 'কাটা ₹', dAdv: 'অ্যাডভান্স ₹', c3Title: 'প্রতি ৩ দিন — বাকি সঠিক রাখুন', c3Fresh: 'বাকি Expand-এর সাথে মেলে', c3Do: 'এখন আপডেট করুন', c3Next: 'পরের বার', c3Old: '৩ দিনের পুরনো', c3Today: 'আজ', c3Yday: 'গতকাল', c3Ago: 'দিন আগে', c3Never: 'আপলোড হয়নি', c3Up: 'এখনই এগুলো আপলোড করুন', c3Week: 'সপ্তাহে একবার: Contact register', c3Cust: 'গ্রাহক বাকি', c3Vend: 'ভেন্ডর বাকি', c3Ledger: 'খাতা (ব্যালেন্স)', c3CustPay: 'গ্রাহক বিল → রসিদ', c3VendPay: 'ভেন্ডর বিল → পেমেন্ট' },
};
for (const k of ['en', 'hi', 'bn']) Object.assign(W[k], ERP_W[k]);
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
const CSS = ERP_CSS + `.acc .dtabs button,.acc .dtabs button:hover{background:transparent;font-size:14px;min-height:42px;padding:0 14px}
.acc-ck{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-top:1px solid var(--line);min-width:0}.acc-ck:first-of-type{border-top:0;padding-top:0}
.acc-ck>.ic{flex:none;margin-top:1px;color:var(--mute)}.acc-ck.done>.ic{color:var(--green)}.acc-ck.late>.ic{color:var(--red)}
.acc-ck>details{flex:1;min-width:0}.acc-ck>details>summary{list-style:none;cursor:pointer;display:grid;gap:2px;min-height:0;color:var(--ink);font-size:14px}
.acc-ck>details>summary::-webkit-details-marker{display:none}.acc-ck .sl-nm{font-size:15px}.acc-ck .sl-sub{font-size:13px;color:var(--mute)}
.acc-ck .help{padding:8px 0 0;color:var(--mute);font-size:13px;line-height:1.5}.acc-ck .help img{max-width:100%;border-radius:8px}
.acc-ck .where{display:inline-flex;align-items:center;gap:4px;color:var(--mute);font-size:13px}
.acc-ck>.st,.acc-ck>button{flex:none}
.acc-grp{display:flex;align-items:center;gap:8px;margin:18px 2px 6px;font-size:13px;color:var(--mute);font-weight:600}.acc-grp small{margin-left:auto;color:var(--mute);font-weight:400}
.acc-kind{font-size:10px;font-weight:600;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:middle;background:var(--gold-soft);color:var(--gold-ink)}.acc-kind.books{background:var(--green-soft);color:var(--green)}.acc-kind.online{background:var(--violet-soft);color:var(--violet)}
.acc-tbl{overflow-x:auto}.acc-tbl table{width:100%;border-collapse:collapse;font-size:13px}.acc-tbl th,.acc-tbl td{padding:8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;font-variant-numeric:tabular-nums}.acc-tbl th{color:var(--mute);font-weight:500}.acc-tbl .r{text-align:right}
.acc-ib{min-height:40px;width:40px;padding:0;border-radius:12px;display:grid;place-items:center;background:var(--gold-soft);color:var(--maroon);flex:none}
.acc-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.acc-g4 label{display:grid;gap:4px;font-size:13px;color:var(--mute);min-width:0}
.acc-g4 input{min-height:48px;font-size:18px;min-width:0}
.acc .sl-form input,.acc .sl-card>label input,.acc .sl-card select{min-height:48px;font-size:16px}
.acc .sl-card .btn-main.big{min-height:52px;font-size:16px}
.acc-ph{display:inline-flex;align-items:center;gap:8px;min-height:48px;background:var(--card);box-shadow:inset 0 0 0 1px var(--sand)}.acc-ph.on{color:var(--green)}
.acc-file{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);min-width:0}.acc-file:first-of-type{border-top:0}
.acc-file>span{flex:1;min-width:0;display:grid;gap:2px}.acc-file b{font-weight:500;overflow-wrap:anywhere}.acc-file small{color:var(--mute);font-size:13px}.acc-file select{max-width:55%;flex:none;min-height:44px}
.acc .sl-main{display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}.acc .sl-main .ic{flex:none}
.acc-chips{display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;flex:none}
@media (max-width:600px){.acc .sl-row{grid-template-columns:auto minmax(0,1fr) auto auto auto;grid-template-areas:"lead tx chip chip chip" "lead tx amt act menu"}
.acc .sl-row>.acc-chips{grid-area:chip;justify-self:end}.acc .sl-row>.sl-amt{grid-area:amt;justify-self:end;align-self:center}
.acc .sl-row>a,.acc .sl-row>button:not(.sl-tx){grid-area:act}.acc .sl-row>.rmenu{grid-area:menu}}
@media (max-width:600px){.acc-g4{grid-template-columns:repeat(2,minmax(0,1fr))}.acc-file{flex-wrap:wrap}.acc-file select{max-width:none;width:100%}}
.acc-3d{border-radius:16px;padding:14px;margin:2px 0 18px;background:var(--green-soft);box-shadow:inset 0 0 0 1px var(--edge)}
.acc-3d.no{background:var(--red-soft);box-shadow:inset 0 0 0 1px var(--red-soft)}
.acc-3h{display:flex;align-items:center;gap:10px;margin-bottom:10px}.acc-3h>.ic{flex:none}.acc-3d.ok .acc-3h>.ic{color:var(--green)}.acc-3d.no .acc-3h>.ic{color:var(--red)}
.acc-3h b{font-size:16px;display:block;line-height:1.25}.acc-3h small{color:var(--mute);font-size:13px}
.acc-3b{display:grid;gap:9px;background:var(--card);border-radius:12px;padding:11px 13px}
.acc-3r{display:flex;align-items:center;gap:10px;font-size:14px;min-width:0}.acc-3r>.ic{flex:none}.acc-3r.ok>.ic{color:var(--green)}.acc-3r.no>.ic{color:var(--red)}
.acc-3r .n{flex:1;min-width:0}.acc-3r .d{color:var(--mute);font-size:13px;white-space:nowrap}.acc-3r.no .d{color:var(--red);font-weight:600}
.acc-3u{margin-top:12px}.acc-3w{display:block;margin-top:10px;color:var(--mute);font-size:12px;text-align:center}`;
function lookCss() { useLook(); if (typeof document === 'undefined' || document.getElementById('acc-look')) return;
  const st = document.createElement('style'); st.id = 'acc-look'; st.textContent = CSS; document.head.appendChild(st); }

export function openAccounts(root, goHome, me) {
  lookCss();
  const S = { d: LS.json('ruh.acc'), tab: 'check', files: [], kar: null, led: null, side: 'Debtor', party: null, pdata: null, q: '', show: '', late: false };
  // deep link cold-load: pre-set the sub-tab from the URL (NOT S.tab — the shell opens the tab + loads its data for this sub-state); ruh:route below handles Back/forward in-session — Ankit 22 Dec
  try { const pp = location.pathname.split('/').filter(Boolean); const us = pp[2] ? decodeURIComponent(pp[2]) : '';
    if (us) { if (pp[1] === 'led') S.side = us; else if (pp[1] === 'more') S.msub = us; else if (pp[1] === 'exp') S.ef = us; } } catch { }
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
  // The 5 reports that keep customer & vendor balances and outstandings matching Expand — shown prominently, refresh every 3 days.
  const CORE3 = [['Debtors outstanding (Expand)', 'c3Cust'], ['Creditors outstanding (Expand)', 'c3Vend'], ['Ledger accounts – all (Expand)', 'c3Ledger'], ['Debtors ledger – invoice to receipt (Expand)', 'c3CustPay'], ['Creditors ledger – bill to payment (Expand)', 'c3VendPay']];
  const CORE3N = new Set(CORE3.map((c) => c[0]));
  const d3 = (iso) => Math.floor(Date.parse(String(iso).slice(0, 10) + 'T12:00:00+05:30') / 86400000);
  const ago3 = (last) => (last && last.at ? d3(D().today) - d3(last.at) : null);
  const addDays3 = (iso, n) => new Date(Date.parse(String(iso).slice(0, 10) + 'T12:00:00+05:30') + n * 86400000 + 5.5 * 3600e3).toISOString().slice(0, 10);
  const balanceCard = (d) => {
    const items = CORE3.map(([nm, lbl]) => { const r = d.reports.find((x) => x.report === nm); const last = r && (r.test_last || r.last); return { lbl, r, last, a: ago3(last), fresh: !!(last && ago3(last) <= 3) }; }).filter((x) => x.r);
    if (!items.length) return '';
    const stale = items.filter((x) => !x.fresh), allFresh = !stale.length, allHave = items.every((x) => x.last);
    const oldest = items.filter((x) => x.last).map((x) => String(x.last.at).slice(0, 10)).sort()[0];
    const due = allHave && oldest ? addDays3(oldest, 3) : null;
    const rrow = (x) => `<div class="acc-3r ${x.fresh ? 'ok' : 'no'}">${ic(x.fresh ? 'ok' : 'late', 20)}<span class="n">${esc(L(x.lbl))}</span><span class="d">${x.last ? (x.a <= 0 ? esc(L('c3Today')) : x.a === 1 ? esc(L('c3Yday')) : x.a + ' ' + esc(L('c3Ago'))) : esc(L('c3Never'))}</span></div>`;
    return `<section class="acc-3d ${allFresh ? 'ok' : 'no'}"><div class="acc-3h">${ic(allFresh ? 'ok' : 'late', 26)}<div><b>${esc(L('c3Title'))}</b><small>${allFresh ? esc(L('c3Fresh')) + (due ? ' · ' + esc(L('c3Next')) + ' ' + esc(fmtDate(due)) : '') : esc(L('c3Do')) + ' · ' + stale.length + '/' + items.length + ' ' + esc(L('c3Old'))}</small></div></div>
      <div class="acc-3b">${items.map(rrow).join('')}</div>
      ${can('up') ? `<label class="btn btn-main big acc-3u"${S.files.length ? ' hidden' : ''}>${ic('up', 20)}<span>${esc(L('c3Up'))}</span><input id="af3" class="acc-up" type="file" multiple accept=".xls,.xlsx,.csv,.pdf,.jpg,.jpeg,.png,.zip" style="display:none"></label>` : ''}
      <small class="acc-3w">${esc(L('c3Week'))}</small></section>`;
  };
  // look helpers (screen only)
  const SK = skel(3);
  /** file names keep their own text, but a date inside reads like every other date: "Sales Register 25-11-2026.xlsx" → "Sales Register 25 Nov 2026.xlsx" (L10) */
  const fname = (n) => String(n || '').replace(/(?<![\d-])(\d{1,2})[-_.](\d{1,2})[-_.](20\d\d)(?![-\d])/g, (m, d, mo, y) => (+mo >= 1 && +mo <= 12 ? fmtDate(`${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`) : m));
  const EMPTY = (btn = '') => empty(L('none'), btn);
  const subTabs = (list, cur, attr) => `<div class="dtabs scroll-x" role="tablist">${list.map(([k, w]) => `<button class="${cur === k ? 'on' : ''}" ${attr}="${k}" role="tab" aria-selected="${cur === k}">${esc(L(w))}</button>`).join('')}</div>`;
  const test = (x) => (x ? statusChip(L('test'), 'amber') : '');
  /** all of a row's chips in one box, so they never sit on top of each other on a phone */
  const chips = (...c) => { const h = c.filter(Boolean).join(''); return h ? `<span class="acc-chips">${h}</span>` : ''; };
  /** a form screen open (expense, karigar pay, bill paid, rate, staff, one staff's salary): the 30 s refresh never redraws it */
  const formOpen = () => !!S.fix || !!S.rep || (S.tab === 'exp' && S.eform) || (S.tab === 'kar' && S.kpay) || (S.tab === 'led' && S.vb) || (S.tab === 'more' && (S.rform || S.tform || S.sopen));
  // Google parity (H5, Ankit 09:38): approvals, filters, correction requests, switch off / on, upload history, reports setup
  const isSA = () => D().me.level === 'Super Admin';
  const can = (k) => (D().me[k] === undefined ? isSA() || k === 'fix' || k === 'up' || k === 'pay' : !!D().me[k]);   // ALLOT: hidden when the power is off (server checks too)
  const stChip = (st) => (st === 'Waiting' ? statusChip(L('wWait'), 'amber') : st === 'Rejected' ? statusChip(L('wRejd'), 'red') : '');
  const KIND = { expense: 'exp', karigar_pay: 'kar', salary: 'salary' };
  const apprHtml = () => { const w = (S.d && S.d.waiting) || []; if (!can('approve') || !w.length) return '';
    return `<section class="sl-card"><h3><span>${esc(L('wToApp'))}</span><small>${fmtNum(w.length)}</small></h3><div class="sl-list">${w.map((x) => row({ name: esc(dots(L(KIND[x.kind] || 'exp'), x.what)),
      sub: esc(dots(fmtDate(x.date), x.sub, x.by)), chip: chips(test(x.test)), amt: M(x.amount),
      act: `<button class="sl-soft" data-dec="${esc(x.kind)}|${esc(x.id)}|approve">${esc(L('wApp'))}</button>`,
      menu: menu('w' + x.id, [{ label: L('wRej'), attr: `data-dec="${esc(x.kind)}|${esc(x.id)}|reject"` }]) })).join('')}</div></section>`; };
  const FIXF = { expense: ['Amount', 'Date', 'Type', 'Paid By', 'Paid To', 'Bill No', 'Note'], karigar_pay: ['Amount', 'Date', 'Kind', 'Paid By', 'Note'], salary: [] };
  const FIXL = { Amount: 'amount', Date: 'date', Type: 'type', 'Paid By': 'paidBy', 'Paid To': 'paidTo', 'Bill No': 'bill', Note: 'note', Kind: 'pay', Archive: 'wArc', Other: 'wOther' };
  const fixHtml = () => { const f = S.fix; const fs = FIXF[f.kind].concat(['Archive', 'Other']);
    const pick = f.field === 'Type' ? D().lists.type : f.field === 'Paid By' ? ['Cash', 'UPI', 'Bank', 'Card'] : f.field === 'Kind' ? ['Payment', 'Advance', 'Old due'] : null;
    return `${head({ title: esc(L(isSA() ? 'wChange' : 'wFix')), back: 'data-fxclose', note: esc(f.info || '') })}<section class="sl-card">
      <label>${esc(L('wWhat'))}<span class="sl-chips">${fs.map((x) => `<button class="chip${f.field === x ? ' on' : ''}" data-fxf="${esc(x)}">${esc(L(FIXL[x]))}</button>`).join('')}</span></label>
      ${f.field && f.field !== 'Archive' ? (pick ? `<label>${esc(L('wNew'))}<span class="sl-chips">${pick.map((x) => `<button class="chip${f.value === x ? ' on' : ''}" data-fxv="${esc(x)}">${esc(x)}</button>`).join('')}</span></label>`
        : `<label>${esc(L('wNew'))}<input id="fxv" ${f.field === 'Date' ? `type="date" max="${esc(D().today)}"` : f.field === 'Amount' ? 'type="number" inputmode="decimal" min="0"' : 'maxlength="200"'} value="${esc(f.value || '')}"></label>`) : ''}
      <label>${esc(L('wWhy'))}<input id="fxr" maxlength="200"></label>
      <button class="btn-main big" data-fxsave ${f.field ? '' : 'disabled'}>${esc(L(isSA() ? 'save' : 'wSend'))}</button></section>`; };
  const reqHtml = () => { const q = S.reqs;
    return `${head({ title: esc(L('wReqs')), back: 'data-rqclose' })}${!q ? SK : q.length ? `<div class="sl-list">${q.map((x) => row({ name: esc(x.info || x.row),
      sub: esc(dots(L(FIXL[x.field] || 'wOther'), x.old != null && x.field !== 'Archive' ? `${x.old || '—'} → ${x.new || '—'}` : x.new, x.reason, x.by, fmtDate(String(x.at).slice(0, 10)))),
      chip: chips(test(x.test), statusChip(L({ Pending: 'wPend', Approved: 'wApd', Rejected: 'wRejd', Withdrawn: 'wWdn' }[x.status] || 'wPend'), x.status === 'Pending' ? 'amber' : x.status === 'Approved' ? 'green' : '')),
      act: x.can ? `<button class="sl-soft" data-fxd="${esc(x.id)}|approve">${esc(L('wApp'))}</button>` : '',
      menu: x.status === 'Pending' ? menu('q' + x.id, [x.can ? { label: L('wRej'), attr: `data-fxd="${esc(x.id)}|reject"` } : null,
        String(x.by).toLowerCase() === String(D().me.user).toLowerCase() ? { label: L('wWd'), attr: `data-fxd="${esc(x.id)}|withdraw"` } : null].filter(Boolean)) : '' })).join('')}</div>` : EMPTY()}`; };
  const histHtml = () => { const h = S.hist;
    return `${head({ title: esc(L('wHist')), back: 'data-cvclose' })}${!h ? SK : h.length ? `<div class="sl-list">${h.map((x) => row({ name: esc(x.report || ''),
      sub: esc(dots(fname(x.file), x.period ? fmtMonth(x.period, 'year') : '', x.kb ? `${x.kb} KB` : '', x.by, fmtDate(String(x.at).slice(0, 10)))),
      chip: chips(test(x.test), x.status === 'Replaced' ? statusChip(L('wReplaced'), '') : ''),
      act: x.path ? `<button class="acc-ib" data-fopen="${esc(x.path)}" aria-label="${esc(L('open'))}">${ic('eye', 18)}</button>` : '' })).join('')}</div>` : EMPTY()}`; };
  const FREQ = [['Daily', 'wDaily'], ['Weekly', 'wWeekly'], ['Every 15 days', 'w15'], ['Monthly', 'wMonthly']];
  const setupHtml = () => { const rs = S.reps;
    if (S.rep) { const r = S.rep; const fld = (k, w, ta) => `<label>${esc(L(w))}${ta ? `<textarea id="rp_${k}" rows="3">${esc(r[k] || '')}</textarea>` : `<input id="rp_${k}" value="${esc(r[k] || '')}">`}</label>`;
      return `${head({ title: esc(r.id ? r.report : L('wAddRep')), back: 'data-repclose' })}<section class="sl-card">
        ${fld('report', 'wRepName')}<label>${esc(L('wFreq'))}<span class="sl-chips">${FREQ.map(([v, w]) => `<button class="chip${(r.freq || 'Monthly') === v ? ' on' : ''}" data-rpf="${v}">${esc(L(w))}</button>`).join('')}</span></label>
        <div class="sl-form">${fld('for', 'wFor')}${fld('due_day', 'wDue')}${fld('owner', 'wOwner')}</div>
        ${fld('match', 'wMatch')}${fld('must', 'wMust')}
        <details class="howto"><summary>${esc(L('wWhere'))}</summary>${fld('where', 'wWhere')}${fld('where_hi', 'wWhere')}${fld('where_bn', 'wWhere')}
          ${fld('steps', 'wSteps', 1)}${fld('steps_hi', 'wSteps', 1)}${fld('steps_bn', 'wSteps', 1)}${fld('pics', 'wPics', 1)}</details>
        ${fld('note', 'note')}<button class="btn-main big" data-repsave>${esc(L('save'))}</button></section>`; }
    return `${head({ title: esc(L('wSetup')), back: 'data-cvclose', main: `<button class="btn-main sl-main" data-repnew>${icon('plus', 20)}<span>${esc(L('wAddRep'))}</span></button>` })}
      ${!rs ? SK : `<div class="sl-list">${rs.map((r) => row({ name: esc(r.report), open: `data-repopen="${esc(r.id)}"`, sub: esc(dots(L((FREQ.find((f) => f[0] === r.freq) || [, 'wMonthly'])[1]), r.for, r.owner)),
        chip: chips(r.off ? statusChip(L('wIsOff'), '') : ''), menu: menu('r' + r.id, [{ label: L(r.off ? 'wOn' : 'wOff'), attr: `data-repoff="${esc(r.id)}|${r.off ? 'on' : 'off'}"` }]) })).join('')}</div>`}`; };
  const checkHtml = () => {
    if (S.cv === 'hist') return histHtml();
    if (S.cv === 'setup') return setupHtml();
    const d = D(); const rs = d.reports.filter((r) => !S.late || state(r) === 'late'); const n = d.reports.filter((r) => state(r) === 'done').length;
    return `${head({ title: esc(L('check')), note: esc(fmtMonth(d.today, 'year')), extra: (isSA() ? `<button class="sl-soft" data-cv="hist">${esc(L('wHist'))}</button>` : '') + (can('setup') ? `<button class="sl-soft" data-cv="setup">${esc(L('wSetup'))}</button>` : ''), main: can('up') ? `<label class="btn btn-main sl-main"${S.files.length ? ' hidden' : ''}>${ic('up', 20)}<span>${esc(L('upAll'))}</span>
        <input id="af" class="acc-up" type="file" multiple accept=".xls,.xlsx,.csv,.pdf,.jpg,.jpeg,.png,.zip" style="display:none"></label>` : '' })}
      ${stats([{ label: L('uploaded'), q: ofTxt(n, d.reports.length) }, { label: L('late'), q: d.reports.filter((r) => state(r) === 'late').length, tone: 'bad', go: 'late' },
        { label: L('dueBy'), q: fmtDate(d.due) }])}
      ${balanceCard(d)}
      ${S.bad && S.bad.length ? `<div class="sl-warn"><b>${esc(L('failed'))}</b>${S.bad.map((x) => `<span class="bad">${esc(x)}</span>`).join('')}</div>` : ''}
      ${S.files.length ? `<section class="sl-card"><h3><span>${esc(L('upAll'))}</span><small>${fmtNum(S.files.length)}</small></h3><div>${S.files.map((f, i) => `<div class="acc-file"><span><b>${esc(fname(f.name))}</b>
        <small>${esc(fmtMonth(f.period, 'year'))}${f.rid ? '' : isSheet(f.name) ? ` · ${esc(L('erpChk'))}` : ` · <span class="bad">${esc(L('which'))}</span>`}</small></span><select data-fr="${i}" aria-label="${esc(L('which'))}"><option value="">${esc(L('notSure'))}</option>${d.reports.map((r) =>
        `<option value="${esc(r.id)}"${f.rid === r.id ? ' selected' : ''}>${esc(r.report)}</option>`).join('')}</select></div>`).join('')}</div>
        <button class="btn-main big" data-fsave ${S.files.some((f) => !f.rid && !isSheet(f.name)) ? 'disabled' : ''}>${esc(L('saveAll'))}</button>${howTo(esc(L('h2')))}</section>` : ''}
      ${erpResultHtml(S.res, lang(), L, fmtNum)}
      ${rs.length ? (() => {
        const kindBadge = (r) => r.kind ? `<span class="acc-kind ${esc(r.kind)}">${esc(L(r.kind === 'online' ? 'kOnline' : r.kind === 'file' ? 'kFile' : 'kBooks'))}</span>` : '';
        const ckRow = (r) => { const st = state(r); const last = r.test_last || r.last; const path = (r.last && r.last.path) || (r.test_last && r.test_last.path);
          const where = byLang(r, 'where'), steps = r.steps ? byLang(r, 'steps').split('\n').filter(Boolean) : [], pics = String(r.pics || '').split('\n').filter(Boolean);
          const sub = dots(last ? esc(dots(fname(last.file), fmtDate(String(last.at).slice(0, 10)))) : '', r.last && r.last.rows != null ? `${esc(L('read'))} · ${fmtNum(r.last.rows)} ${esc(L('rows'))}` : '');
          return `<div class="acc-ck ${st}">${ic(st === 'done' ? 'ok' : st === 'late' ? 'late' : 'ring', 24)}
            <details class="howto"><summary><span class="sl-nm">${esc(r.report)}</span>${kindBadge(r)}${sub ? `<span class="sl-sub">${sub}</span>` : ''}${where || steps.length ? `<span class="where">${ic('pin', 14)}${esc(L('where'))}</span>` : ''}</summary>
              <div class="help">${where ? `<p>${esc(where)}</p>` : ''}${steps.map((s, i) => `<p><b>${i + 1}.</b> ${esc(s)}</p>${pics[i] ? `<img src="https://lh3.googleusercontent.com/d/${esc(pics[i])}=w800" alt="" loading="lazy">` : ''}`).join('')}</div></details>
            ${test(r.test_last)}${st === 'done' ? '' : statusChip(L(st), st === 'late' ? 'red' : 'amber')}${path ? `<button class="acc-ib" data-fopen="${esc(path)}" title="${esc(L('open'))}" aria-label="${esc(L('open'))}">${ic('eye', 18)}</button>` : ''}</div>`; };
        const GK = { 'Expand ERP': 'gExpand', 'Online marketplaces': 'gOnline', 'Unicommerce': 'gUni', 'Bank': 'gBank', 'Monthly': 'gMonthly' };
        const GORDER = ['Expand ERP', 'Online marketplaces', 'Unicommerce', 'Bank', 'Monthly'];
        const groups = {}; rs.forEach((r) => { if (CORE3N.has(r.report)) return; const g = r.group || 'Other'; (groups[g] = groups[g] || []).push(r); });
        const order = [...GORDER.filter((g) => groups[g]), ...Object.keys(groups).filter((g) => !GORDER.includes(g))];
        return order.map((g) => { const done = groups[g].filter((r) => state(r) === 'done').length;
          return `<div class="acc-grp"><span>${esc(L(GK[g] || 'gOther'))}</span><small>${ofTxt(done, groups[g].length)}</small></div><section class="sl-card">${groups[g].map(ckRow).join('')}</section>`; }).join('');
      })() : EMPTY()}
      ${viewReal() ? erpCoverHtml(S.cover, lang(), L, fmtDate, fmtMonth) : ''}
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
    if (S.fix) return fixHtml(); if (S.reqs !== undefined && S.reqv) return reqHtml();
    const mon = d.today.slice(0, 7), ef = S.ef || '';
    const list = d.expenses.filter((e) => !ef || (ef === 'wait' ? e.status === 'Waiting' : ef === 'month' ? String(e.date).slice(0, 7) === mon : String(e.who || '').toLowerCase() === String(d.me.user || '').toLowerCase()));
    const nWait = d.expenses.filter((e) => e.status === 'Waiting').length;
    const addBtn = d.me.can_add ? `<button class="btn-main sl-main" data-enew>${icon('plus', 20)}<span>${esc(L('add'))}</span></button>` : '';
    return `${head({ title: esc(L('exp')), main: addBtn, extra: can('fix') || can('approve') ? `<button class="sl-soft" data-reqs>${esc(L('wReqs'))}</button>` : '' })}${apprHtml()}
      ${stats([{ label: L('wSpent'), q: M(d.spent_m || 0) }, { label: L('wToApp'), q: nWait, tone: nWait ? 'bad' : '', go: 'ewait' }])}
      <div class="dtabs scroll-x" role="tablist">${[['', 'wAll'], ['wait', 'wWait'], ['month', 'wMonth'], ['mine', 'wMine']].map(([k, w]) => `<button class="${ef === k ? 'on' : ''}" data-ef="${k}">${esc(L(w))}</button>`).join('')}</div>
      ${list.length ? `<div class="sl-list">${list.map((e) => row({ name: esc(e.type || L('exp')), sub: esc(dots(fmtDate(e.date), e.by, e.to, e.bill, e.note)),
        chip: chips(test(e.test), stChip(e.status)), amt: M(e.amount), act: e.photo ? `<button class="acc-ib" data-ph="${esc(e.id)}" aria-label="${esc(L('view'))}">${icon('camera', 18)}</button>` : '',
        menu: menu('e' + e.id, [e.status !== 'Waiting' ? { label: L('print'), attr: `data-eprint="${esc(e.id)}"` } : null,
          can('fix') ? { label: L(isSA() ? 'wChange' : 'wFix'), attr: `data-efix="${esc(e.id)}"` } : null].filter(Boolean)) })).join('')}</div>` : EMPTY()}`;
  };
  const karHtml = () => {
    const k = S.kar; if (!k) return head({ title: esc(L('kar')) }) + SK; const r = D().me.rates;
    if (S.kpay && r) { const x = k.find((y) => y.k === S.kpay) || { k: S.kpay };
      return `${head({ title: esc(fmtName(S.kpay)), back: 'data-kclose', note: x.balance != null ? `${esc(L('bal'))} ${M(x.balance)}` : '' })}<section class="sl-card" id="kform">
        <label>${esc(L('pay'))}<span class="sl-chips">${['Payment', 'Advance', 'Old due'].map((y) => `<button class="chip${S.kkind === y ? ' on' : ''}" data-kk="${y}">${esc(L({ Payment: 'pay', Advance: 'adv', 'Old due': 'old' }[y]))}</button>`).join('')}</span></label>
        <label>${esc(L('paidBy'))}<span class="sl-chips">${['Cash', 'UPI', 'Bank', 'Card'].map((y) => `<button class="chip${(S.kby || 'Cash') === y ? ' on' : ''}" data-kby="${y}">${esc(y)}</button>`).join('')}</span></label>
        <div class="sl-form"><label>${esc(L('amount'))}<input id="ka" type="number" inputmode="decimal" min="0"></label><label>${esc(L('date'))}<input id="kd" type="date" value="${esc(D().today)}" max="${esc(D().today)}"></label>
        <label>${esc(L('note'))}<input id="kn" maxlength="200"></label></div><button class="btn-main big" data-ksave>${esc(L('save'))}</button></section>`; }
    const none = k.length > 0 && k.every((x) => !x.earned);   // no rate anywhere yet: one notice, not a chip on every karigar
    const toPay = k.reduce((a, x) => a + Math.max(0, +x.balance || 0), 0), pcsM = k.reduce((a, x) => a + (+x.pcs_m || 0), 0), miss = k.reduce((a, x) => a + (+x.no_rate_pcs || 0), 0);
    return `${head({ title: esc(L('kar')) })}${stats([r ? { label: L('wToPayK'), q: M(toPay) } : null, { label: L('wPcsM'), q: `${fmtNum(pcsM)} ${L('pcs')}` }, { label: L('wMissPcs'), q: fmtNum(miss), tone: miss ? 'bad' : '' }].filter(Boolean))}${none && r ? `<div class="sl-warn"><b>${esc(L('noRates'))}</b><button class="btn-main" data-tab="more">${esc(L('addRates'))}</button></div>` : ''}
      ${k.length ? `<div class="sl-list">${k.map((x) => row({ name: esc(fmtName(x.k)),
        sub: dots(`${fmtNum(x.pcs)} ${esc(L('pcs'))}`, x.pcs_m ? `${esc(L('wMonth'))} ${fmtNum(x.pcs_m)}` : '', r ? `${esc(L('earned'))} ${M(x.earned || 0)}` : '', r ? `${esc(L('paid'))} ${M(x.paid)}` : '', r && x.adv ? `${esc(L('adv'))} ${M(x.adv)}` : ''),
        chip: chips(x.no_rate && !none ? statusChip(`${fmtNum(x.no_rate)} · ${L('noRate')}`, 'amber') : '', x.waiting ? statusChip(`${fmtNum(x.waiting)} · ${L('wWait')}`, 'amber') : ''), amt: r ? M(x.balance) : '',
        act: r && can('pay') ? `<button class="sl-soft" data-kp="${esc(x.k)}">${esc(L('pay'))}</button>` : '', menu: r ? menu('k' + x.k, [{ label: L('print'), attr: `data-kprint="${esc(x.k)}"` }]) : '' })).join('')}</div>` : EMPTY()}`;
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
        ${m.rates.length ? `<div class="sl-list">${m.rates.map((r) => row({ name: esc(fmtName(r.stage)), sub: esc(r.design || L('allDesigns')), chip: chips(test(r.test)), amt: M(r.rate),
          menu: r.id ? menu('rt' + r.id, [{ label: L('wOff'), attr: `data-roff="${esc(r.id)}"` }]) : '' })).join('')}</div>` : EMPTY()}`; }
    const month = S.month || D().period;
    if (S.tform) return `${head({ title: esc(L('addStaff')), back: 'data-tclose' })}<section class="sl-card"><div class="sl-form"><label>${esc(L('name'))}<input id="tn" maxlength="60"></label><label>${esc(L('monthly'))}<input id="ts" type="number" inputmode="numeric"></label><label>${esc(L('wPhone'))}<input id="tp" type="tel" inputmode="tel" maxlength="14"></label></div>
        <button class="btn-main big" data-tadd>${esc(L('addStaff'))}</button></section>`;
    const st = S.sopen && m.staff.find((x) => x.id === S.sopen);
    if (st) { const r = m.salary.find((x) => x.staff === st.id && x.month === month);
      return `${head({ title: esc(fmtName(st.name)), back: 'data-sclose', note: esc(fmtMonth(month, 'year')),
          extra: r ? menu('s' + st.id, [!r.paid && r.status === 'Done' ? { label: L('markPaid'), attr: `data-spaid="${esc(r.id)}"` } : null, { label: L('print'), attr: `data-sprint="${esc(st.id)}"` }]) : '' })}
        <section class="sl-card"><h3><span>${esc(L('monthly'))} ${M(st.salary)}</span>${test(st.test)}${r ? stChip(r.status) : ''}${r && r.paid ? statusChip(L('markPaid'), 'green') : ''}${r ? `<small>${esc(L('net'))} <b>${M(r.net)}</b></small>` : ''}</h3>
          <div class="acc-g4"><label>${esc(L('dDays'))}<input data-sd="${esc(st.id)}" type="number" inputmode="numeric" min="0" max="31" placeholder="${esc(L('dPresent'))}" value="${r ? r.days : ''}"></label>
            <label>${esc(L('dExtra'))}<input data-se="${esc(st.id)}" type="number" inputmode="numeric" value="${r && r.extra ? r.extra : ''}"></label>
            <label>${esc(L('dDed'))}<input data-sx="${esc(st.id)}" type="number" inputmode="numeric" value="${r && r.ded ? r.ded : ''}"></label>
            <label>${esc(L('dAdv'))}<input data-sa="${esc(st.id)}" type="number" inputmode="numeric" value="${r && r.adv ? r.adv : ''}"></label></div>
          <button class="btn-main big" data-ssave="${esc(st.id)}" data-sn="${esc(st.name)}">${esc(L('save'))}</button></section>`; }
    return `${head({ title: esc(L('more')), main: `<button class="btn-main sl-main" data-tnew>${icon('plus', 20)}<span>${esc(L('addStaff'))}</span></button>`,
        extra: `<input id="sm" type="month" value="${esc(month)}" aria-label="${esc(L('month'))}" style="width:auto;min-height:40px">` })}${tabsHtml}
      ${m.staff.length ? `<div class="sl-list">${m.staff.map((x) => { const r = m.salary.find((y) => y.staff === x.id && y.month === month);
        return row({ name: esc(fmtName(x.name)), open: `data-sopen="${esc(x.id)}"`, sub: dots(`${esc(L('monthly'))} ${M(x.salary)}`, r ? `${esc(L('dDays'))} ${fmtNum(r.days)}` : ''),
          chip: chips(test(x.test), x.off ? statusChip(L('wIsOff'), '') : '', r ? stChip(r.status) : '', r && r.paid ? statusChip(L('markPaid'), 'green') : ''), amt: r ? M(r.net) : '',
          menu: menu('st' + x.id, [{ label: L(x.off ? 'wOn' : 'wOff'), attr: `data-toff="${esc(x.id)}|${x.off ? 'staff_on' : 'staff_off'}"` }]) }); }).join('')}</div>` : EMPTY()}`;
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
  /** open one party's ledger (a tap on the list, or its own link). coll = from the Collection list (dues only, as before) */
  const openParty = async (r, coll) => { if (!r) return; S.party = coll ? { key: r.key, p: r.p } : { ...r, side: S.side }; S.pdata = null; if (!coll) S.lg = null; draw();
    if (!coll) loadLedger(); try { S.pdata = await rpc('ruh_acc_party', { p_side: coll ? 'Debtor' : S.side, p_key: r.key }); } catch { } draw(); };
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
    const d = D(); const ledOk = ['Super Admin', 'Admin', 'Manager', 'General Manager', 'Owner', 'Department Head'].includes(d.me.level);
    // deep link: the active tab's open sub-tab goes in the URL (/accounts/<tab>/<sub>) so refresh/Back keep it — Ankit 22 Dec "every tab its own link"
    const subRoute = S.tab === 'led' ? (S.party && S.party.key ? (S.side || 'Debtor') + '/p/' + encodeURIComponent(S.party.key) : S.side && S.side !== 'Debtor' ? S.side : '') :   /* one party's ledger has its own link (Ankit 27 Dec 2026) */ S.tab === 'more' ? (S.msub && S.msub !== 'rates' ? S.msub : '') : S.tab === 'exp' ? (S.ef || '') : '';
    softSet(root).innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'ach' }) +
      navHtml([{ key: 'check', name: L('check'), ic: 'file', n: d.reports.filter((r) => state(r) === 'late').length }, { key: 'exp', name: L('exp'), ic: 'rupee' },
        { key: 'kar', name: L('kar'), ic: 'scissors' }, ledOk ? { key: 'led', name: L('led'), ic: 'list' } : null, ledOk ? { key: 'bg', name: L('bg'), ic: 'rupee' } : null, d.me.rates ? { key: 'more', name: L('more'), ic: 'gear' } : null].filter(Boolean), S.tab) +
      `<main class="rh-enter ag acc sl"><i hidden data-route="${esc(subRoute)}"></i>${!S.d ? SK
        : S.tab === 'bg' ? '<div id="acc-bg"></div>' : S.tab === 'exp' ? expHtml() : S.tab === 'kar' ? karHtml() : S.tab === 'led' ? ledHtml() : S.tab === 'more' ? moreHtml() : checkHtml()}</main>`;
    setTitle('Accounts', L({ check: 'check', exp: 'exp', kar: 'kar', led: 'led', bg: 'bg', more: 'more' }[S.tab] || 'check'));   // tab name in the person's language, not the key
    wireMenus(root, draw);
    // Bills and GST (1 Jan 2027): its own small screen, made once and put back after every redraw so a half-typed match is never lost
    if (S.tab === 'bg' && S.d) { const slot = root.querySelector('#acc-bg'); if (slot) { if (S.bgEl) slot.appendChild(S.bgEl);
      else { S.bgEl = document.createElement('div'); slot.appendChild(S.bgEl); import('./bills_gst.js').then((m) => m.mountBillsGst(S.bgEl, { superAdmin: isSA() })); } } }
    root.querySelectorAll('.acc .dtabs > .on').forEach((b) => { b.parentElement.scrollLeft = Math.max(0, b.offsetLeft - 24); });   // the open sub-tab always in view on a phone
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const after = async (r) => { if (r && r.ok) { toast(r.msg); await load(); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#ach', () => goHome());
    on('[data-tab]', async (b) => { S.tab = b.dataset.tab; S.party = null; S.eform = false; S.kpay = ''; S.vb = ''; S.rform = false; S.tform = false; S.sopen = ''; S.fix = null; S.reqv = false; S.cv = ''; S.rep = null; draw();
      if (S.tab === 'kar') { try { S.kar = await karRpc(); } catch { } draw(); }
      if (S.tab === 'more') { try { S.more = await rpc(viewReal() ? 'ruh_acc_more' : 'ruh_acc_more_test'); } catch { } draw(); }
      if (S.tab === 'led' && !S.led) { try { S.led = await rpc('ruh_acc_ledgers', { p_side: S.side }); } catch { } draw(); } });
    on('.stats [data-go="late"]', () => { S.late = !S.late; draw(); });
    root.querySelectorAll('.acc-up').forEach((af) => { af.onchange = async () => {
      S.files = await Promise.all((await expandFiles(Array.from(af.files || []))).map(async (f) => { let r = sortFile(f.name, D().reports);
        // Recognise an Expand report by its OWN columns (not by the file name or the party names inside it, which mislabel — e.g. a purchase-return / PO / GRN file all contain the word \"purchase\"). A book report maps to its checklist row by a unique word; a report with no checklist row (orders, POs, GRNs, purchase returns, products, price list, …) is left to auto-detect on save.
        const CHECKTOKEN = { sales: 'sales register', returns: 'domestic sale return', purchase: 'purchase register', books: 'all ledgers', debtors: 'bills receivable', creditors: 'bills payable', stockAge: 'inventory ageing', contacts: 'contact register' };
        let known = false;
        if (f.size <= 6 * 1048576) { try { const rd = await readAny(f); const k = rd && rd.ok ? expandKind(rd.tables) : null;
          if (rd && rd.ok && gstKind(rd.tables)) { known = true; r = null; }   // a GST register never takes a checklist slot (its name has "Sales" / "Purchase" in it): it goes to the GST loader only (25 Dec 2026)
          else if (k) { known = true; const tok = CHECKTOKEN[k.kind]; r = tok ? (D().reports.find((x) => String(x.match || '').toLowerCase().includes(tok)) || null) : null; } } catch (e) { } }
        if (!known && !r) { const w = sortFile(await fileWords(f), D().reports); if (w) r = w; }   // not an Expand report we know by its columns: fall back to the words inside the file
        return { f, name: f.name, size: f.size, rid: r ? r.id : '', period: filePeriod(f.name, D().period) }; }));
      draw(); }; });
    root.querySelectorAll('[data-fr]').forEach((s) => s.onchange = () => { S.files[+s.dataset.fr].rid = s.value; draw(); });
    on('[data-fsave]', async (b) => { b.disabled = true; let ok = 0, loaded = 0, stockN = 0; const bad = [], res = [];
      const resOf = (f, lr) => ({ name: f.name, ok: !!lr.loaded, why: lr.why, expand: lr.expand, label: lr.report, n: lr.new, changed: lr.changed, again: lr.again, gone: lr.gone != null ? lr.gone : lr.archived }); const user = D().me.user || (me && me.username);
      const files = S.files.slice();   // snapshot the whole batch: a re-render / refresh / reload cannot shrink it mid-save
      const willReplace = (f) => { const rr = D().reports.find((x) => x.id === f.rid) || {}; return !!((rr.test_last && rr.test_last.period === f.period) || (rr.last && rr.last.period === f.period)); };
      // Ask about replacing earlier files ONCE for the whole batch — a per-file prompt stalled the save when many files shared a slot (the ledger upload stopped after 2).
      const replaceOk = files.some(willReplace) ? await sure(L('replace')) : true;
      const bar = root.querySelector('#fprog') || b.insertAdjacentElement('afterend', Object.assign(document.createElement('div'), { id: 'fprog' }));
      for (const [i, f] of files.entries()) {
        bar.innerHTML = `<progress max="${files.length}" value="${i}" style="width:100%"></progress><small>${esc(L('sending'))} ${esc(ofTxt(i + 1, files.length))}</small>`;
        try {
          if (!f.rid) { let lr = f.f ? await accLoadToBooks(f.f, f.name) : { loaded: false };
            // a Stock Valuation file dropped with no checklist slot: it is not a book report, so try the SKU stock loader before saying "not ours" (25 Dec 2026)
            if (!lr.loaded && f.f) { try { const sr = await accLoadStock(f.f); if (sr.loaded) { stockN += (sr.updated || 0) + (sr.created || 0); lr = { loaded: true, report: L('stockRes'), new: sr.created || 0, changed: sr.updated || 0 }; } } catch (e) { } }
            // a Group Balances file (party balances with agent group / sub-group): not a book report either (25 Dec 2026)
            if (!lr.loaded && f.f) { try { const br = await accLoadBalances(f.f, f.name); if (br.loaded) { const mp = br.map && br.map.ok ? br.map : null, out = Math.max(0, (br.rows || 0) - (br.matched || 0));
                const bits = mp ? [`${fmtNum(mp.mapped || 0)} ${L('balMap')}`, mp.no_agent ? `${fmtNum(mp.no_agent)} ${L('balNoAg')}` : '', mp.differs ? `${fmtNum(mp.differs)} ${L('balDiff')}` : '', out ? `${fmtNum(out)} ${L('balOut')}` : ''].filter(Boolean) : [];
                lr = { loaded: true, report: [L('balRes')].concat(bits).join(' · '), new: br.new || 0, changed: br.changed || 0, rows: br.rows || 0 }; } } catch (e) { } }
            res.push(resOf(f, lr)); if (lr.loaded) { ok++; loaded++; } else bad.push(`${f.name}: ${L(lr.why === 'big' ? 'erpBig' : lr.why === 'fail' ? 'erpFail' : lr.why === 'gst' ? 'erpGst' : 'erpNotOurs')}`); continue; }
          const rep = willReplace(f);
          if (rep && !replaceOk) continue;   // user chose not to replace: skip just those, keep going with the rest
          const up = user && f.f ? await putFile('accounts-files', `${user}/${f.period}/${f.rid}-${safeName(f.name)}`, f.f) : { ok: false, msg: L('failed') };
          if (!up.ok) { bad.push(`${f.name}: ${up.msg}`); continue; }
          const p = { kind: 'upload', report_id: f.rid, file: f.name, size_kb: Math.round(f.size / 1024), period: f.period, file_path: up.path, replace: rep };
          let r = await sv('ruh_acc_save', { p }, null);
          if (r && r.code === 'EXISTS') { if (replaceOk) r = await sv('ruh_acc_save', { p: { ...p, replace: true } }, null); else continue; }
          if (r && r.ok) { ok++;
            try { if (f.f) { const lr = await accLoadToBooks(f.f, f.name); if (lr.loaded) loaded++; if (lr.loaded || lr.expand || lr.why === 'gst') res.push(resOf(f, lr)); } } catch (e) { }   // best-effort: file is already saved
            try { if (f.f) { const sr = await accLoadStock(f.f); if (sr.loaded) stockN += (sr.updated || 0) + (sr.created || 0); } } catch (e) { }   // best-effort: Stock Valuation -> SKU master
          } else if (!(r && r.code === 'EXISTS')) bad.push(`${f.name}: ${(r && r.msg) || L('failed')}`);
        } catch (e) { bad.push(`${f.name}: ${L('failed')}`); }
      }
      if (bar) bar.innerHTML = '';
      toast(`${ok} ${L('uploaded')}${loaded ? ' · ' + loaded + ' ' + L('intoBooks') : ''}${stockN ? ' · ' + stockN + ' ' + L('intoStock') : ''}`, !!bad.length); S.files = []; S.bad = bad; S.res = res; await load(); draw(); });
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
    on('[data-kby]', (b) => { S.kby = b.dataset.kby; root.querySelectorAll('[data-kby]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-kk]', (b) => { S.kkind = b.dataset.kk; root.querySelectorAll('[data-kk]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-ksave]', async (b) => { const r = await sv('ruh_acc_save', { p: { kind: 'karigar_pay', karigar: S.kpay, kind2: S.kkind, amount: val('ka'), paid_by: S.kby || 'Cash', date: val('kd'), note: val('kn') } }, b);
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
    on('[data-tadd]', (b) => moreSave({ kind: 'staff', name: val('tn'), salary: val('ts'), phone: val('tp') }, b));
    on('[data-ssave]', async (b) => { const id = b.dataset.ssave; const g = (a) => (root.querySelector(`[data-${a}="${id}"]`) || {}).value || '';
      const had = ((realMore(S.more) || {}).salary || []).some((y) => y.staff === id && y.month === (S.month || D().period) && y.status !== 'Rejected');
      if (had && !(isSA() && await sure(L('wChange')))) return toast(L('wAlready'), true);   // one salary a month; only the Super Admin remakes it (Google editRow)
      moreSave({ kind: 'salary', month: S.month || D().period, staff: id, name: b.dataset.sn, days: g('sd'), extra: g('se'), ded: g('sx'), adv: g('sa'), remake: had }, b); });
    on('[data-spaid]', (b) => moreSave({ kind: 'paid', id: b.dataset.spaid }, b));
    on('[data-roff]', async (b) => { if (await sure(L('wOff'))) moreSave({ kind: 'rate_off', id: b.dataset.roff }, b); });
    on('[data-toff]', async (b) => { const [id, k] = b.dataset.toff.split('|'); if (k === 'staff_on' || await sure(L('wOff'))) moreSave({ kind: k, id }, b); });
    // approvals (Super Admin)
    on('[data-dec]', async (b) => { const [kind, id, decision] = b.dataset.dec.split('|'); if (decision === 'reject' && !await sure(L('wRej'))) return;
      if (await after(await sv('ruh_acc_decide', { p: { kind, id, decision } }, b)) && S.tab === 'kar') { try { S.kar = await karRpc(); } catch { } draw(); } });
    // expenses: filters, correction requests
    on('[data-ef]', (b) => { S.ef = b.dataset.ef; draw(); });
    on('.stats [data-go="ewait"]', () => { S.ef = S.ef === 'wait' ? '' : 'wait'; draw(); });
    on('[data-efix]', (b) => { const e = D().expenses.find((x) => String(x.id) === b.dataset.efix); if (!e) return;
      S.fix = { kind: 'expense', id: e.id, info: dots(e.type, M(e.amount).replace(/<[^>]+>/g, ''), fmtDate(e.date)), field: '', value: '' }; draw(); window.scrollTo(0, 0); });
    on('[data-fxf]', (b) => { S.fix.field = b.dataset.fxf; S.fix.value = ''; draw(); });
    on('[data-fxv]', (b) => { S.fix.value = b.dataset.fxv; root.querySelectorAll('[data-fxv]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-fxclose]', () => { S.fix = null; draw(); });
    on('[data-fxsave]', async (b) => { const f = S.fix; const v = root.querySelector('#fxv') ? val('fxv') : f.value;
      if (f.field === 'Archive' && !await sure(L('wArc'))) return;
      if (await after(await sv('ruh_acc_fix', { p: { kind: f.kind, id: f.id, field: f.field, value: v, reason: val('fxr') } }, b))) { S.fix = null; draw(); } });
    const loadReqs = async () => { S.reqs = null; draw(); try { S.reqs = await rpc('ruh_acc_fixes', { p_test: !viewReal() }); } catch { S.reqs = []; } draw(); };
    on('[data-reqs]', () => { S.reqv = true; loadReqs(); });
    on('[data-rqclose]', () => { S.reqv = false; draw(); });
    on('[data-fxd]', async (b) => { const [id, decision] = b.dataset.fxd.split('|'); if (decision !== 'approve' && !await sure(L(decision === 'reject' ? 'wRej' : 'wWd'))) return;
      if (await after(await sv('ruh_acc_fix_decide', { p: { id, decision } }, b))) loadReqs(); });
    // checklist: upload history, reports setup (Super Admin)
    const loadReps = async () => { S.reps = null; draw(); try { S.reps = await rpc('ruh_acc_reports'); } catch { S.reps = []; } draw(); };
    on('[data-cv]', async (b) => { S.cv = b.dataset.cv; S.rep = null;
      if (S.cv === 'hist') { S.hist = null; draw(); try { S.hist = await rpc('ruh_acc_uploads', { p_test: !viewReal() }); } catch { S.hist = []; } draw(); } else loadReps(); });
    on('[data-cvclose]', () => { S.cv = ''; draw(); });
    on('[data-repnew]', () => { S.rep = { freq: 'Monthly' }; draw(); window.scrollTo(0, 0); });
    on('[data-repopen]', (b) => { S.rep = { ...(S.reps || []).find((r) => r.id === b.dataset.repopen) }; draw(); window.scrollTo(0, 0); });
    on('[data-repclose]', () => { S.rep = null; draw(); });
    on('[data-rpf]', (b) => { S.rep.freq = b.dataset.rpf; root.querySelectorAll('[data-rpf]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-repoff]', async (b) => { const [id, act] = b.dataset.repoff.split('|'); if (act === 'off' && !await sure(L('wOff'))) return;
      if (await after(await sv('ruh_acc_report_save', { p: { act, id } }, b))) loadReps(); });
    on('[data-repsave]', async (b) => { const p = { id: S.rep.id || '', freq: S.rep.freq || 'Monthly' };
      ['report', 'for', 'due_day', 'owner', 'match', 'must', 'where', 'where_hi', 'where_bn', 'steps', 'steps_hi', 'steps_bn', 'pics', 'note'].forEach((k) => { p[k] = val('rp_' + k); });
      if (await after(await sv('ruh_acc_report_save', { p }, b))) { S.rep = null; loadReps(); } });
    const sm = root.querySelector('#sm'); if (sm) sm.onchange = () => { S.month = sm.value; draw(); };
    on('[data-side]', async (b) => { S.side = b.dataset.side; S.q = ''; S.party = null; S.em = '';
      if (S.side === 'Coll') { draw(); try { S.coll = await rpc('ruh_acc_collect'); } catch { } return draw(); }
      if (S.side === 'Months') { draw(); try { S.erp = await rpc('ruh_acc_erp', { p_view: 'months' }); } catch { } return draw(); }
      if (S.side === 'Bills') { draw(); try { S.bills = await rpc('ruh_acc_bills'); } catch { } return draw(); }
      S.led = null; draw(); try { S.led = await rpc('ruh_acc_ledgers', { p_side: S.side }); } catch { } draw(); });
    on('[data-ck]', (b) => openParty((S.coll.rows || []).find((x) => x.key === b.dataset.ck), true));
    const eload = async () => { S.elist = null; draw(); try { S.elist = await rpc('ruh_acc_erp', { p_view: S.ev, p_month: S.em }); } catch { S.elist = []; } draw(); };
    on('[data-em]', (b) => { S.em = b.dataset.em; S.ev = 'sales'; eload(); });
    on('[data-ev]', (b) => { S.ev = b.dataset.ev; eload(); });
    on('[data-eback]', () => { S.em = ''; draw(); });
    on('[data-pk]', (b) => openParty((S.led.rows || []).find((r) => r.key === b.dataset.pk), false));
    root.querySelectorAll('#lf, #lt').forEach((x) => { x.onchange = () => loadLedger(); });
    on('[data-lpdf]', () => { const g = S.lg; if (!g) return; const rows = ledgerRows();
      printPaper(`${L('ledger')} · ${fmtName(g.p || S.party.p)} · ${fmtDate(g.from)} – ${fmtDate(g.to)}`, `<table style="width:100%;border-collapse:collapse;font-size:12px">${rows.map((r, ri) =>
        `<tr>${r.map((c, i) => `<td style="padding:3px 6px;border-bottom:1px solid var(--info-soft);${(ri === 0 || (ri > 0 && !rows[ri - 1].length)) ? 'font-weight:700;border-bottom:1.5px solid var(--maroon);' + (i >= r.length - 3 ? 'text-align:right;' : '') : ''}${i >= r.length - 3 && typeof c === 'number' ? 'text-align:right' : ''}">${esc(typeof c === 'number' ? fmtNum(c) : String(c ?? ''))}</td>`).join('')}</tr>`).join('')}</table>
        <p style="font-size:12px">${esc(L('closingX'))}: ${esc(bal(g.books_balance))}</p>`); });
    on('[data-lxls]', () => { const g = S.lg; if (!g) return; const csv = [['Ruh — ' + L('ledger'), g.p || S.party.p, g.from + ' to ' + g.to], [], ...ledgerRows(), [], [L('closingX'), '', '', '', Math.round(g.books_balance || 0)]]
        .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = `Ruh ledger ${String(g.p || S.party.p).replace(/[^\w -]/g, '')}.csv`; a.click(); });
    on('[data-back]', () => { S.party = null; draw(); });
    const lq = root.querySelector('#lq');
    if (lq) lq.oninput = () => { S.q = lq.value; softly('#lq', draw); const n = root.querySelector('#lq'); if (n === lq) return; n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const load = async () => { try { S.d = await rpc(viewReal() ? 'ruh_acc_home' : 'ruh_acc_home_test'); LS.put('ruh.acc', S.d); } catch { }
    if (viewReal() && S.tab !== 'exp' && S.tab !== 'kar') { try { const c = await rpc('ruh_expand_cover'); if (c && c.today) S.cover = c; } catch { } } if (!typing() && !S.files.length && !formOpen()) draw(); };
  // deep link: on cold load + Back, open the sub-tab named in the URL by clicking its button (so the tab's own loader runs) — Ankit 22 Dec
  const onRoute = (e) => { if (!e.detail || e.detail.app !== 'accounts') return; const it = e.detail.item || [];
    if (e.detail.tab === 'led' && !it[1] && S.tab === 'led' && S.party) { S.party = null; draw(); }   // Back from a party's ledger
    if (e.detail.tab === 'led' && it[0] && it[1] === 'p' && it[2]) { const side = it[0], key = it[2], t0 = Date.now(); let tapped = false;   // a link to one party's ledger (Ankit 27 Dec 2026): opened once the tab and that side's list have come (tries for 7 s)
      const go = () => { if ((S.party && S.party.key === key) || Date.now() > t0 + 7000) return;
        if (S.tab === 'led') { if (S.side !== side) { const sb = document.querySelector(`[data-side="${window.CSS.escape(side)}"]`); if (sb && !tapped) { tapped = true; sb.click(); } }
          else { const rows = side === 'Coll' ? (S.coll && S.coll.rows) : (S.led && S.led.rows), r = rows && rows.find((x) => x.key === key); if (r) return openParty(r, side === 'Coll'); if (rows) return; } }
        setTimeout(go, 300); }; go(); }
    const sub = it[0]; if (!sub) return;
    const nav = document.querySelector('.rh-nav button.on[data-tab]'); const tab = nav && nav.dataset ? nav.dataset.tab : '';   // read the live DOM, not a possibly-stale mount closure
    const attr = tab === 'led' ? 'data-side' : tab === 'more' ? 'data-msub' : tab === 'exp' ? 'data-ef' : ''; if (!attr) return;
    const btn = document.querySelector(`[${attr}="${window.CSS.escape(sub)}"]`); if (btn && !btn.classList.contains('on')) btn.click();
  };
  try { if (window.__ruhAccRoute) removeEventListener('ruh:route', window.__ruhAccRoute); window.__ruhAccRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#ach')) return clearInterval(timer); if (!typing() && !S.files.length && !formOpen()) load(); }, 30000);
}
