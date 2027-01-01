// Health Check — server side (rulebook "Rulebook – Health Check"; H16, 30 Nov 2026 night). Super Admins only.
// Today (live: reported, for you, the others) · Problems (owner + status) · System (timers + speed). (Sync tab removed 26 Dec 2026: the Google Sheets copy was retired on 21 Dec.) The night check (health.run) fills everything; this screen only
// reads saved results, so it opens fast. Changes: owner / status / note on a problem (Super Admin, through ruh_save).
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml, icon, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { toast, printPaper } from '../../shared/ui.js';
import { save } from '../../shared/save.js';
import { fmtNum, fmtTime, fmtDate } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Health Check', auto: 'Automatic', look: 'Needs a look', blip: 'Google did not answer, will retry', notCopied: 'Some tabs not copied', noPerm: 'No permission to read the sheet', todoServer: 'tell the server team', lateTodo: 'Not checked for 9 hours — tell the server team', daily: 'daily', weekly: 'some days', every: 'every', hourly: 'every hour', filter: 'Filter', all: 'All', upd: 'Updated', rep: 'Report', probs: 'Problems', apps: 'Sync', jobs: 'Timers', speed: 'Speed', red: 'Red', amber: 'Amber',
    ok: 'OK', late: 'Late', looked: 'Looked', copied: 'Copied', tabs: 'sheets', fails: 'Failed 24 h', check: 'Check now', ms: 'sec', none: 'Nothing here',
    allok: 'All OK', fixedN: 'Fixed', newN: 'New', staff: 'Stops staff work', newL: 'New since yesterday', owners: 'Who has what', slow: 'Slow screens', verLive: 'App version live', verBehind: '%n on an older version', ppl: 'phones',
    night: 'Night check', noRep: 'No report yet', make: 'Make report', share: 'Share', print: 'Print', open: 'Open', doing: 'Doing',
    today: 'Today', sys: 'System', forYou: 'For you', reported: 'Reported', goB: 'Open', doneB: 'Done', whatFix: 'What was done?',
    t: { photo_job: 'Add a design photo for these jobs in Photo Upload.', photo_po: 'Add a design photo for these PO designs in Photo Upload.', stock_neg: 'Stock is below zero. Upload a fresh stock report.',
      design_not_plain: 'Design numbers should be numbers only. Rename or archive these.', party_supplier: 'Add this supplier to the Suppliers list in Ruh Central.', party_os: 'These dues names are not in the party list. Match them.',
      party_agent: 'These agent parties are not matched to a customer. Match them.', slow: 'This screen is slow. The server team makes it faster.', job_off: 'A timer is switched off. Ask the server team.',
      job_failed: 'A timer failed. Ask the server team.', backup_late: 'Last night backup did not finish. Tell the server team now.', recv_over_given: 'More pieces received than given. Check this slip.',
      po_over: 'More received than ordered. Check this receipt.', amt_ne: 'Amount does not match quantity × rate. Check the entry.', dups: 'Possible copies. Keep one, archive the other.', breaks: 'This screen gave an error. Tell the server team.' },
    speedWait: 'Checking — about 2 minutes', notTimed: 'Not timed from here', fixed: 'Fixed', ignored: 'Not a problem', reopen: 'Open again', owner: 'Owner', note: 'Note', saveB: 'Save', saved: 'Saved', off: 'Off', diff: 'Lines not matching', runs: 'Checks', k: { night: 'Night', quick: 'Quick', speed: 'Speed' }, found: 'found', closed: 'closed',
    h1: 'The night check runs at 2:40 am and the report is ready at 7 am. Green = fine. Red = stops staff work. Fixed problems close by themselves when the next check does not find them.',
    a: { Sync: 'Sync', Jobs: 'Jobs', Reports: 'Staff reports', Copies: 'Copies', Speed: 'Speed', Data: 'Data', Photos: 'Photos', Parties: 'Parties', 'App check': 'App checks' },
    c: { sync_red: 'Sync failed', sync_late: 'Sync late', rows_diff: 'Lines not matching sheet / server', job_failed: 'Timer failed', job_off: 'Timer off',
      timer_missing: 'Health timer missing', staff_reports: 'Staff reported problems', dups: 'Possible copies', slow: 'Slow screen (over 1 s)', breaks: 'Screen breaks',
      recv_over_given: 'Received more than given', po_over: 'Received more than ordered', amt_ne: 'Amount is not qty × rate', rcpt_orphan: 'Receipt without PO line',
      move_orphan: 'Slip without job card', stock_neg: 'Stock below zero', design_not_plain: 'Design numbers not plain', photo_job: 'Open jobs without photo',
      photo_po: 'Open PO lines without photo', party_agent: 'Agent parties not matched', party_os: 'Dues parties not matched', party_supplier: 'Suppliers not matched', app_check: 'App check' } },
  hi: { title: 'हेल्थ चेक', auto: 'अपने आप', look: 'देखना है', blip: 'Google ने जवाब नहीं दिया, फिर कोशिश होगी', notCopied: 'कुछ टैब कॉपी नहीं हुए', noPerm: 'शीट पढ़ने की अनुमति नहीं', todoServer: 'सर्वर टीम को बताएँ', lateTodo: '9 घंटे से जाँच नहीं — सर्वर टीम को बताएँ', daily: 'रोज़', weekly: 'कुछ दिन', every: 'हर', hourly: 'हर घंटे', filter: 'फ़िल्टर', all: 'सभी', upd: 'अपडेट', rep: 'रिपोर्ट', probs: 'समस्याएँ', apps: 'सिंक', jobs: 'टाइमर', speed: 'स्पीड', red: 'लाल', amber: 'पीला',
    ok: 'ठीक', late: 'देर', looked: 'देखा', copied: 'कॉपी', tabs: 'शीट', fails: '24 घं. में फ़ेल', check: 'अभी जाँचें', ms: 'सेकंड', none: 'कुछ नहीं',
    allok: 'सब ठीक', fixedN: 'ठीक हुए', newN: 'नए', staff: 'स्टाफ़ का काम रुका', newL: 'कल से नए', owners: 'किसके पास क्या', slow: 'धीमी स्क्रीन', verLive: 'ऐप का चालू वर्ज़न', verBehind: '%n पुराने वर्ज़न पर', ppl: 'फ़ोन',
    night: 'रात की जाँच', noRep: 'अभी रिपोर्ट नहीं', make: 'रिपोर्ट बनाएँ', share: 'भेजें', print: 'प्रिंट', open: 'खुला', doing: 'चल रहा',
    today: 'आज', sys: 'सिस्टम', forYou: 'आपके लिए', reported: 'शिकायत', goB: 'खोलें', doneB: 'हो गया', whatFix: 'क्या किया गया?',
    t: { photo_job: 'इन जॉब की डिज़ाइन फ़ोटो, फ़ोटो अपलोड में डालें।', photo_po: 'इन PO डिज़ाइन की फ़ोटो, फ़ोटो अपलोड में डालें।', stock_neg: 'स्टॉक शून्य से कम है। नई स्टॉक रिपोर्ट अपलोड करें।',
      design_not_plain: 'डिज़ाइन नंबर सिर्फ़ अंक हों। इन्हें बदलें या आर्काइव करें।', party_supplier: 'यह सप्लायर रूह सेंट्रल की सप्लायर सूची में जोड़ें।', party_os: 'ये बकाया नाम पार्टी सूची में नहीं हैं। मिलान करें।',
      party_agent: 'ये एजेंट पार्टियाँ ग्राहक से नहीं जुड़ीं। मिलान करें।', slow: 'यह स्क्रीन धीमी है। सर्वर टीम तेज़ करेगी।', job_off: 'एक टाइमर बंद है। सर्वर टीम से पूछें।',
      job_failed: 'एक टाइमर फ़ेल हुआ। सर्वर टीम से पूछें।', backup_late: 'रात का बैकअप पूरा नहीं हुआ। सर्वर टीम को अभी बताएँ।', recv_over_given: 'दिए से ज़्यादा पीस मिले। यह स्लिप जाँचें।',
      po_over: 'ऑर्डर से ज़्यादा माल आया। यह रसीद जाँचें।', amt_ne: 'रकम, मात्रा × रेट से नहीं मिलती। एंट्री जाँचें।', dups: 'शायद दोहराव है। एक रखें, दूसरा आर्काइव करें।', breaks: 'इस स्क्रीन में गड़बड़ी आई। सर्वर टीम को बताएँ।' },
    speedWait: 'जाँच चल रही है — लगभग 2 मिनट', notTimed: 'यहाँ से नापा नहीं गया', fixed: 'ठीक हुआ', ignored: 'समस्या नहीं', reopen: 'फिर खोलें', owner: 'ज़िम्मेदार', note: 'नोट', saveB: 'सेव', saved: 'सेव हुआ', off: 'बंद', diff: 'लाइन मेल नहीं', runs: 'जाँच', k: { night: 'रात', quick: 'जल्दी', speed: 'स्पीड' }, found: 'मिलीं', closed: 'बंद',
    h1: 'रात 2:40 बजे जाँच चलती है, सुबह 7 बजे रिपोर्ट तैयार। हरा = ठीक। लाल = स्टाफ़ का काम रुका। अगली जाँच में न मिले तो समस्या अपने आप बंद।',
    a: { Sync: 'सिंक', Jobs: 'जॉब', Reports: 'स्टाफ़ रिपोर्ट', Copies: 'कॉपी', Speed: 'स्पीड', Data: 'डेटा', Photos: 'फ़ोटो', Parties: 'पार्टी', 'App check': 'ऐप जाँच' },
    c: { sync_red: 'सिंक फ़ेल', sync_late: 'सिंक देर से', rows_diff: 'शीट / सर्वर लाइन मेल नहीं', job_failed: 'टाइमर फ़ेल', job_off: 'टाइमर बंद',
      timer_missing: 'हेल्थ टाइमर नहीं', staff_reports: 'स्टाफ़ ने बताई समस्या', dups: 'शायद दोहराए', slow: 'धीमी स्क्रीन (1 s से ज़्यादा)', breaks: 'स्क्रीन टूटी',
      recv_over_given: 'दिए से ज़्यादा मिला', po_over: 'ऑर्डर से ज़्यादा मिला', amt_ne: 'रकम ≠ मात्रा × रेट', rcpt_orphan: 'PO लाइन बिना रसीद',
      move_orphan: 'जॉब कार्ड बिना स्लिप', stock_neg: 'स्टॉक शून्य से कम', design_not_plain: 'डिज़ाइन नंबर साफ़ नहीं', photo_job: 'खुले जॉब बिना फ़ोटो',
      photo_po: 'खुली PO लाइन बिना फ़ोटो', party_agent: 'एजेंट पार्टी नहीं मिली', party_os: 'बकाया पार्टी नहीं मिली', party_supplier: 'सप्लायर नहीं मिला', app_check: 'ऐप जाँच' } },
  bn: { title: 'হেলথ চেক', auto: 'নিজে থেকে', look: 'দেখা দরকার', blip: 'Google উত্তর দেয়নি, আবার চেষ্টা হবে', notCopied: 'কিছু ট্যাব কপি হয়নি', noPerm: 'শিট পড়ার অনুমতি নেই', todoServer: 'সার্ভার টিমকে জানান', lateTodo: '9 ঘণ্টা দেখা হয়নি — সার্ভার টিমকে জানান', daily: 'রোজ', weekly: 'কিছু দিন', every: 'প্রতি', hourly: 'প্রতি ঘণ্টা', filter: 'ফিল্টার', all: 'সব', upd: 'আপডেট', rep: 'রিপোর্ট', probs: 'সমস্যা', apps: 'সিঙ্ক', jobs: 'টাইমার', speed: 'স্পিড', red: 'লাল', amber: 'হলুদ',
    ok: 'ঠিক', late: 'দেরি', looked: 'দেখা', copied: 'কপি', tabs: 'শিট', fails: '২৪ ঘণ্টায় ফেল', check: 'এখন দেখুন', ms: 'সেকেন্ড', none: 'কিছু নেই',
    allok: 'সব ঠিক', fixedN: 'ঠিক হয়েছে', newN: 'নতুন', staff: 'স্টাফের কাজ আটকে', newL: 'কাল থেকে নতুন', owners: 'কার কাছে কী', slow: 'ধীর স্ক্রিন', verLive: 'অ্যাপের চালু ভার্সন', verBehind: '%n পুরনো ভার্সনে', ppl: 'ফোন',
    night: 'রাতের চেক', noRep: 'এখনও রিপোর্ট নেই', make: 'রিপোর্ট বানান', share: 'পাঠান', print: 'প্রিন্ট', open: 'খোলা', doing: 'চলছে',
    today: 'আজ', sys: 'সিস্টেম', forYou: 'আপনার জন্য', reported: 'অভিযোগ', goB: 'খুলুন', doneB: 'হয়ে গেছে', whatFix: 'কী করা হয়েছে?',
    t: { photo_job: 'এই জবগুলোর ডিজাইন ছবি ফটো আপলোডে দিন।', photo_po: 'এই PO ডিজাইনগুলোর ছবি ফটো আপলোডে দিন।', stock_neg: 'স্টক শূন্যের নিচে। নতুন স্টক রিপোর্ট আপলোড করুন।',
      design_not_plain: 'ডিজাইন নম্বর শুধু সংখ্যা হবে। এগুলো বদলান বা আর্কাইভ করুন।', party_supplier: 'এই সাপ্লায়ার রুহ সেন্ট্রালের সাপ্লায়ার তালিকায় যোগ করুন।', party_os: 'এই বকেয়া নামগুলো পার্টি তালিকায় নেই। মিলিয়ে দিন।',
      party_agent: 'এই এজেন্ট পার্টিগুলো গ্রাহকের সঙ্গে মেলেনি। মিলিয়ে দিন।', slow: 'এই স্ক্রিন ধীর। সার্ভার টিম দ্রুত করবে।', job_off: 'একটি টাইমার বন্ধ। সার্ভার টিমকে জিজ্ঞাসা করুন।',
      job_failed: 'একটি টাইমার ফেল করেছে। সার্ভার টিমকে জিজ্ঞাসা করুন।', backup_late: 'রাতের ব্যাকআপ শেষ হয়নি। সার্ভার টিমকে এখনই জানান।', recv_over_given: 'দেওয়ার চেয়ে বেশি পিস এসেছে। এই স্লিপ দেখুন।',
      po_over: 'অর্ডারের চেয়ে বেশি এসেছে। এই রসিদ দেখুন।', amt_ne: 'টাকা, পরিমাণ × রেটের সঙ্গে মিলছে না। এন্ট্রি দেখুন।', dups: 'হয়তো কপি। একটি রাখুন, অন্যটি আর্কাইভ করুন।', breaks: 'এই স্ক্রিনে সমস্যা হয়েছে। সার্ভার টিমকে জানান।' },
    speedWait: 'চেক চলছে — প্রায় 2 মিনিট', notTimed: 'এখান থেকে মাপা যায়নি', fixed: 'ঠিক হয়েছে', ignored: 'সমস্যা নয়', reopen: 'আবার খুলুন', owner: 'দায়িত্বে', note: 'নোট', saveB: 'সেভ', saved: 'সেভ হয়েছে', off: 'বন্ধ', diff: 'লাইন মিলছে না', runs: 'চেক', k: { night: 'রাত', quick: 'দ্রুত', speed: 'স্পিড' }, found: 'পাওয়া', closed: 'বন্ধ',
    h1: 'রাত 2:40-এ চেক চলে, সকাল 7টায় রিপোর্ট তৈরি। সবুজ = ঠিক। লাল = স্টাফের কাজ আটকে। পরের চেকে না পেলে সমস্যা নিজে বন্ধ হয়।',
    a: { Sync: 'সিঙ্ক', Jobs: 'জব', Reports: 'স্টাফ রিপোর্ট', Copies: 'কপি', Speed: 'স্পিড', Data: 'ডেটা', Photos: 'ছবি', Parties: 'পার্টি', 'App check': 'অ্যাপ চেক' },
    c: { sync_red: 'সিঙ্ক ফেল', sync_late: 'সিঙ্ক দেরিতে', rows_diff: 'শিট / সার্ভার লাইন মিলছে না', job_failed: 'টাইমার ফেল', job_off: 'টাইমার বন্ধ',
      timer_missing: 'হেলথ টাইমার নেই', staff_reports: 'স্টাফ সমস্যা জানিয়েছে', dups: 'হয়তো কপি', slow: 'ধীর স্ক্রিন (1 s-এর বেশি)', breaks: 'স্ক্রিন ভাঙা',
      recv_over_given: 'দেওয়ার চেয়ে বেশি এসেছে', po_over: 'অর্ডারের চেয়ে বেশি এসেছে', amt_ne: 'টাকা ≠ পরিমাণ × রেট', rcpt_orphan: 'PO লাইন ছাড়া রসিদ',
      move_orphan: 'জব কার্ড ছাড়া স্লিপ', stock_neg: 'স্টক শূন্যের নিচে', design_not_plain: 'ডিজাইন নম্বর পরিষ্কার নয়', photo_job: 'খোলা জব ছবি ছাড়া',
      photo_po: 'খোলা PO লাইন ছবি ছাড়া', party_agent: 'এজেন্ট পার্টি মেলেনি', party_os: 'বকেয়া পার্টি মেলেনি', party_supplier: 'সাপ্লায়ার মেলেনি', app_check: 'অ্যাপ চেক' } },
};
const L = pick(W);
const CK = (k) => L('c')[k] || k;
const AR = (k) => L('a')[k] || k;
// H16 (T4 02:52): the DAY in India time too; plain names / reasons / timer words for staff (class 6–10)
const istDay = (t) => { const d = new Date(t); return isNaN(d) ? '' : new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10); };
const when = (t) => (t ? `${fmtDate(istDay(t))} ${fmtTime(t)}` : '—');
const APPN = { purchase: 'PO', 'agent-map': 'Agent Map', 'master-links': 'Master Links', 'business-analysis': 'Business Analysis', 'photo-upload': 'Photo Upload',
  'price-list': 'Price List', 'ba-refresh': 'Business Analysis refresh', 'prod-check': 'Production check', 'sync-complete-check': 'Sync check',
  'preorder-not-taken': 'Pre-orders not taken', 'task-repeats': 'Repeat tasks', 'health-night': 'Health night check', 'health-report': 'Health 7 am report' };
const appName = (a) => APPN[a] || String(a || '').replace(/[-_]+/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
const jobName = (j) => { const m = String(j || '').replace(/^ruh-/, ''); return /^sync-/.test(m) && !APPN[m] ? `Sync · ${appName(m.slice(5))}` : appName(m); };
const doorName = (d) => String(d || '').replace(/^ruh_(acc|agent|ba|collect|cust|ml|parcels|photo|pl|po|prod|sales|tasks?|vendor)(_|$)/, '').replace(/^ruh_/, '').replace(/_/g, ' ') || 'home';
const plainErr = (m) => { const t = String(m || '');
  if (/\b503\b|unavailable|timed? ?out|rate limit|try again|deadline/i.test(t)) return L('blip');
  if (/not copied/i.test(t)) return L('notCopied');
  if (/permission|forbidden|\b403\b/i.test(t)) return L('noPerm');
  return t.replace(/\{.*\}/s, '').replace(/^\([^)]*\)\s*·?\s*/, '').replace(/Error:\s*/i, '').trim().slice(0, 80) || L('look'); };
const hm = (t) => { const H = Math.floor(t / 60), M = String(t % 60).padStart(2, '0'); return `${H % 12 || 12}:${M} ${H < 12 ? 'am' : 'pm'}`; };
const cronText = (c) => { const [mi, ho, dm, mo, dw] = String(c || '').trim().split(/\s+/); if (!mi || dm !== '*' || mo !== '*') return c || '';
  const ms = mi.split(',').map(Number), hs = ho === '*' ? null : ho.split(',').map(Number); if (ms.some(isNaN) || (hs && hs.some(isNaN))) return c;
  if (!hs) return ms.length > 1 ? `${L('every')} ${60 / ms.length} min` : L('hourly');
  return `${dw === '*' ? L('daily') : L('weekly')} ${hs.flatMap((h) => ms.map((m) => (h * 60 + m + 330) % 1440)).sort((a, b) => a - b).map(hm).join(', ')}`; };
const detCut = (p) => { const t = plainDet(p), a = t.split(', '); return a.length > 14 ? [a.slice(0, 12).join(', '), a.slice(12)] : [t, null]; };   // a long list of names: 12 on screen, the rest behind a tap
const plainDet = (p) => (/^(sync_red|job_failed|breaks)$/.test(p.check_name || p.check) ? plainErr(p.details) : String(p.details || ''));
const what = (p) => (p.check_name === 'app_check' ? p.ref : CK(p.check_name || p.check));
const secs = (ms) => `${fmtNum(Math.round((Number(ms) || 0) / 100) / 10)} ${L('ms')}`;   // 1361 ms → '1.4 sec' (plain words)
const HINT = (p) => (L('t') || {})[p.check_name || p.check] || '';   // one plain line: what to do
const GOTO = { photo_job: '/photos/todo', photo_po: '/photos/todo', stock_neg: '/pricelist', design_not_plain: '/central', party_supplier: '/central', dups: '/central',
  party_os: '/accounts/led', recv_over_given: '/production', move_orphan: '/production', po_over: '/purchase', rcpt_orphan: '/purchase' };
const goOf = (p) => (p.check_name === 'amt_ne' ? (/^prod/i.test(p.app) ? '/production' : '/purchase') : GOTO[p.check_name] || '');   // the screen where it is fixed
const STATUS = { Open: 'open', Doing: 'doing', Fixed: 'fixed', Ignored: 'ignored' };

/** the 7 am report as plain lines (share / print use the same words as the screen) */
function reportLines(r) {
  const b = r.body || {}, out = [`Ruh ${L('title')} · ${fmtDate(r.day)}`, `${L('red')} ${fmtNum(b.red)} · ${L('amber')} ${fmtNum(b.amber)} · ${L('fixedN')} ${fmtNum(b.fixed_n)}`];
  const sec = (head, list, f) => { if (list && list.length) { out.push('', head); list.forEach((x) => out.push('- ' + f(x))); } };
  sec(L('staff'), b.staff, (x) => dots(appName(x.app), x.check === 'app_check' ? x.ref : CK(x.check), plainDet(x)));
  sec(L('newL'), b.new, (x) => dots(appName(x.app), x.check === 'app_check' ? x.ref : CK(x.check), fmtNum(x.count)));
  sec(L('owners'), b.owners, (x) => dots(x.owner, `${L('red')} ${fmtNum(x.red)}`, `${L('amber')} ${fmtNum(x.amber)}`));
  sec(L('slow'), b.slow, (x) => dots(appName(x.app), doorName(x.door), secs(x.ms)));
  return out;
}


// ---------- look (L9, 1 Dec 2026): Ruh Look Spec — cream page, white 12 px cards, one number per card, one row of tabs,
// filters behind one button, one main button (top-right on PC, sticky bottom on phone), Share / Print in the ⋯ menu. Screen only. ----------
const CSS = `<style>
.hc-main{padding:16px 12px 24px;max-width:1100px;margin:0 auto;display:grid;gap:16px;align-content:start;min-width:0}
@media(min-width:900px){.hc-main{max-width:1100px;padding:20px 24px 40px}}
.hc-h{display:flex;align-items:center;gap:10px;min-height:40px;flex-wrap:wrap}
.hc-h h2{font-size:20px;font-weight:600;flex:1;min-width:0;margin:0}
.hc-h h2::after{content:'';display:block;width:28px;height:2px;border-radius:2px;background:var(--gold);margin-top:8px}
.hc-ic{width:34px;height:34px;border-radius:10px;background:var(--maroon-soft);color:var(--maroon);display:inline-grid;place-items:center;flex:none;font:600 14px var(--sans)}
.hc-ic .ic{color:inherit}.hc-ic.rd{background:var(--red-soft);color:var(--red)}.hc-ic.am{background:var(--amber-soft);color:var(--amber)}.hc-ic.gr{background:var(--green-soft);color:var(--green)}
.hc-lead{display:flex;align-items:center;gap:12px;min-width:0}
.hc-main .lc-1>.hc-tt{display:flex;align-items:center;gap:12px}
.hc-h .rmenu>summary{min-height:40px}
.hc-sub{font-size:13px;color:var(--mute);margin-top:-8px}
.hc-sub b{color:var(--ink);font-weight:600}
.hc-seg{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--sand);flex:1;min-width:0}
.hc-seg::-webkit-scrollbar{display:none}
.hc-seg button{min-height:40px;padding:0 14px;border-radius:0;color:var(--mute);font-size:14px;white-space:nowrap;flex:none;background:transparent}
.hc-seg button.on{color:var(--maroon);box-shadow:inset 0 -2px 0 var(--maroon);font-weight:600}
.hc-tools{display:flex;gap:8px;align-items:flex-end;min-width:0}
.hc-filter{position:relative;flex:none}
.hc-filter>summary{list-style:none;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;background:var(--card);box-shadow:var(--shadow);color:var(--ink);cursor:pointer;white-space:nowrap;font-size:14px}
.hc-filter>summary::-webkit-details-marker{display:none}
.hc-more{font-size:12px;color:var(--mute);overflow-wrap:anywhere}.hc-more>summary{cursor:pointer;color:var(--maroon);font-weight:600;min-height:28px;display:inline-flex;align-items:center}.hc-nt{margin:10px 2px}
.hc-filter>summary b{color:var(--maroon);font-weight:600}
.hc-filter>div{position:absolute;right:0;top:calc(100% + 6px);z-index:5;background:var(--card);border-radius:12px;box-shadow:0 8px 30px rgba(43,36,33,.14);padding:12px;display:flex;flex-wrap:wrap;gap:8px;width:max-content;max-width:min(320px,88vw)}
.hc-filter .chip{flex:none;min-height:36px}
.hc-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
@media(max-width:640px){.hc-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
.hc-kpi{background:var(--card);position:relative;border-radius:12px;box-shadow:var(--shadow);padding:14px 16px;display:grid;gap:4px;align-content:start;text-align:left;min-height:0;height:auto;color:var(--ink);min-width:0}
button.hc-kpi:hover{box-shadow:0 0 0 1px var(--sand),var(--shadow)}
.hc-kpi span{font-size:13px;color:var(--mute)}
.hc-kpi b{font:600 26px/1.15 var(--sans);font-variant-numeric:tabular-nums}
.hc-kpi span{display:flex;align-items:center;gap:10px}.hc-kpi b{margin-top:6px}.hc-kpi i{font-style:normal;font-size:12px;color:var(--mute)}
.hc-kpi.red b{color:var(--red)}.hc-kpi.amber b{color:var(--amber)}.hc-kpi.zero b{color:var(--faint)}
.hc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.hc-grid>.wide{grid-column:1/-1}
@media(max-width:899px){.hc-grid{grid-template-columns:minmax(0,1fr)}}
.hc-card{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:18px;display:grid;gap:12px;min-width:0;align-content:start}
.hc-card>h3{font-size:15px;font-weight:600;display:flex;align-items:center;gap:10px;margin:0}
.hc-card>h3 em{margin-left:auto;font-style:normal;font-weight:400;font-size:13px;color:var(--mute)}
.hc-card.hc-red{box-shadow:inset 3px 0 0 var(--red),var(--shadow)}
@media(max-width:640px){.hc-card{padding:16px}}
.hc-rows{display:grid}
.hc-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;padding:10px 0;border-bottom:1px solid var(--line);align-items:center}
.hc-row:first-child{padding-top:0}.hc-row:last-child{border-bottom:0;padding-bottom:0}
.hc-row>div{min-width:0;font-size:14px;overflow-wrap:anywhere}
.hc-row>div b{font-weight:600}
.hc-row>span{display:flex;gap:6px;align-items:center;justify-content:flex-end;font:600 14px var(--sans);font-variant-numeric:tabular-nums;white-space:nowrap}
.hc-row>p{grid-column:1/-1;margin:0;font-size:12px;color:var(--mute);overflow-wrap:anywhere}
.hc-bar{grid-column:1/-1;display:block;height:6px;border-radius:3px;background:var(--green-soft);overflow:hidden}
.hc-bar>i{display:block;height:100%;background:var(--maroon);border-radius:3px}
.hc-main .lc{border-radius:12px;padding:14px 16px}
.hc-tt{flex:1;min-width:0;overflow-wrap:anywhere}
.hc-tt b{font-weight:600}
.hc-row .hc-q{min-height:30px;padding:0 10px}
.hc-q{min-height:34px;padding:0 14px;border:1px solid var(--maroon);color:var(--maroon);background:var(--card);white-space:nowrap;font-size:13px}
.hc-list{display:grid;gap:10px}
@media(max-width:899px){.hc-h .btn-main{display:none}.hc-foot{position:sticky;bottom:calc(84px + env(safe-area-inset-bottom));z-index:4}.hc-foot .btn-main{width:100%;box-shadow:0 6px 20px rgba(107,30,50,.25)}}
@media(min-width:900px){.hc-foot{display:none}}
.hc-empty{display:flex;align-items:center;justify-content:center;gap:10px;color:var(--mute);font-size:14px;padding:28px 12px;text-align:center}
.hc-empty .ic{color:var(--faint);flex:none}
.hc-ok{display:grid;justify-items:center;gap:8px;padding:28px 12px;color:var(--green);font-size:15px;font-weight:600}
.hc-sk{display:grid;gap:12px}
.hc-sk i{display:block;height:84px;border-radius:12px;background:linear-gradient(90deg,var(--tint) 0,var(--ivory) 50%,var(--tint) 100%);background-size:200% 100%;animation:hc-sh 1.2s linear infinite}
.hc-sk i:first-child{height:40px;width:40%}
@keyframes hc-sh{from{background-position:200% 0}to{background-position:-200% 0}}
.hc-sheet .card{max-width:560px;margin:12px auto;width:calc(100% - 24px)}
.hc-sheet input{width:100%}
</style>`;
const ibx = (k, tone = '', sz = 18) => `<span class="hc-ic ${tone}">${icon(k, sz)}</span>`;   // maroon-tinted rounded icon (Ankit 02:43)
const hav = (name) => `<span class="hc-ic">${esc(String(name || '?').trim().slice(0, 1).toUpperCase())}</span>`;
const AIC = { Sync: 'list', Jobs: 'clock', Reports: 'flag', Copies: 'file', Speed: 'chart', Data: 'box', Photos: 'camera', Parties: 'users', 'App check': 'check' };
const hEmpty = (t = L('none')) => `<div class="hc-empty">${ibx('inbox', '', 20)}<span>${esc(t)}</span></div>`;
const hEmptyCard = (t) => `<section class="hc-card">${hEmpty(t)}</section>`;
const hSkel = () => '<div class="hc-sk"><i></i><i></i><i></i></div>';
const hHead = (title, right = '') => `<div class="hc-h"><h2>${esc(title)}</h2>${right}</div>`;
// 30 Dec 2026: the emergency copy of ALL code in Google Drive — last update, live version, file size, green / red (public.ruh_code_mirror)
const MW = { en: { t: 'Code backup in Drive', at: 'Last update', ver: 'Live version', size: 'File size', ok: 'Matches live', bad: 'Does not match', wait: 'Not set up yet', asked: 'Drive script last asked' },
  hi: { t: 'Drive में कोड बैकअप', at: 'आख़िरी अपडेट', ver: 'लाइव वर्शन', size: 'फ़ाइल साइज़', ok: 'लाइव से मिलता है', bad: 'मेल नहीं खाता', wait: 'अभी सेट नहीं', asked: 'Drive स्क्रिप्ट ने आख़िरी बार पूछा' },
  bn: { t: 'Drive-এ কোড ব্যাকআপ', at: 'শেষ আপডেট', ver: 'লাইভ ভার্সন', size: 'ফাইল সাইজ', ok: 'লাইভের সাথে মিলছে', bad: 'মিলছে না', wait: 'এখনও সেট হয়নি', asked: 'Drive স্ক্রিপ্ট শেষ জিজ্ঞেস করেছে' } };
const mirrorCard = (m) => { if (!m) return ''; const w = pick(MW), g = m.hash_match === 'green', grey = m.hash_match === 'grey';
  return `<section class="hc-card wide${g || grey ? '' : ' hc-red'}" data-mirror="${esc(m.hash_match || '')}"><h3>${ibx('file', g ? 'gr' : grey ? '' : 'rd')}<span>${esc(w('t'))}</span><em>${esc(grey ? w('wait') : g ? w('ok') : w('bad'))}</em></h3>
    <div class="hc-rows">${hRow(esc(w('at')), `<b>${esc(when(m.last_code_backup_at))}</b>`)}${hRow(esc(w('ver')), `<b>v${esc(m.live_version == null ? '—' : m.live_version)}</b>`)}${hRow(esc(w('size')), `<b>${fmtNum(Math.round((Number(m.drive_file_size) || 0) / 1024))} KB</b>`)}${hRow(esc(w('asked')), `<b>${esc(when(m.last_poll_at))}</b>`, g || grey ? '' : esc(m.why || ''))}</div></section>`; };
const hBox = (ic, title, body, o = {}) => `<section class="hc-card${o.cls ? ' ' + o.cls : ''}"><h3>${ibx(ic, o.tone || '')}<span>${esc(title)}</span>${o.note != null ? `<em>${o.note}</em>` : ''}</h3>${body}</section>`;
const hKpi = (label, n, tone, go, ic = 'flag', st = '') => `<${go ? `button data-go="${esc(go)}"` : 'div'} class="hc-kpi ${n ? tone || '' : 'zero'}"><span>${ibx(ic, n ? ({ red: 'rd', amber: 'am', green: 'gr' })[tone] || '' : '', 16)}${esc(label)}</span><b>${fmtNum(n || 0)}</b>${st ? `<i>${st}</i>` : ''}</${go ? 'button' : 'div'}>`;
const hRow = (left, right, sub = '', lead = '') => `<div class="hc-row"><div${lead ? ' class="hc-lead"' : ''}>${lead}${lead ? `<span style="min-width:0">${left}</span>` : left}</div><span>${right}</span>${sub ? `<p>${sub}</p>` : ''}</div>`;

export function openHealth(root, goHome, me) {
  const S = { d: LS.json('ruh.hc'), tab: 'rep', sys: 'jobs', probs: LS.json('ruh.hc.p'), openP: LS.json('ruh.hc.p'), rp: null, show: 'open', area: '', speed: null, sheet: null };
  const D = () => S.d || { apps: [], jobs: [], areas: [], open: {}, people: [] };

  const openList = () => (Array.isArray(S.openP) ? S.openP : []).filter((p) => p.check_name !== 'staff_reports');
  const rpOpen = () => (S.rp && Array.isArray(S.rp.rows) ? S.rp.rows : []).filter((x) => x.status === 'Open');
  const pRow = (p) => { const go = goOf(p);
    return hRow(`<b>${esc(appName(p.app))}</b> · ${esc(what(p))}${p.check_name === 'slow' ? ` · ${esc(doorName(p.ref))} ${esc(secs(p.count))}` : p.count > 1 ? ` · ${fmtNum(p.count)}` : ''}`,
      `${statusChip(p.severity === 'red' ? L('red') : L('amber'), p.severity === 'red' ? 'red' : 'amber')}${go ? `<button class="hc-q" data-goto="${esc(go)}">${esc(L('goB'))}</button>` : ''}`, esc(HINT(p))); };
  // Today: live — what was reported from a screen, what waits for you, what the others hold. One "All OK" when nothing is open.
  const repHtml = () => {
    const d = D(), o = d.open || {}, n = d.night, list = openList(), rp = rpOpen(), mine = String((me && me.name) || '');
    const owners = [...new Set(list.map((p) => p.owner || '—'))].sort((x, y) => (y === mine) - (x === mine) || x.localeCompare(y));
    const vr = S.ver && S.ver.ok && S.ver.live ? S.ver : null;
    const sub = dots(n ? `${L('night')} ${when(n.started_at)}` : '', vr ? `v${vr.live}` : '', vr && vr.behind ? L('verBehind').replace('%n', fmtNum(vr.behind)) : '');
    const kpis = `<div class="hc-kpis">${hKpi(L('red'), o.red || 0, 'red', 'probs', 'alert')}${hKpi(L('amber'), o.amber || 0, 'amber', 'probs', 'flag')}${hKpi(L('forYou'), list.filter((p) => p.owner === mine).length, 'amber', '', 'users')}${hKpi(L('reported'), rp.length, 'red', '', 'bell')}</div>`;
    const more = d.report ? menu('hc-rep', [{ label: L('share'), attr: 'data-share' }, { label: L('print'), attr: 'data-print' }]) : '';
    const rpCard = rp.length ? hBox('alert', L('reported'), `<div class="hc-rows">${rp.map((x) => hRow(`<b>${esc(appName(x.app))}</b> · ${esc(x.reason || '')}`,
      `<button class="hc-q" data-rpdone="${esc(x.id)}">${esc(L('doneB'))}</button><button class="hc-q" data-rpnot="${esc(x.id)}">${esc(L('ignored'))}</button>`,
      esc(dots(x.screen, x.name, when(x.created_at), x.note)))).join('')}</div>`, { cls: 'hc-red wide', tone: 'rd', note: fmtNum(rp.length) }) : '';
    const cards = owners.map((w) => { const a = list.filter((p) => (p.owner || '—') === w);
      return hBox('users', w === mine ? L('forYou') : w, `<div class="hc-rows">${a.map(pRow).join('')}</div>`, { cls: 'wide', note: fmtNum(a.length) }); });
    return `${hHead(L('today'), `<button class="btn-main" data-quick>${esc(L('check'))}</button>${more}`)}
      ${sub ? `<div class="hc-sub">${esc(sub)}</div>` : ''}${kpis}
      ${mirrorCard(S.mir)}
      ${S.openP === null ? hSkel() : rpCard || cards.length ? `<div class="hc-grid">${rpCard}${cards.join('')}</div>` : `<section class="hc-card"><div class="hc-ok">${ibx('check', 'gr', 22)}<span>${esc(L('allok'))}</span></div></section>`}
      <div class="hc-foot"><button class="btn-main big" data-quick>${esc(L('check'))}</button></div>${howTo(esc(L('h1')))}`;
  };

  const probCard = (p) => {
    const tone = p.status === 'Doing' ? 'amber' : p.status === 'Fixed' ? 'green' : p.status === 'Ignored' ? '' : p.severity === 'red' ? 'red' : 'amber';
    const chip = statusChip(p.status === 'Open' ? (p.severity === 'red' ? L('red') : L('amber')) : L(STATUS[p.status]), tone);
    const main = p.status === 'Open' ? `<button class="hc-q" data-set="${esc(p.id)}|Doing">${esc(L('doing'))}</button>`
      : p.status === 'Doing' ? `<button class="hc-q" data-set="${esc(p.id)}|Fixed">${esc(L('fixed'))}</button>`
        : `<button class="hc-q" data-set="${esc(p.id)}|Open">${esc(L('reopen'))}</button>`;
    const m = menu('hp' + p.id, [p.status !== 'Fixed' && { label: L('fixed'), attr: `data-set="${esc(p.id)}|Fixed"` },
      p.status !== 'Ignored' && { label: L('ignored'), attr: `data-set="${esc(p.id)}|Ignored"` },
      { label: L('owner'), attr: `data-owner="${esc(p.id)}"` }, { label: L('note'), attr: `data-note="${esc(p.id)}"` }]);
    return listCard({ title: `<span class="hc-tt">${ibx(AIC[p.area] || 'flag', tone === 'red' ? 'rd' : tone === 'amber' ? 'am' : tone === 'green' ? 'gr' : '')}<span><b>${esc(appName(p.app))}</b> · ${esc(what(p))}</span></span>`, status: chip, main, menu: m, attr: ` data-pid="${esc(p.id)}"`,
      sub: esc(dots(p.owner, p.count > 1 ? fmtNum(p.count) : '', p.check_name === 'app_check' ? '' : p.ref, fmtDate(istDay(p.first_seen)), detCut(p)[0]))
        + (detCut(p)[1] ? `<details class="hc-more"><summary>+${fmtNum(detCut(p)[1].length)}</summary>${esc(detCut(p)[1].join(', '))}</details>` : ''),
      extra: (HINT(p) ? `<div class="lc-2">${esc(HINT(p))}</div>` : '') + (p.note ? `<div class="lc-2"><b>${esc(L('note'))}:</b> ${esc(p.note)}</div>` : '') });
  };
  const probsHtml = () => {
    const all = S.probs || [], areas = [...new Set(all.map((p) => p.area))];
    const list = all.filter((p) => !S.area || p.area === S.area);
    const chip = (attr, on, txt) => `<button class="chip${on ? ' on' : ''}" ${attr}>${esc(txt)}</button>`;
    const filter = areas.length > 1 ? `<details class="hc-filter"><summary>${icon('list', 16)}${esc(L('filter'))}${S.area ? ` · <b>${esc(AR(S.area))}</b>` : ''}</summary><div>
      ${chip('data-area=""', !S.area, `${L('all')} ${fmtNum(all.length)}`)}${areas.map((a) => chip(`data-area="${esc(a)}"`, S.area === a, `${AR(a)} ${fmtNum(all.filter((p) => p.area === a).length)}`)).join('')}</div></details>` : '';
    return `${hHead(L('probs'))}<div class="hc-tools"><div class="hc-seg">${['open', 'fixed', 'ignored'].map((k) => `<button class="${S.show === k ? 'on' : ''}" data-show="${k}">${esc(L(k))}</button>`).join('')}</div>${filter}</div>
      ${S.probs === null ? hSkel() : `<div class="hc-list">${list.map(probCard).join('') || hEmptyCard()}</div>`}`;
  };

  const runsHtml = () => ((D().runs || []).length ? hBox('clock', L('runs'), `<div class="hc-rows">${D().runs.map((r) => hRow(`<b>${esc((L('k') || {})[r.kind] || r.kind)}</b> · ${esc(when(r.started_at))}`,
    r.red != null ? `${r.red ? statusChip(`${L('red')} ${fmtNum(r.red)}`, 'red') : ''}${r.amber ? statusChip(`${L('amber')} ${fmtNum(r.amber)}`, 'amber') : ''}${!r.red && !r.amber ? statusChip(L('ok'), 'green') : ''}` : '…',
    esc(dots(r.finished_at ? (r.ms != null ? secs(r.ms) : '') : '…', (/^(timer|cron|system)$/i.test(r.by_who || '') ? L('auto') : r.by_who), r.fixed ? `${L('closed')} ${fmtNum(r.fixed)}` : '')))).join('')}</div>`) : '');
  const jobsHtml = () => runsHtml() + `<div class="hc-list">${D().jobs.map((j) => listCard({ title: `<span class="hc-tt">${ibx('clock', j.active && j.fails24 ? 'rd' : '')}<b style="overflow-wrap:anywhere">${esc(jobName(j.job))}</b></span>`, status: statusChip(!j.active ? L('off') : j.fails24 ? L('red') : L('ok'), !j.active ? '' : j.fails24 ? 'red' : 'green'),
    sub: dots(esc(cronText(j.schedule)), j.last ? esc(when(j.last.at)) : '', j.fails24 ? `<span class="bad">${esc(L('fails'))} ${fmtNum(j.fails24)}</span>` : ''),
    extra: j.fails24 && j.last ? `<div class="lc-2 bad">${esc(plainErr(j.last.msg))} — ${esc(L('todoServer'))}</div>` : '' })).join('') || hEmptyCard()}</div>`;
  const slowMs = () => Number(D().slow_ms) || 1000;
  const speedHtml = () => { const all = S.speed || [], sp = all.filter((s) => s.ok || !/NO_ACCESS/.test(s.msg || '')), nt = all.filter((s) => !sp.includes(s)), mx = Math.max(slowMs(), ...sp.map((s) => Number(s.ms) || 0));
    return `${S.speed === null ? hSkel() : sp.length ? `<div class="hc-list">${sp.map((s) => listCard({ title: `<span class="hc-tt">${ibx('chart', !s.ok || s.ms > slowMs() ? 'rd' : '')}<span><b>${esc(appName(s.app))}</b> · ${esc(doorName(s.door))}</span></span>`,
      status: statusChip(secs(s.ms), !s.ok || s.ms > slowMs() ? 'red' : s.ms > slowMs() * 0.3 ? 'amber' : 'green'),
      sub: esc(dots(s.ok ? '' : plainErr(s.msg), s.at ? when(s.at) : '')), extra: `<em class="hc-bar"><i style="width:${Math.max(2, Math.round((Number(s.ms) || 0) / mx * 100))}%"></i></em>` })).join('')}</div>` : hEmptyCard()}
    ${nt.length ? `<details class="hc-more hc-nt"><summary>${esc(L('notTimed'))} · ${fmtNum(nt.length)}</summary>${esc(nt.map((s) => `${appName(s.app)} · ${doorName(s.door)}`).join(', '))}</details>` : ''}
    <div class="hc-foot"><button class="btn-main big" data-speed${S.wait ? ' disabled' : ''}>${esc(S.wait ? L('speedWait') : L('check'))}</button></div>`; };

  const sysHtml = () => `${hHead(L('sys'), S.sys === 'speed' ? `<button class="btn-main" data-speed${S.wait ? ' disabled' : ''}>${esc(S.wait ? L('speedWait') : L('check'))}</button>` : '')}
    <div class="hc-tools"><div class="hc-seg">${['jobs', 'speed'].map((k) => `<button class="${S.sys === k ? 'on' : ''}" data-sys="${k}">${esc(L(k))}</button>`).join('')}</div></div>
    ${S.sys === 'speed' ? speedHtml() : jobsHtml()}`;

  const sheetHtml = () => {
    const sh = S.sheet; if (!sh) return '';
    if (sh.kind === 'rp') return `<div class="rh-sheet hc-sheet" data-sheetbg><div class="card"><h3>${esc(L('whatFix'))}</h3><input id="hc-what" maxlength="300"><button class="btn-main big" data-saverp>${esc(L('saveB'))}</button></div></div>`;
    const p = (S.probs || []).find((x) => x.id === sh.id) || {};
    const body = sh.kind === 'owner'
      ? `<div class="chips">${(D().people || []).map((n) => `<button class="chip${p.owner === n ? ' on' : ''}" data-pick="${esc(n)}">${esc(n)}</button>`).join('')}</div>`
      : `<input id="hc-note" maxlength="300" value="${esc(p.note || '')}"><button class="btn-main big" data-savenote>${esc(L('saveB'))}</button>`;
    return `<div class="rh-sheet hc-sheet" data-sheetbg><div class="card"><h3>${esc(L(sh.kind))} · ${esc(p.app || '')}</h3>${body}</div></div>`;
  };

  const draw = () => {
    root.innerHTML = CSS + topBar({ title: L('title'), me: me && me.name, homeId: 'hch' }) +
      navHtml([{ key: 'rep', name: L('today'), ic: 'file', n: ((D().open || {}).red || 0) + rpOpen().length }, { key: 'probs', name: L('probs'), ic: 'flag' },
        { key: 'sys', name: L('sys'), ic: 'clock' }], S.tab) +
      `<main class="rh-enter ag hc-main">${S.tab === 'probs' && S.area ? `<i hidden data-route-sub data-route="a/${esc(encodeURIComponent(S.area))}"></i>` : ''}${!S.d ? hSkel()
        : ({ rep: repHtml, probs: probsHtml, sys: sysHtml }[S.tab] || repHtml)()}</main>${sheetHtml()}`;
    setTitle('Health Check', S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    on('#hch', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.sheet = null; draw(); scrollTo(0, 0); if (S.tab === 'probs') loadProbs(); if (S.tab === 'sys' && S.sys === 'speed' && !S.speed) loadSpeeds(); });
    on('[data-sys]', (b) => { S.sys = b.dataset.sys; draw(); if (S.sys === 'speed' && !S.speed) loadSpeeds(); });
    on('[data-goto]', (b) => { location.href = b.dataset.goto; });
    on('[data-rpnot]', (b) => rpDone(b.dataset.rpnot, 'Not a problem', '', b));
    on('[data-rpdone]', (b) => { S.sheet = { kind: 'rp', id: b.dataset.rpdone }; draw(); const i = root.querySelector('#hc-what'); if (i) i.focus(); });
    on('[data-saverp]', (b) => { const id = S.sheet.id, i = root.querySelector('#hc-what'), w = i.value.trim(); if (!w) return i.focus(); S.sheet = null; rpDone(id, 'Done', w, b); });
    on('[data-go]', (b) => { S.tab = b.dataset.go; S.sheet = null; draw(); scrollTo(0, 0); if (S.tab === 'probs') loadProbs(); });
    on('[data-show]', (b) => { const w = S.wantArea && Date.now() < S.wantArea.until ? S.wantArea.v : ''; S.wantArea = null; S.show = b.dataset.show; S.area = w; S.probs = null; draw(); loadProbs(); });   // w: the area named in a link being opened (the shell taps Fixed / Ignored after it)
    on('[data-area]', (b) => { S.area = b.dataset.area; draw(); });
    on('[data-set]', (b) => { const [id, status] = b.dataset.set.split('|'); setOne({ id, status }, b); });
    on('[data-owner]', (b) => { S.sheet = { kind: 'owner', id: b.dataset.owner }; draw(); });
    on('[data-note]', (b) => { S.sheet = { kind: 'note', id: b.dataset.note }; draw(); });
    on('[data-pick]', (b) => { const id = S.sheet.id; S.sheet = null; setOne({ id, owner: b.dataset.pick }, b); });
    on('[data-savenote]', (b) => { const id = S.sheet.id, note = root.querySelector('#hc-note').value; S.sheet = null; setOne({ id, note }, b); });
    const bg = root.querySelector('[data-sheetbg]'); if (bg) bg.onclick = (e) => { if (e.target === bg) { S.sheet = null; draw(); } };
    on('[data-speed]', async (b) => { b.disabled = true; let r = null; try { r = await rpc('ruh_hc_speed'); } catch { toast(L('none'), true); }
      if (Array.isArray(r)) S.speed = r; else if (r && r.queued) { toast(L('speedWait')); waitSpeed(); }   // the check runs in the background; the screen reads the saved result
      draw(); });
    on('[data-quick]', async (b) => { const r = await save('ruh_hc_run', { p_kind: 'quick' }, b).catch(() => null); if (r && r.ok === false) toast(r.msg, true); await load(); });
    on('[data-make]', async (b) => { await save('ruh_hc_report_now', {}, b).catch(() => null); await load(); });
    on('[data-share]', async () => { const txt = reportLines(D().report).join('\n');
      try { if (navigator.share) { await navigator.share({ title: L('title'), text: txt }); return; } } catch { return; }
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener'); });
    on('[data-print]', () => printPaper(`${L('title')} · ${L('rep')}`, reportLines(D().report).slice(1).map((l) => (l ? `<div>${esc(l)}</div>` : '<br>')).join('')));
    wireDash(root, (go) => { S.tab = go; draw(); if (go === 'probs') loadProbs(); });
  };
  async function setOne(p, btn) {
    const r = await save('ruh_hc_set', { p }, btn).catch(() => null);
    if (!r || r.ok === false) { toast((r && r.msg) || L('none'), true); return; }
    toast(L('saved')); await loadProbs(); load();
  }
  // a problem reported from a screen: close it here, then a quick check so the Red clears at once
  async function rpDone(id, status, what, btn) {
    const r = await save('ruh_problem_done', { p: { id, status, what } }, btn).catch(() => null);
    if (!r || r.ok === false) { toast((r && r.msg) || L('none'), true); draw(); return; }
    toast(L('saved')); await save('ruh_hc_run', { p_kind: 'quick' }).catch(() => null); load();
  }
  async function loadProbs() {
    try { S.probs = await rpc('ruh_hc_problems', { p_show: S.show }); if (S.show === 'open') { S.openP = S.probs; LS.put('ruh.hc.p', S.probs); } } catch { S.probs = S.probs || []; }
    if (S.tab === 'probs' && !S.sheet && !root.querySelector('details[open]:not(.hc-filter)')) draw();
  }
  const lastAt = () => Math.max(0, ...(S.speed || []).map((x) => Date.parse(x.at) || 0));
  function waitSpeed() { if (S.wait) return; const was = lastAt(); let n = 0;
    S.wait = setInterval(async () => { n++; await loadSpeeds();
      if (lastAt() > was || n > 16 || !root.querySelector('#hch')) { clearInterval(S.wait); S.wait = null; if (S.tab === 'sys' && root.querySelector('#hch')) draw(); } }, 15000); }
  async function loadSpeeds() { try { S.speed = await rpc('ruh_hc_speeds'); } catch { } if (S.tab === 'sys' && !S.sheet) draw(); }
  async function load() {
    try { S.d = await rpc('ruh_hc_home'); LS.put('ruh.hc', S.d); } catch { }
    try { S.ver = await rpc('ruh_hc_versions'); } catch { }
    try { S.mir = await rpc('ruh_code_mirror'); } catch { S.mir = S.mir || null; }
    try { S.openP = await rpc('ruh_hc_problems', { p_show: 'open' }); LS.put('ruh.hc.p', S.openP); } catch { S.openP = S.openP || []; }
    try { S.rp = await rpc('ruh_problems', { p_all: false }); } catch { }
    if (!S.sheet && !root.querySelector('details[open]:not(.hc-filter)')) draw();
  }
  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): Problems > an area = /health/probs/a/<area>[/s/show.<x>]; the plain address shows all areas (Back)
  const onRoute = (e) => { const q = e.detail || {}, it = q.item || []; if (q.app !== 'health' || q.tab !== 'probs' || !root.isConnected) return;
    const a = it[0] === 'a' && it[1] ? it[1] : ''; S.wantArea = a ? { v: a, until: Date.now() + 7000 } : null; if (S.area !== a) { S.area = a; draw(); } };
  try { if (window.__ruhHcRoute) removeEventListener('ruh:route', window.__ruhHcRoute); window.__ruhHcRoute = onRoute; } catch { }
  addEventListener('ruh:route', onRoute);
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#hch')) return clearInterval(timer); load(); if (S.tab === 'probs') loadProbs(); }, 30000);
}
