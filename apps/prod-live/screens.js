// Production app (step 5a) — screen 1: Due list (who has what, oldest first). Read only for now.
// Opens from saved data at once, then loads the server copy; every 20 s it asks "anything changed?" and redraws only then.
// Every number comes from the live engine (engine.js), so it is the same as the live app.
import { computeAll, dueList, monthlyOutput } from './data.js';
import { rpc } from '../../shared/auth.js';
import { loadCodes } from '../../shared/item_codes.js';
import { mountLabels } from '../../shared/labels.js';
import { mountColourScan, stopColourScan } from '../../shared/colour_scan.js';
import { PROD_MODE, showTest } from '../../shared/config.js';
import { lang, pick } from '../../shared/words.js';
import { openSlip } from './slip_screen.js';
import { takeB1 } from '../../shared/b1handoff.js';
import { karigarCards } from './sheets.js';
import { qualityList, qualityHtml, bindQuality } from './quality.js';
import { homeData, homeHtml, HOME_CSS } from './home.js';
import { lotViewHtml, LOT_CSS, bindLotView } from './lot_view.js';
import { loadJobCards, lotLabel, jcNo, jcShow, setLots } from './jobcard.js';
import { saveBlob } from '../../shared/share.js';
import { entriesHtml, entriesBox, requestsHtml, bindCancel, setEditNames } from './cancel.js';
import { altRowsHtml, bindAltCancel } from './alter_cancel.js';
import { closeHtml, lineCloseHtml, bindClose } from './close.js';
import { setTitle } from '../../shared/title.js';
import { fmtDay, fmtMonth, fmtNum, fmtQty, unitText, fmtName, plural } from '../../shared/format.js';
import { printPaper, toast } from '../../shared/ui.js';
import { stageName } from './stage_words.js';
import { whData, whHtml, WH_CSS, WL } from './warehouse.js';
import { loadOld, oldData, oldRows, oldOpen, oldFormOpen, oldFormHtml, bindOldForm, bindOldCards, OL, OS_CSS } from './oldstock.js';
import { karigarLotCard, karSimpleCard, karTopHtml, KS_CSS, N as NUM, CN_CSS } from './clear_nums.js';
import { loadPartFlow, PF_CSS } from './part_flow.js';
import { centreHtml, bindCentre, loadCentre, centreHomeHtml, jobSold, jobSoldSku, CX_CSS, XL as CXL } from './centre.js';
import { repeatPreset } from './centre_calc.js';
import { againHtml, loadAgain, DF_CSS } from './design_first.js';
import { openFind } from './find.js';
import { openProdReportsFull } from '../../shared/prod_reports_full.js';   // 23 Dec: full Production reports screen (read-only), first in the Reports set
let PRF = null;
const PRF_NAME = () => ({ en: 'All reports', hi: 'सभी रिपोर्ट', bn: 'সব রিপোর্ট' }[lang()] || 'All reports');
import { topBar, wireMenus, statusChip, dots, stats, menu } from '../../shared/clean.js';
import { icon } from '../../shared/dash.js';
import { PR_CSS } from './look.js';
import { dupsHtml, loadDups, wireDups, dupCount } from '../../shared/dups.js';
import { lightbox } from '../../shared/photo.js';
import { jobSummary, jobsHtml, jobsCsv, jobCardHtml, jobPageHtml, printJob, todayHtml, lotVsPoHtml, activityHtml } from './jobs.js';
import { JP_CSS } from './jc_page.js';
import { qcHtml, bindQc, loadQc, qcFormOpen, qcHomeCounts } from './qc.js';
import { fabricHtml, bindFabric, loadFabric, fabricFormOpen } from './fabric.js';
import { loadNoEntry } from './no_entry.js';
import { pickNames } from './sheets.js';
import { teamHtml, bindTeam, loadTeam, teamFormOpen, slipCheckHtml, lateOf } from './team.js';
import { karigarReportHtml, wireKarigarReport } from './karigar_report.js';
import { designReportHtml, wireDesignReport } from './design_report.js';
import { loadBal, balHtml, bindBal, balBadge, balBusy, BL, BAL_CSS, loadBalSoft, balDueHtml, balOpenFor } from './balance.js';   // Balance BKC (9 Dec): close challan, balance lines, repair in / out
// design photos (PO, Photo Upload and Drive photos; key DESIGN or DESIGN|COLOUR) — shown small, tap = big
let PH = {}; try { PH = JSON.parse(localStorage.getItem('ruh.prod.ph') || '{}') || {}; } catch { PH = {}; }
const phOf = (d, c) => { const k = String(d || '').toUpperCase(); return PH[k + '|' + String(c || '').toUpperCase()] || PH[k] || (Object.keys(PH).find((x) => x.startsWith(k + '|')) ? PH[Object.keys(PH).find((x) => x.startsWith(k + '|'))] : ''); };
const phImg = (d, c, w = 40) => { const u = phOf(d, c); return u ? `<img class="pz" loading="lazy" src="${esc(u)}" alt="" onerror="this.remove()" style="width:${w}px;height:${Math.round(w * 4 / 3)}px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:6px">` : ''; };

const W = {
  en: { col: 'Colour scan', lbl: 'Labels', home: 'Home', stageW: 'Stage', stmt: 'Statement', stmtT: 'Karigar statement', qcChk: 'QC check', today: "Today's slips", lvp: 'Lot vs PO', more: 'More', fab: 'Fabric', day: 'My day', act: 'Activity', kGive: 'Give', kBack: 'Receive', jobs: 'Jobs', made: 'Made each month (pcs)', reqs: 'Requests', quality: 'Approvals & quality', flags: 'Problems & red flags', noFlags: 'No problems on open lots.', flk: { excess: 'Excess received', short: 'Short received', reject: 'Rejected', extra: 'Extra fabric given', hold: 'On hold', stock: 'Stock short' }, atW: 'At', waitFab: 'Waiting for fabric', kg: { hasWork: 'Has work', free: 'Free', load: 'Workload', due: 'Due', complete: 'All given ✓', lot1: 'lot with him', lots: 'lots with him', pcs: 'pcs', fab: 'fabric with him', avg: 'avg days', on: 'on time', rej: 'rejected', rank: 'rank', of: 'of', done: 'done', stage: 'Stage', from: 'since' }, slip: 'Give / Receive', designs: 'Designs', lotOpen1: 'open lot', lotsOpen: 'open lots', lotPcs: 'lot', withK: 'with karigars', status: { Open: 'Open', 'In Progress': 'In progress', Completed: 'Done', 'Force Closed': 'Force closed', Cancelled: 'Cancelled' },  krReport: 'Karigar report', drReport: 'Design report', title: 'Production', find: 'Find', due: 'Due list', karigars: 'Karigars', inHand: 'in hand', late: 'late', days: 'days', given: 'Given', back: 'Received',
    since: 'Given on', dueBack: 'Receive by', search: 'Search name or design', none: 'Nothing pending.', all: 'All', lateOnly: 'Late only',
    job: 'Job', loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Production. Ask Ankit.', home: 'Home', dups: 'Duplicates', lines: 'lots', line1: 'lot', filter: 'Filter', close: 'Close', kWork: 'Karigars', lateLots: 'Late', inHandT: 'In hand', moreT: 'More screens' },
  hi: { col: 'रंग स्कैन', lbl: 'लेबल', home: 'होम', stageW: 'स्टेज', stmt: 'विवरण', stmtT: 'कारीगर विवरण', qcChk: 'QC जाँच', today: 'आज की स्लिप', lvp: 'लॉट बनाम PO', more: 'और', fab: 'कपड़ा', day: 'मेरा दिन', act: 'गतिविधि', kGive: 'देना', kBack: 'प्राप्त करें', jobs: 'जॉब', made: 'हर महीने बने (पीस)', reqs: 'अनुरोध', quality: 'मंज़ूरी और क्वालिटी', flags: 'समस्याएँ और रेड फ़्लैग', noFlags: 'खुले लॉट में कोई समस्या नहीं।', flk: { excess: 'ज़्यादा आया', short: 'कम आया', reject: 'रिजेक्ट', extra: 'ज़्यादा कपड़ा दिया', hold: 'रोके गए', stock: 'स्टॉक कम' }, atW: '', waitFab: 'कपड़े का इंतज़ार', kg: { hasWork: 'काम है', free: 'खाली', load: 'काम का भार', due: 'बाकी', complete: 'सब दिया ✓', lots: 'लॉट उसके पास', pcs: 'पीस', fab: 'उसके पास कपड़ा', avg: 'औसत दिन', on: 'समय पर', rej: 'रिजेक्ट', rank: 'रैंक', of: 'में से', done: 'पूरे', stage: 'स्टेज', from: 'से' }, slip: 'देना / प्राप्त करें', designs: 'डिज़ाइन', lotOpen1: 'खुला लॉट', lotsOpen: 'खुले लॉट', lotPcs: 'लॉट', withK: 'कारीगरों के पास', status: { Open: 'खुला', 'In Progress': 'चालू', Completed: 'पूरा', 'Force Closed': 'ज़बरदस्ती बंद', Cancelled: 'रद्द' },  krReport: 'कारीगर रिपोर्ट', drReport: 'डिज़ाइन रिपोर्ट', title: 'प्रोडक्शन', find: 'खोजें', due: 'बाकी सूची', karigars: 'कारीगर', inHand: 'हाथ में', late: 'देर', days: 'दिन', given: 'दिया', back: 'प्राप्त हुआ',
    since: 'दिया', dueBack: 'प्राप्ति की तारीख', search: 'नाम या डिज़ाइन खोजें', none: 'कुछ बाकी नहीं।', all: 'सब', lateOnly: 'सिर्फ़ देर वाले',
    job: 'जॉब', loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास प्रोडक्शन नहीं है। अंकित से पूछें।', home: 'होम', dups: 'दोहरी एंट्री', lines: 'लॉट', line1: 'लॉट', filter: 'फ़िल्टर', close: 'बंद करें', kWork: 'कारीगर', lateLots: 'देर', inHandT: 'हाथ में', moreT: 'और स्क्रीन' },
  bn: { col: 'রং স্ক্যান', lbl: 'লেবেল', home: 'হোম', stageW: 'স্টেজ', stmt: 'বিবরণ', stmtT: 'কারিগর বিবরণ', qcChk: 'QC যাচাই', today: 'আজকের স্লিপ', lvp: 'লট বনাম PO', more: 'আরও', fab: 'কাপড়', day: 'আমার দিন', act: 'কার্যকলাপ', kGive: 'দেওয়া', kBack: 'গ্রহণ', jobs: 'জব', made: 'প্রতি মাসে তৈরি (পিস)', reqs: 'অনুরোধ', quality: 'অনুমোদন ও কোয়ালিটি', flags: 'সমস্যা ও রেড ফ্ল্যাগ', noFlags: 'খোলা লটে কোনো সমস্যা নেই।', flk: { excess: 'বেশি এসেছে', short: 'কম এসেছে', reject: 'বাতিল', extra: 'বেশি কাপড় দেওয়া', hold: 'আটকে', stock: 'স্টক কম' }, atW: '', waitFab: 'কাপড়ের অপেক্ষা', kg: { hasWork: 'কাজ আছে', free: 'ফাঁকা', load: 'কাজের চাপ', due: 'বাকি', complete: 'সব দেওয়া ✓', lots: 'লট তার কাছে', pcs: 'পিস', fab: 'তার কাছে কাপড়', avg: 'গড় দিন', on: 'সময়ে', rej: 'বাতিল', rank: 'র‍্যাংক', of: 'এর মধ্যে', done: 'শেষ', stage: 'স্টেজ', from: 'থেকে' }, slip: 'দেওয়া / গ্রহণ', designs: 'ডিজাইন', lotOpen1: 'খোলা লট', lotsOpen: 'খোলা লট', lotPcs: 'লট', withK: 'কারিগরদের কাছে', status: { Open: 'খোলা', 'In Progress': 'চলছে', Completed: 'শেষ', 'Force Closed': 'জোর করে বন্ধ', Cancelled: 'বাতিল' },  krReport: 'কারিগর রিপোর্ট', drReport: 'ডিজাইন রিপোর্ট', title: 'প্রোডাকশন', find: 'খুঁজুন', due: 'বাকি তালিকা', karigars: 'কারিগর', inHand: 'হাতে', late: 'দেরি', days: 'দিন', given: 'দেওয়া', back: 'গ্রহণ হয়েছে',
    since: 'দেওয়া হয়েছে', dueBack: 'গ্রহণের তারিখ', search: 'নাম বা ডিজাইন খুঁজুন', none: 'কিছু বাকি নেই।', all: 'সব', lateOnly: 'শুধু দেরি',
    job: 'জব', loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার প্রোডাকশন নেই। অঙ্কিতকে জিজ্ঞেস করুন।', home: 'হোম', dups: 'দুবার এন্ট্রি', lines: 'লট', line1: 'লট', filter: 'ফিল্টার', close: 'বন্ধ', kWork: 'কারিগর', lateLots: 'দেরি', inHandT: 'হাতে', moreT: 'আরও স্ক্রিন' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dm = (d) => fmtDay(d);
const qty = (n, u) => esc(fmtQty(n, u));

let state = { d: null, ver: '', q: '', late: false, open: '', msg: '', tab: 'due', jf: { filter: 'run', sort: 'new', more: 60 } }, timer = null, root = null, onHome = null, me = null;

let memo = { d: null, all: null };
// T1 02:25: a TEST login on LIVE Production sees real + its TEST lots (TEST-9001 …); the server keeps its saves TEST (production.real_on)
const testLogin = () => /^test/i.test(String((me && (me.username || me.name)) || ''));
// Super Admin on LIVE: "TEST lots" chip shows the TEST-JC lots next to the real ones (saves on a TEST- lot stay TEST on the server)
// Ankit 5 Dec 22:40: "why TEST? the app is live" — the Super Admin TEST switch is gone; only a TEST login still sees TEST lots.
const tlOn = () => false; try { localStorage.removeItem('ruh.prod.tl'); } catch { }
// job card centre: practice (TEST-) lots never show there, and a practice login can look but not save (practice never changes real records)
let _rl = { src: null, v: [] };
const realLots = () => { const b = bundles(); if (_rl.src !== b) _rl = { src: b, v: b.filter((x) => !/^TEST-/i.test(String(x.job.no || '')) && !/^TEST-/i.test(String(x.job.design || ''))) }; return _rl.v; };
const overlay = () => showTest(PROD_MODE) || testLogin() || (tlOn() && (!state.d || state.d.level === 'Super Admin'));
/** Activity (T1 02:35): slip number, karigar and qty of a movement / sample the phone already has */
function actLook(tb, ref) {
  if (!state.d || !ref) return null;
  if (!actLook.m || actLook.v !== state.ver) { actLook.m = {}; actLook.v = state.ver;
    bundles().forEach((b) => { const uom = {}; b.lines.forEach((l) => { uom[l.id] = l.uom; });
      b.moves.forEach((m) => { actLook.m[m.id] = { doc: m.doc, text: [fmtName(m.k), m.qty > 0 ? fmtQty(m.qty, (m.lid && uom[m.lid]) || 'PCS') : '', b.job.no].filter(Boolean).join(' · ') }; }); }); }
  return actLook.m[ref] || null;
}
const isSA = () => !!(state.d && state.d.level === 'Super Admin');
let COL = null;   // the Colour scan screen (kept across redraws)
let LBL = null;   // the Labels screen (kept across redraws)
let ACT = null;   // Activity rows, read only when the Super Admin opens the tab   // rulebook: extra tabs under "More ▾"
const isMgr = () => !!(state.d && ['Manager', 'Admin', 'Super Admin'].includes(state.d.level));
let qmemo = { d: null, n: 0 };
const qcCount = () => { if (qmemo.d !== state.d) qmemo = { d: state.d, n: qualityList(state.d).length + ((state.d && state.d.reqs) || []).filter((r) => !r.status || r.status === 'Pending').length };   /* audit #15: only requests still waiting */ return qmemo.n; };
const bundleOf = (no) => bundles().find((b) => b.job.no === no);
const sameK = (a, c) => String(a || '').toLowerCase().replace(/\s+/g, ' ').trim() === String(c || '').toLowerCase().replace(/\s+/g, ' ').trim();   // one karigar, however the name was typed
let kmemo = { d: null, out: null };
let nmemo = { d: null, n: {} };   // pick lists for the Edit form of an entry (karigars, slip types)
setEditNames(() => { if (nmemo.d !== state.d) nmemo = { d: state.d, n: state.d ? pickNames(state.d) : {} }; return nmemo.n; });
const kards = () => { if (kmemo.d !== state.d) kmemo = { d: state.d, out: state.d ? karigarCards(state.d, todayIST()) : { list: [] } }; return kmemo.out; };
let jmemo = { d: null, list: [] };
const jobList = () => { if (jmemo.d !== state.d) jmemo = { d: state.d, list: bundles().map(jobSummary) }; return jmemo.list; };
function jobsTab(q) {
  return jobsHtml(jobList(), { ...state.jf, q, open: state.open.startsWith('J|') ? state.open.slice(2) : '',
    view: (no) => { const b = bundleOf(no); return b ? jobPageHtml(b, { today: todayIST(), sold: jobSoldSku(realLots(), b.job.no, b.job.design) || jobSold(realLots(), todayIST(), b.job.no, b.job.design) || undefined }) + entriesHtml(b, isSA()) + closeHtml(b, isSA(), state.d.level !== 'Viewer', isMgr()) : ''; } }   /* 27 Dec 2026: the job card page, PO to sold (jc_page.js); the old table stays in jobs.js for the other screens */, (d) => phImg(d, '', 36));
}
setLots(() => bundles());   // job card: "given to every lot of the design" (function is hoisted-safe: called only when a card is drawn)
const bundles = () => { if (memo.d !== state.d) memo = { d: state.d, all: state.d ? computeAll(state.d, todayIST()) : [] }; return memo.all; };
function build() {
  if (!state.d) return [];
  return dueList(bundles(), todayIST());
}
/** Design tab (live designView): one card per design — its open lots (status, lot pcs per colour, days late) and what is with karigars */
function designCards(q) {
  const due = build(), by = {};
  bundles().forEach((b) => {
    // closed lots (force closed / cancelled) show greyed at the end so they can be reopened; a design with only closed lots shows when searched
    const shut = ['Force Closed', 'Cancelled'].includes(b.res.status);
    const g = (by[b.job.design] = by[b.job.design] || { design: b.job.design, lots: [], late: 0, hand: {}, open: 0, at: new Set(), wait: 0 });
    const pcs = b.cols.reduce((a, c) => a + (c.lot || 0), 0);
    g.lots.push({ no: b.job.no, date: b.job.date, status: b.res.status, late: shut ? 0 : b.res.late || 0, pcs, shut, cols: b.cols.map((c) => `${c.name} ${c.lot || 0}`).join(', ') });
    if (!shut) g.open++;
    if (b.res.late && !shut) g.late++;
    if (!shut && b.res.status !== 'Completed' && !(b.moves || []).some((m) => m.type === 'I' && Number(m.qty) > 0)) g.wait++;
  });
  due.forEach((r) => { const g = by[r.design]; if (g) { g.hand[r.uom] = (g.hand[r.uom] || 0) + r.pending; g.at.add(r.stage); } });
  Object.values(by).forEach((g) => g.lots.sort((a, c) => a.shut - c.shut));
  return Object.values(by).filter((g) => (q ? String(g.design).toLowerCase().includes(q) || g.lots.some((l) => jcNo(l.no, g.design).toLowerCase().includes(q) || String(l.no).toLowerCase().includes(q)) : g.open > 0))   // 10 Dec: a job card number finds its design
    .sort((a, b) => b.late - a.late || String(a.design).localeCompare(String(b.design), undefined, { numeric: true }));
}
function draw(partial) {   // partial 'body' (A4, typing in search): only the list is redrawn; bar, tabs, search box and styles stay
  if (!root) return;
  setTitle('Production', { wh: 'Warehouse', due: 'Due list', des: 'Designs', kar: 'Karigars', job: 'Jobs', qcc: 'QC check', bal: 'Balance BKC', tdy: "Today's slips", lvp: 'Lot vs PO', fab: 'Fabric', day: 'My day', act: 'Activity', qc: 'Quality', dup: 'Possible duplicates', flg: 'Problems & red flags', ctr: 'Job card centre', hom: 'Home', lbl: 'Labels', col: 'Colour scan', krep: 'Reports' }[state.tab]);
  // Common Points §7 (27 Nov 23:15): a refresh never disturbs what a person is typing
  const f = document.activeElement && document.activeElement.id === 'pq' ? document.activeElement.selectionStart : null;
  const rows = build(), q = state.q.trim().toLowerCase();
  const shown = rows.filter((r) => (!state.late || r.late) && (!q || r.karigar.toLowerCase().includes(q) || String(r.design).toLowerCase().includes(q)));
  const by = {};
  shown.forEach((r) => { (by[r.karigar] = by[r.karigar] || { name: r.karigar, rows: [], late: 0, pcs: {} }).rows.push(r);
    const g = by[r.karigar]; if (r.late) g.late++; g.pcs[r.uom] = (g.pcs[r.uom] || 0) + r.pending; });
  const groups = Object.values(by).sort((a, b) => b.late - a.late || b.rows.length - a.rows.length);
  const tab = state.tab, canSlip = state.d && state.d.level !== 'Viewer';
  const filterable = ['due', 'des', 'kar'].includes(tab), searchable = ['due', 'des', 'kar', 'job', 'lvp', 'fab', 'qc', 'flg'].includes(tab);
  // Due list summary: one number + one unit per card (look spec, 1 Dec)
  const lateLots = shown.filter((r) => r.late).length, hand = {}; shown.forEach((r) => { hand[r.uom] = (hand[r.uom] || 0) + r.pending; });
  const body = tab === 'prf' ? '<div data-prfhost></div>' : tab === 'ctr' && state.d ? centreHtml({ bundles: realLots(), today: todayIST(), canWrite: isMgr() && !testLogin(), canSlip }) : tab === 'krep' && state.d ? karigarReportHtml(state.d) : tab === 'drep' && state.d ? designReportHtml(state.d) : tab === 'bal' && state.d ? balHtml({ bundles: bundles(), d: state.d }) : tab === 'lbl' ? '<div data-lblhost></div>' : tab === 'col' ? '<div data-colhost></div>' : tab === 'hom' && state.d ? (isMgr() ? centreHomeHtml(realLots(), todayIST()) + againHtml(realLots()) : '') + homeHtml(homeMemo(), isMgr()) : tab === 'dup' ? dupsHtml() : tab === 'flg' && state.d ? flagsHtml(state.q.trim().toLowerCase()) : tab === 'qc' && state.d ? ((isSA() && (state.d.reqs || []).length ? `<b>${L('reqs')}</b>` + requestsHtml(state.d, true) + `<b>${L('quality')}</b>` : '') + qualityHtml(state.d, q)) : tab === 'kar' && state.d ? karigarHtml(q) : tab === 'job' && state.d ? jobsTab(q) : tab === 'act' && state.d && isSA() ? activityHtml(ACT, actLook) : tab === 'day' && state.d ? teamHtml(kards(), jobList().filter((j) => j.status === 'Open' || j.status === 'In Progress'), (d) => phImg(d, '', 32)) : tab === 'tdy' && state.d && isMgr() ? todayHtml(bundles(), todayIST(), slipCheckHtml, (doc) => entriesBox(bundles().filter((b) => b.moves.some((m) => (m.doc || m.id) === doc)), isSA(), (m) => (m.doc || m.id) === doc, 'T|' + doc)) : tab === 'lvp' && state.d && isMgr() ? lotVsPoHtml(bundles(), q) : tab === 'wh' && state.d && oldFormOpen() ? oldFormHtml({ ...(function () { const P = pickNames(state.d), M = state.d.lists || {}, ml = (k) => ((M[k] || []).length ? M[k] : P[k]); return { designs: P['Design'], colours: ml('Colour'), fabrics: ml('Fabric'), parts: ml('Part'), karigars: P['Karigar / Unit'] }; })(), stageName }) : tab === 'wh' && state.d ? whHtml(wh(), { part: state.whPart || 'house', photoOf: phOf, stageName, canGive: state.d.level !== 'Viewer', kOpen: !!state.whK, old: oldRows(), canOld: !!(oldData() && oldData().can), OL }) : tab === 'fab' && state.d ? fabricHtml(bundles(), pickNames(state.d), q) : tab === 'qcc' && state.d ? qcHtml(bundles(), isSA(), (d) => phImg(d, '', 36)) : tab === 'des' && state.d ? designHtml(q) : !state.d ? skel() : (rows.length ? stats([{ label: L('kWork'), q: groups.length }, { label: L('lateLots'), q: lateLots, tone: lateLots ? 'red' : '' }, { label: L('inHandT'), q: hand }]) : '') + (groups.length ? groups.map((g) => `
        <div class="lc pr-g${state.open === g.name ? ' open' : ''}"><div class="lc-1"><button class="kr lc-t" data-k="${esc(g.name)}"><b>${esc(fmtName(g.name))}</b></button>
          ${g.late ? statusChip(`${g.late} ${L('late')}`, 'red') : ''}</div>
          <div class="lc-2">${dots(plural(g.rows.length, L('line1'), L('lines')), Object.keys(g.pcs).map((u) => qty(g.pcs[u], u)).join(' · '))}</div>
          ${state.open === g.name ? `<div class="pr-rows">${g.rows.map((r) => `<div class="pr-row${r.late ? ' late' : ''}">${phImg(r.design, r.colour, 32)}<span class="pr-rt">
            <b>${esc(r.design)}</b> · ${esc(fmtName(r.colour))}${r.part ? ' · ' + esc(fmtName(r.part)) : ''} · ${esc(stageName(r.stage))}
            <small>${L('given')} ${qty(r.given, r.uom)} · ${L('back')} ${qty(r.back, r.uom)}</small>
            <small>${L('job')} ${esc(r.job)} · ${L('since')} ${dm(r.since)}${r.dueBack ? ' · ' + L('dueBack') + ' ' + dm(r.dueBack) : ''}</small></span>
            <span class="pr-rq"><b>${qty(r.pending, r.uom)}</b>${r.late ? statusChip(`${r.days} ${L('days')}`, 'red') : `<small>${r.days} ${L('days')}</small>`}</span></div>`
            + entriesBox(bundleOf(r.job), isSA(), (m) => m.stage === r.stage && m.cid === r.cid && (m.lid || '') === (r.lid || '') && sameK(m.k, r.karigar), `D|${r.karigar}|${r.job}|${r.stage}|${r.cid}|${r.lid || ''}`) + (state.d && state.d.level !== 'Viewer' ? lineCloseHtml(bundleOf(r.job), r.cid, r.lid, isSA(), true) : '')).join('')}</div>` : ''}
        </div>`).join('') : emptyHtml());
  const H = `${state.open ? `<i hidden data-route="open/${esc(encodeURIComponent(state.open))}"></i>` : ''}${topBar({ title: L('title'), me: (me && me.name) || '', live: !state.off, homeId: 'ph', bell: isSA() ? 'data-bell="qc"' : '', n: isSA() ? qcCount() : 0 })}${overlay() && !showTest(PROD_MODE) ? `<div class="testband pr-tl" data-tl>${esc(({ hi: 'TEST लॉट दिख रहे हैं · TEST लॉट की एंट्री TEST रहती है', bn: 'TEST লট দেখানো হচ্ছে · TEST লটের এন্ট্রি TEST থাকে' })[document.documentElement.lang] || 'TEST lots shown · entries on TEST lots stay TEST')}</div>` : ''}
    ${navHtmlP()}
    <main class="pr-main" data-calc-show>
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      <div class="pr-head"><h1>${esc(tabName(tab))}</h1>${tab === 'kar' && isSA() ? `<button class="pr-addk" data-addkar style="display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;white-space:nowrap;border:1px solid var(--edge);border-radius:10px;background:var(--card);color:var(--ink);font:600 14px/1 var(--sans,inherit);cursor:pointer">${icon('plus', 18)}<span>${esc(akL('add'))}</span></button>` : ''}${tab === 'hom' ? `<button id="pfind" class="pr-find" style="display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;white-space:nowrap;border:0;border-radius:999px;background:var(--card);color:var(--maroon,var(--maroon));box-shadow:inset 0 0 0 1.5px var(--maroon,var(--maroon));font:600 14px var(--sans,inherit);cursor:pointer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/></svg><span>${L('find')}</span></button>` : ''}${canSlip ? `<button id="pg" class="btn-main pr-go">${icon('give', 18)}<span>${L('slip')}</span></button>` : ''}</div>
      ${searchable ? `<div class="pr-find"><span class="pr-s">${icon('search', 18)}<input id="pq" type="search" placeholder="${L('search')}" value="${esc(state.q)}"></span>
        ${filterable ? `<button class="pr-fb${state.late || state.fo || (tab === 'des' && state.df) || (tab === 'kar' && state.kf) ? ' on' : ''}" data-fo="1">${icon('list', 18)}<span>${L('filter')}</span>${state.late || (tab === 'des' && state.df) ? '<i></i>' : ''}</button>` : ''}</div>` : ''}
      ${filterable && tab === 'due' && (state.fo || state.late) ? `<div class="chips pr-fr"><button class="chip ${state.late ? '' : 'on'}" data-l="0">${L('all')}</button>
        <button class="chip ${state.late ? 'on' : ''}" data-l="1">${L('lateOnly')}</button></div>` : ''}
      ${pairBar()}<section class="pr-body pr-${tab}">${body}</section>
    </main>
    ${state.more ? moreSheet() : ''}${state.ak ? addKarSheet() : ''}<style>${PR_CSS}${tab === 'job' ? JP_CSS : ''}${tab === 'hom' ? HOME_CSS + CX_CSS + DF_CSS : ''}${tab === 'ctr' ? CX_CSS : ''}${tab === 'des' ? LOT_CSS : ''}${tab === 'kar' ? KG_CSS : ''}${tab === 'wh' ? WH_CSS + OS_CSS : ''}${tab === 'bal' ? BAL_CSS : ''}</style>`;
  let part = false;
  if (partial === 'body') { const ob = root.querySelector('section.pr-body');
    if (ob) { const t = document.createElement('template'); t.innerHTML = H; const nb = t.content.querySelector('section.pr-body');
      if (nb && nb.className === ob.className) { ob.innerHTML = nb.innerHTML; part = true; } } }
  if (!part) root.innerHTML = H;
  const qi = root.querySelector('#pq');
  if (!part && qi && f !== null) { qi.focus(); qi.setSelectionRange(f, f); }
  if (qi) qi.oninput = () => { state.q = qi.value; draw('body'); };
  root.querySelectorAll('[data-more]').forEach((b) => b.onclick = () => { state.more = !state.more; draw(); });   // phone: More opens a sheet of the other screens
  root.querySelectorAll('[data-tlsw]').forEach((b) => b.onclick = () => { LS.set('ruh.prod.tl', tlOn() ? '0' : '1'); LS.set('ruh.prod', 'null'); state.d = null; state.ver = ''; state.more = false; draw(); load(); });   // T1 02:57: load() draws when the data comes
  root.querySelectorAll('[data-fo]').forEach((b) => b.onclick = () => { state.fo = !state.fo; draw(); });
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.more = false; if (b.dataset.tab !== state.tab) state.q = '';   // T1: a search never follows to another tab
 state.tab = b.dataset.tab; state.open = ''; draw(); if (state.tab === 'dup') loadDups('Production', draw); if (state.tab === 'qcc') loadQc(draw); if (state.tab === 'fab') loadFabric(draw); if (state.tab === 'wh') loadOld(draw); if (state.tab === 'day' || state.tab === 'tdy') loadTeam(draw); if (state.tab === 'bal') loadBal(draw); if (state.tab === 'ctr') { loadJobCards(draw); loadCentre(draw); }
    if (state.tab === 'act') { ACT = null; rpc('ruh_prod_activity', { p_q: '', p_sync: false, p_limit: 200 }).then((r) => { ACT = Array.isArray(r) ? r : { err: true }; draw(); }).catch(() => { ACT = { err: true }; draw(); }); } });
  if (state.tab === 'day' || state.tab === 'tdy') bindTeam(root, draw, () => lateOf(kards()));
  // Labels (Ankit 5 Dec 15:44: barcode / QR label printing sits in Production): the screen is made once and put back after every
  // redraw, so a typed design number and the counts stay while the lists refresh behind
  if (state.tab === 'prf') { const h = root.querySelector('[data-prfhost]'); if (h) { if (!PRF) { PRF = document.createElement('div'); openProdReportsFull(PRF, { rpc, me: (me && me.name) || '' }); } h.replaceWith(PRF); } } else PRF = null;
  if (state.tab === 'lbl') { const h = root.querySelector('[data-lblhost]'); if (h) { if (!LBL) { LBL = document.createElement('div'); mountLabels(LBL); } h.replaceWith(LBL); } } else LBL = null;
  // Colour scan (Ankit 5 Dec 17:09: in Production, for everybody): made once and put back after every redraw; the camera stops on leaving
  if (state.tab === 'col') { const h = root.querySelector('[data-colhost]'); if (h) { if (!COL) { COL = document.createElement('div'); mountColourScan(COL); } h.replaceWith(COL); } } else if (COL) { COL = null; stopColourScan(); }
  if (state.tab === 'ctr') bindCentre(root, draw, () => load(true));   // 19 Dec 2026: job card centre (Fill later, daily list, lots by design)
  root.querySelectorAll('[data-again]').forEach((b) => b.onclick = () => openAgain(b.dataset.again));   // 19 Dec: "Make this lot again" on the job card
  if (state.tab === 'fab') bindFabric(root, draw);
  if (state.tab === 'kar') bindAltCancel(root, draw, () => loadAlt(true));   // 13 Dec 2026: cancel a wrong alter entry on the Karigar card
  if (state.tab === 'kar') root.querySelectorAll('[data-balk]').forEach((b) => b.onclick = () => { balOpenFor(b.dataset.balk); state.tab = 'bal'; state.open = ''; draw(); loadBal(draw); window.scrollTo(0, 0); });
  if (state.tab === 'kar') root.querySelectorAll('.kc .jz[data-j]').forEach((el) => loadPartFlow(el.dataset.j, () => draw()));   // 16 Dec: the "what is needed (inputs)" panel on each karigar lot card loads its part-flow and redraws once
  if (state.tab === 'kar') {   // 16 Dec 2026 (Ankit): add a new karigar straight from the Karigar card (owner only); saves to the same master as Ruh Central
    const akb = root.querySelector('[data-addkar]'); if (akb) akb.onclick = () => { state.ak = { name: '', code: '', stages: [] }; draw(); window.scrollTo(0, 0); };
    root.querySelectorAll('[data-akx]').forEach((b) => b.onclick = () => { state.ak = null; draw(); });
    root.querySelectorAll('[data-akst]').forEach((b) => b.onclick = () => b.classList.toggle('on'));
    const aksv = root.querySelector('[data-aksave]');
    if (aksv) aksv.onclick = async () => {
      const box = aksv.closest('.pr-aksheet'), er = box.querySelector('[data-akerr]');
      const nm = (box.querySelector('[data-akname]').value || '').trim();
      const cd = (box.querySelector('[data-akcode]').value || '').trim();
      const sts = [...box.querySelectorAll('.chip.on[data-akst]')].map((c) => c.dataset.akst);
      const bad = (m) => { er.textContent = m; er.hidden = false; };
      if (!nm) return bad(akL('needName'));
      if (!sts.length) return bad(akL('needStage'));
      er.hidden = true; aksv.disabled = true;
      try {
        const r = await rpc('ruh_ml_list_add', { p: { kind: 'karigars', name: nm, old: '', code: cd, type: sts.join(', '), notes: '' } });
        if (r && r.ok === false) { aksv.disabled = false; return bad(r.msg || 'Error'); }
        state.ak = null; draw(); toast(akL('done')); load(true);
      } catch (e) { aksv.disabled = false; const m = String((e && e.message) || e); bad(/NO_ACCESS|42501/.test(m) ? akL('noAcc') : m); }
    };
  }
  if (state.tab === 'bal') bindBal(root, draw, { bundles: bundles(), d: state.d, reload: () => load(true) });
  if (state.tab === 'krep') wireKarigarReport(root, draw);
  if (state.tab === 'drep') wireDesignReport(root, draw);
  if (state.tab === 'wh' && oldFormOpen()) bindOldForm(root, draw);
  if (state.tab === 'wh' && !oldFormOpen()) { bindOldCards(root, draw); const oa = root.querySelector('[data-osadd]'); if (oa) oa.onclick = () => { oldOpen(draw); window.scrollTo(0, 0); }; if (!oldData()) loadOld(draw); }
  if (state.tab === 'wh') {   // Warehouse (6 Dec): three parts; Give opens the normal Give slip with the job and the suggested karigar filled in
    root.querySelectorAll('[data-whpart]').forEach((b) => b.onclick = () => { state.whPart = b.dataset.whpart; draw(); window.scrollTo(0, 0); });
    const wk = root.querySelector('[data-whk]'); if (wk) wk.ontoggle = () => { state.whK = wk.open; };
    root.querySelectorAll('[data-whgive]').forEach((b) => b.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true),
      { type: 'I', stage: b.dataset.st, karigar: b.dataset.k || '' }); });
  }
  if (state.tab === 'qcc') bindQc(root, draw, bundles);
  if (state.tab === 'dup') wireDups(root, draw);
  // Home: every number opens its list
  root.querySelectorAll('[data-hg]').forEach((b) => b.onclick = () => { const g = b.dataset.hg; state.more = false; state.open = ''; state.q = '';
    if (g === 'late') { state.tab = 'due'; state.late = true; if (b.dataset.hk) state.q = b.dataset.hk.toLowerCase(); }
    else { state.tab = g; if (g === 'due') state.late = false; }
    if (g === 'qcc') loadQc(draw); if (g === 'tdy') loadTeam(draw); if (g === 'fab') loadFabric(draw); draw(); });
  if (state.tab === 'hom' && !qcHomeCounts(bundles()) && !homeQcAsked) { homeQcAsked = true; loadQc(draw); }
  root.querySelectorAll('.kz').forEach((b) => b.onclick = () => { if (b.classList.contains('kg-bar')) state.kf = ''; state.open = state.open === 'K|' + b.dataset.k ? '' : 'K|' + b.dataset.k; draw(); });
  root.querySelectorAll('img.pz').forEach((i) => i.onclick = (e) => { e.stopPropagation(); lightbox(i.src.replace(/=w\d+$/, '=w1200')); });
  root.querySelectorAll('.dz').forEach((b) => b.onclick = () => { state.open = state.open === 'D|' + b.dataset.d ? '' : 'D|' + b.dataset.d; draw(); });
  root.querySelectorAll('[data-ff]').forEach((b) => b.onclick = () => { state.ff = b.dataset.ff; draw(); });
  root.querySelectorAll('[data-kf]').forEach((b) => b.onclick = () => { state.kf = b.dataset.kf; state.open = ''; draw(); });
  root.querySelectorAll('[data-df]').forEach((b) => b.onclick = () => { state.df = b.dataset.df; state.open = ''; draw(); });
  root.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { state.late = b.dataset.l === '1'; draw(); });
  root.querySelectorAll('.kr').forEach((b) => b.onclick = () => { state.open = state.open === b.dataset.k ? '' : b.dataset.k; draw(); });
  if (state.tab === 'qc') bindQuality(root, draw, () => load());
  if (['qc', 'des', 'job', 'kar', 'due', 'tdy'].includes(state.tab)) bindCancel(root, draw, () => load());   // 13 Dec 2026: Edit / Cancel also on the Karigar card, the Due list and Today's slips
  if (state.tab === 'des' || state.tab === 'job' || state.tab === 'kar' || state.tab === 'due') bindClose(root, draw, () => load());   // 15 Dec: short close also from the Karigar card (Ankit "from anywhere"); 16 Dec: and the Due list (3rd place)
  if (state.tab === 'des') bindLotView(root, draw);
  root.querySelectorAll('.jz').forEach((b) => b.onclick = () => { if (b.dataset.go === 'job') { state.tab = 'job'; state.jf = { ...state.jf, filter: 'all' }; state.open = 'J|' + b.dataset.j; draw(); return; }
    state.open = state.open === 'J|' + b.dataset.j ? '' : 'J|' + b.dataset.j; draw(); if (state.open) loadCentre(draw); });   // 27 Dec: the Sold box of the job card page
  root.querySelectorAll('[data-jf]').forEach((b) => b.onclick = () => { state.jf = { ...state.jf, filter: b.dataset.jf, more: 60 }; state.open = ''; draw(); });
  root.querySelectorAll('details.pr-flt').forEach((x) => { x.ontoggle = () => { state.jf.fo = x.open; }; });
  root.querySelectorAll('[data-jcsv]').forEach((b) => b.onclick = () => saveBlob(new Blob([jobsCsv(jobList(), { ...state.jf, q: state.q })], { type: 'text/csv' }), `Ruh job cards ${todayIST()}.csv`));
  const jso = root.querySelector('#jso'); if (jso) jso.onchange = () => { state.jf = { ...state.jf, sort: jso.value }; draw(); };
  const jm = root.querySelector('#jmore'); if (jm) jm.onclick = () => { state.jf = { ...state.jf, more: (state.jf.more || 60) + 60 }; draw(); };
  root.querySelectorAll('[data-jp]').forEach((b) => b.onclick = () => { const x = bundleOf(b.dataset.jp); if (x) printJob(x); });
  root.querySelector('#ph').onclick = () => { stop(); if (COL) { COL = null; stopColourScan(); } onHome && onHome(); };   // audit #14: the camera is switched off when leaving
  wireMenus(root, draw);
  root.querySelectorAll('[data-bell]').forEach((b) => b.onclick = () => { state.tab = b.dataset.bell; state.open = ''; draw(); });
  root.querySelectorAll('.kfs').forEach((b) => b.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true), { find: { karigar: b.dataset.fk || '', design: b.dataset.fd || '' } }); });
  root.querySelectorAll('.kst').forEach((b) => b.onclick = () => karigarStatement(b.dataset.kn));
  root.querySelectorAll('.kgo').forEach((b) => b.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true), { type: b.dataset.kt, karigar: b.dataset.kn }); });
  // 19 Dec (design first): "Make again" on Home — a tap opens a Give slip with that design already picked; nothing is saved by the tap
  root.querySelectorAll('[data-dfag]').forEach((b) => b.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true),
    { type: 'I', designs: [{ design: b.dataset.dfag, sample: false, qty: {}, hold: {}, lot: '', colLots: {}, nw: [] }] }); });
  if (isMgr() && state.tab === 'hom') loadAgain(() => { if (state.tab === 'hom' && root.querySelector('.pr-main')) draw(); });
  if (isMgr() && state.tab === 'hom') loadNoEntry(() => { if (state.tab === 'hom' && root.querySelector('.pr-main')) draw(); });   // 1 Jan 2027: the Home card "Fabric given without entry"
  const pg2 = root.querySelector('[data-pg2]'); if (pg2) pg2.onclick = () => root.querySelector('#pg') && root.querySelector('#pg').click();
  const pg = root.querySelector('#pg');
  if (pg) pg.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true)); };
  const pfind = root.querySelector('#pfind'); if (pfind) pfind.onclick = () => { const names = pickNames(state.d) || {}; openFind({ lists: { designs: names['Design'] || [], karigars: names['Karigar / Unit'] || [], fabrics: names['Fabric'] || [] }, lang: lang() }); };
}
/* ---------- look (Ruh Look Spec, 1 Dec 2026): left rail on PC, bottom bar on phone (4 tabs + More), one main button ---------- */
const NAV = [['hom', 'home'], ['due', 'clock'], ['wh', 'box'], ['des', 'scissors'], ['kar', 'users'], ['job', 'file']];   // wh = Warehouse (6 Dec)
const extraTabs = () => [['day', 'home'], ['bal', 'file'], ['fab', 'box'], ['qcc', 'check'], state.d && state.d.level !== 'Viewer' && ['lbl', 'file'], ['col', 'search'], isMgr() && ['tdy', 'list'], isMgr() && ['lvp', 'chart'], isMgr() && ['flg', 'alert'], isMgr() && ['ctr', 'list'], isMgr() && ['prf', 'chart'], isMgr() && ['krep', 'chart'], isMgr() && ['drep', 'scissors'],
  isSA() && ['qc', 'flag'], isSA() && ['dup', 'alert'], isSA() && ['act', 'archive']].filter(Boolean);
const tabName = (k) => ({ wh: WL('title'), hom: L('home'), due: L('due'), des: L('designs'), kar: L('karigars'), job: L('jobs'), day: L('day'), fab: L('fab'), qcc: L('qcChk'), tdy: L('today'),
  lvp: L('lvp'), flg: L('flags'), qc: L('quality'), dup: L('dups'), act: L('act'), lbl: L('lbl'), col: L('col'), bal: BL('title'), krep: L('krReport'), drep: L('drReport'), ctr: CXL('title'), prf: PRF_NAME() })[k] || L('title');
// 20 Dec (Ankit approved the mocks): screens that are one job share one menu place, with a switch on top of the screen.
// Quality = QC check | Approvals & quality.  Reports = Karigar report | Design report | Lot vs PO.  The screens themselves are unchanged.
// A person who has only one screen of a set keeps it in the menu under its own name, as before.
// 20 Dec, second batch: Problems = Problems & red flags | Duplicates.  Warehouse | Fabric (the main tab keeps its name).  My day | Today's slips.
// 20 Dec 11:38 (Ankit: "its difficult to find"): Fabric and Today's slips are back in More as their own items (the Warehouse | Fabric and My day | Today's slips sets are taken out)
const SETS = { gq: ['qcc', 'qc'], gr: ['krep', 'drep', 'lvp', 'prf'], gp: ['flg', 'dup'] };
const SET_OF = Object.fromEntries(Object.entries(SETS).flatMap(([g, ks]) => ks.map((k) => [k, g])));
const SETW = { en: { gq: 'Quality', gr: 'Reports', gp: 'Problems' }, hi: { gq: 'क्वालिटी', gr: 'रिपोर्ट', gp: 'समस्याएँ' }, bn: { gq: 'কোয়ালিটি', gr: 'রিপোর্ট', gp: 'সমস্যা' } };
const setMine = (k) => { const g = SET_OF[k]; if (!g) return []; const have = [...NAV.map((x) => x[0]), ...extraTabs().map((x) => x[0])], m = SETS[g].filter((x) => have.includes(x)); return m.length > 1 ? m : []; };
const setHead = (k) => { const m = setMine(k); return !m.length || m[0] === k; };   // true = this tab keeps a menu place
const menuName = (k) => (setMine(k).length && (SETW[lang()] || SETW.en)[SET_OF[k]]) || tabName(k);   // a set with no name of its own keeps its first screen's name
const menuOn = (k) => state.tab === k || setMine(k).includes(state.tab);
const menuBadge = (k) => { const m = setMine(k); return m.length ? m.reduce((a, x) => a + badge(x), 0) : badge(k); };
const pairBar = () => { const m = setMine(state.tab); return m.length ? `<div class="pr-pair noprint" data-pair>${m.map((k) => { const n = badge(k); return `<button class="chip${state.tab === k ? ' on' : ''}" data-tab="${k}">${esc(tabName(k))}${n ? ' · ' + n : ''}</button>`; }).join('')}</div>` : ''; };
const uniq = (a) => [...new Set(a.map((x) => String(x || '').trim().toUpperCase()).filter(Boolean))].sort();
const whDesigns = () => uniq(bundles().map((b) => b.job.design)), whColours = () => uniq(bundles().flatMap((b) => b.cols.map((c) => c.name))), whFabrics = () => uniq(bundles().flatMap((b) => b.lines.map((l) => l.fabric)));
let whMemo = { d: null, w: null };
const wh = () => { if (whMemo.d !== state.d || !whMemo.w) whMemo = { d: state.d, w: whData(bundles(), todayIST()) }; return whMemo.w; };
const badge = (k) => (k === 'bal' ? balBadge() : k === 'wh' && state.d ? wh().counts.over : k === 'flg' ? flagList().length : k === 'qc' && isSA() ? qcCount() : k === 'dup' && isSA() ? dupCount() : 0);
const navBtn = (k, ic, cls = '') => { const n = menuBadge(k);
  return `<button data-tab="${k}" class="${menuOn(k) ? 'on' : ''}${cls}" title="${esc(menuName(k))}">${icon(ic, 22)}<span>${esc(menuName(k))}</span>${n ? `<i>${n > 99 ? '99+' : n}</i>` : ''}</button>`; };
/** PC: every screen in the rail; phone: the 4 main tabs + More (the rest open from a sheet) */
function navHtmlP() {
  const ex = extraTabs(), inMore = ex.some(([k]) => k === state.tab), n = ex.reduce((a, [k]) => a + badge(k), 0);
  const canSlip = state.d && state.d.level !== 'Viewer', PH = ['des', 'job'], inMoreP = PH.includes(state.tab);
  return `<nav class="rh-nav pr-nav noprint${canSlip ? ' pr-hasmid' : ''}" aria-label="Menu">${NAV.map(([k, ic]) => navBtn(k, ic, PH.includes(k) ? ' pr-p' : '') + (k === 'due' && canSlip ? `<span class="pr-gap" data-pg2 aria-hidden="true">${esc(L('slip'))}</span>` : '')).join('')}<hr class="pr-x">
    ${ex.filter(([k]) => setHead(k)).map(([k, ic]) => navBtn(k, ic, k === 'qcc' ? ' pr-x pr-q' : ' pr-x')).join('')}
    <button class="pr-m${inMore || state.more ? ' on' : ''}${inMoreP ? ' onp' : ''}" data-more="1">${icon('more', 22)}<span>${esc(L('more'))}</span>${n ? `<i>${n > 99 ? '99+' : n}</i>` : ''}</button></nav>`;
}
// Ankit 5 Dec 22:50 (mock approved): the side bar is short — Home, Due list, Designs, Karigars, Jobs, QC check, More. Every other screen
// sits under More in three groups. Nothing is removed. Phone: same sheet (Designs, Jobs and QC check are in it too).
const GRP = [['gDaily', ['des', 'job', 'day', 'bal', 'tdy', 'qcc', 'fab']], ['gTools', ['lbl', 'col']], ['gChecks', ['ctr', 'krep', 'drep', 'lvp', 'prf', 'flg', 'qc', 'dup', 'act']]];
const GW = { en: { gDaily: 'Daily work', gTools: 'Tools', gChecks: 'Checks' }, hi: { gDaily: 'रोज़ का काम', gTools: 'औज़ार', gChecks: 'जाँच' }, bn: { gDaily: 'রোজের কাজ', gTools: 'টুল', gChecks: 'যাচাই' } };
function moreSheet() {
  const all = [...NAV.filter(([k]) => ['des', 'job'].includes(k)).map(([k, ic]) => [k, ic, 'pr-ponly']), ...extraTabs().filter(([k]) => setHead(k)).map(([k, ic]) => [k, ic, k === 'qcc' ? 'pr-ponly' : ''])];
  const btn = ([k, ic, c]) => { const n = menuBadge(k); return `<button data-tab="${k}" class="${menuOn(k) ? 'on' : ''}${c ? ' ' + c : ''}">${icon(ic, 22)}<span>${esc(menuName(k))}</span>${n ? `<i>${n}</i>` : ''}</button>`; };
  const gw = GW[lang()] || GW.en;
  return `<div class="pr-shade" data-more="1"></div><div class="pr-sheet" role="dialog" aria-label="${esc(L('moreT'))}"><div class="pr-sh"><b>${esc(L('moreT'))}</b><button data-more="1" aria-label="${esc(L('close'))}">${icon('x', 20)}</button></div>
    ${GRP.map(([g, ks]) => { const l = ks.map((k) => all.find((x) => x[0] === k)).filter(Boolean); return l.length ? `<div class="pr-sgw${l.every((x) => x[2]) ? ' pr-ponly' : ''}" data-grp="${g}"><h4 class="pr-gh">${esc(gw[g])}</h4><div class="pr-sg">${l.map(btn).join('')}</div></div>` : ''; }).join('')}</div>`;
}
/** Super Admin on LIVE Production: TEST switch (shows the TEST lots; entries on TEST lots stay TEST) — PC rail + phone More sheet */
const tlBtn = () => '';
const skel = () => `<div class="pr-sk"></div><div class="pr-sk"></div><div class="pr-sk"></div>`;
/** empty = one short line + the main button */
const emptyHtml = () => `<div class="pr-empty"><p>${L('none')}</p>${state.d && state.d.level !== 'Viewer' && !state.q && !state.late ? `<button class="btn-main" data-pg2>${L('slip')}</button>` : ''}</div>`;
/** Give / Receive shortcuts on a karigar card (the slip opens with this karigar picked) */
const kgButtons = (n) => `<div class="kg-acts" style="display:flex;gap:8px;align-items:center;margin:6px 0 8px">${state.d && state.d.level !== 'Viewer' ? `<button class="kgo btn-main" style="flex:1;min-height:44px" data-kt="I" data-kn="${esc(n)}">${L('kGive')}</button><button class="kgo sl-soft" style="flex:1;min-height:44px;background:var(--gold-soft);border-radius:999px" data-kt="R" data-kn="${esc(n)}">${L('kBack')}</button>` : ''}
  ${menu('kg' + n, [{ label: L('stmt'), attr: `class="kst" data-kn="${esc(n)}"` }, { label: FSW[lang()] || FSW.en, attr: `class="kfs" data-fk="${esc(n)}"` }])}</div>`;
/** Karigar statement (Ankit 1 Dec, share option): what he holds per lot / stage, his record — printed / shared on WhatsApp */
function karigarStatement(name) {
  const k = kards().list.find((x) => x.n === name); if (!k) return;
  const K = L('kg'), u = (o) => { const p = {}; Object.keys(o || {}).forEach((x) => { const kk = x === 'SETS' ? 'PCS' : x; p[kk] = (p[kk] || 0) + o[x]; }); return Object.keys(p).map((x) => qty(p[x], x)).join(' · '); };
  const rows = k.lots.map((x) => `<tr><td>${esc(jcShow(x.job, x.d))}</td><td>${esc(x.d)}</td><td>${esc(stageName(x.stage))}</td><td>${dm(x.from)}</td><td class="n"><b>${u(x.out)}</b></td><td class="n">${x.due ? fmtQty(x.due, 'PCS') : x.due === 0 ? esc(K.complete) : ''}</td></tr>`).join('');
  const st = Object.keys(k.st).filter((s2) => k.st[s2].done).map((s2) => { const S = k.st[s2]; return `${esc(stageName(s2))}: ${S.done} ${K.done}, ${S.avg} ${K.avg}, ${S.on ?? 0}% ${K.on}, ${Number(S.rejPct) || 0}% ${K.rej}`; }).join('<br>');
  printPaper(`${L('stmtT')} · ${fmtName(name)}`, `<table class="ptab"><tr><th>${L('job')}</th><th>${L('designs')}</th><th>${L('stageW')}</th><th>${K.from}</th><th class="n">${L('inHand')}</th><th class="n">${K.due}</th></tr>${rows}</table>${st ? `<p><small>${st}</small></p>` : ''}`, `Ruh ${name} karigar statement`);
}
/** Alter / rework still with a karigar (Ankit 3 Dec 10:01): shown on his card as "Alter due", with the designs when the card is open.
 *  A karigar who has only alter goods (no lot) also gets a card. */
let ALT = [], altAt = 0;
const FSW = { en: 'Old slips', hi: 'पुरानी स्लिप', bn: 'পুরনো স্লিপ' };
const ALTW = { en: 'Alter due', hi: 'ऑल्टर बाकी', bn: 'অল্টার বাকি' };
const REFW = { en: 'Reference due', hi: 'रेफरेंस बाकी', bn: 'রেফারেন্স বাকি' }, REFT = { en: 'Reference', hi: 'रेफरेंस', bn: 'রেফারেন্স' };
const altKey = (n) => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase();
function loadAlt(force) { if (!force && Date.now() - altAt < 20e3) return; altAt = Date.now();
  try { if (!ALT.length) ALT = JSON.parse(LS.get('ruh.prod.alt') || '[]') || []; } catch { /* no saved copy */ }
  rpc('ruh_prod_alter_out').then((r) => { if (!Array.isArray(r)) return; const was = JSON.stringify(ALT); ALT = r; LS.set('ruh.prod.alt', JSON.stringify(r));
    if (was !== JSON.stringify(r) && state.tab === 'kar') draw(); }).catch(() => { /* keep the saved copy */ }); }
export const altFor = (list, name) => (list || []).filter((a) => altKey(a.karigar) === altKey(name));
export function altDueHtml(items, sa) { if (!items.length) return '';
  const sum = (l) => l.reduce((a, x) => a + (Number(x.out) || 0), 0), al = items.filter((x) => x.kind !== 'ref'), rf = items.filter((x) => x.kind === 'ref');
  return `<div class="pr-row1" data-alt-due style="background:var(--tint);border-radius:8px;padding:6px 8px"><b>${[al.length ? `${esc(ALTW[lang()] || ALTW.en)}: ${fmtQty(sum(al), 'PCS')}` : '', rf.length ? `${esc(REFW[lang()] || REFW.en)}: ${fmtQty(sum(rf), 'PCS')}` : ''].filter(Boolean).join(' · ')}</b>
    ${items.map((a) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px"><span style="min-width:0">${a.kind === 'ref' ? `<small>${esc(REFT[lang()] || REFT.en)}${a.for ? ' → ' + esc(a.for) : ''}</small> ` : ''}<b>${esc(a.design)}</b> · ${esc(fmtName(a.part))}${a.colour ? ' · ' + esc(fmtName(a.colour)) : ''}${a.since ? ` <small>· ${dm(a.since)}</small>` : ''}</span><b>${fmtNum(a.out)}</b>${altRowsHtml(a, sa)}</div>`).join('')}</div>`; }
/** Karigar tab (live karigarView / kgBuild_, run word for word on the phone): busiest first, late lots in red, open a card for his lots and stages */
function karigarHtml(q) {
  const K = L('kg'), out = kards(), u = (o) => { const p = {}; Object.keys(o || {}).forEach((x) => { const k = x === 'SETS' ? 'PCS' : x; p[k] = (p[k] || 0) + o[x]; }); return Object.keys(p).map((x) => qty(p[x], x)).join(' · '); };
  // T1 P26 (Google Karigars): filter chips with counts (All · Late · Has work · Free), initials with a red dot when late, tiles on PC
  const kf = state.kf || '', kOk = (k, f) => !f || (f === 'late' ? k.late > 0 : f === 'work' ? k.inHand > 0 : f === 'free' ? !(k.inHand > 0) : true);
  loadAlt(); loadBalSoft(draw);
  const altN = (n) => altFor(ALT, n).filter((x) => x.kind !== 'ref').reduce((a, x) => a + (Number(x.out) || 0), 0), refN = (n) => altFor(ALT, n).filter((x) => x.kind === 'ref').reduce((a, x) => a + (Number(x.out) || 0), 0), have = new Set(out.list.map((k) => altKey(k.n)));
  const only = [...new Map(ALT.filter((a) => !have.has(altKey(a.karigar))).map((a) => [altKey(a.karigar), a.karigar])).values()].map((n) => ({ n, lots: [], fab: {}, st: {}, inHand: 0, pcs: 0, late: 0, avg: null, on: null, rejPct: 0 }));
  const base = out.list.concat(only).filter((k) => !q || k.n.toLowerCase().includes(q) || k.lots.some((x) => String(x.d).toLowerCase().includes(q)));
  const chip = (f, t) => { const n = base.filter((k) => kOk(k, f)).length; return f && !n ? '' : `<button class="chip ${kf === f ? 'on' : ''}" data-kf="${f}">${esc(t)} ${fmtNum(n)}</button>`; };
  const chips = state.fo || kf ? `<div class="chips pr-fr">${chip('', L('all'))}${chip('late', L('late'))}${chip('work', K.hasWork)}${chip('free', K.free)}${chip('load', K.load)}</div>` : '';
  // T1 P26 (Google "Workload chart"): pieces with each karigar, most first, one bar each; a tap opens that karigar
  if (kf === 'load') { const w = base.filter((k) => k.pcs > 0).sort((a, c) => c.pcs - a.pcs).slice(0, 20), max = Math.max(1, ...w.map((k) => k.pcs));
    return chips + (w.length ? `<div class="card kg-load">${w.map((k) => `<button class="kz kg-bar" data-k="${esc(k.n)}"><span>${esc(fmtName(k.n))}</span>
      <i style="width:${Math.max(3, Math.round(100 * k.pcs / max))}%;${k.late ? 'background:var(--red,var(--red-2))' : ''}"></i><b>${fmtNum(k.pcs)}</b></button>`).join('')}</div>` : emptyHtml()); }
  const list = base.filter((k) => kOk(k, kf));
  if (!list.length) return chips + emptyHtml();
  const ini = (n) => esc(String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase());
  return chips + '<div class="kg-grid">' + list.map((k) => `<div class="lc pr-g${state.open === 'K|' + k.n ? ' open' : ''}"><div class="lc-1"><span class="kg-av">${ini(k.n)}${k.late ? '<i></i>' : ''}</span><button class="kz lc-t" data-k="${esc(k.n)}"><b>${esc(fmtName(k.n))}</b></button>
      ${k.late ? statusChip(`${k.late} ${L('late')}`, 'red') : ''}${altN(k.n) ? statusChip(`${ALTW[lang()] || ALTW.en} ${fmtNum(altN(k.n))}`, 'amber') : ''}${refN(k.n) ? statusChip(`${REFW[lang()] || REFW.en} ${fmtNum(refN(k.n))}`, 'amber') : ''}</div>
      <div class="lc-2">${dots(k.pcs ? `${NUM('stillHim')}: <b>${fmtQty(k.pcs, 'pcs')}</b>` : '', plural(k.inHand, K.lot1 || K.lots, K.lots), Object.keys(k.fab).length ? u(k.fab) : '')}</div>
      ${state.open === 'K|' + k.n ? `<div class="lc-2">${dots(k.avg !== null ? k.avg + ' ' + K.avg : '', k.on !== null ? k.on + '% ' + K.on : '', (Number(k.rejPct) || 0) + '% ' + K.rej)}</div>` : ''}
    ${state.open === 'K|' + k.n ? karTopHtml(k.lots.map((y) => [bundleOf(y.job), k.n, y.stage]).filter((y) => y[0])) + kgButtons(k.n) + balDueHtml(k.n) + altDueHtml(altFor(ALT, k.n), isSA()) + [...k.lots].sort((a, c) => String(a.stage).localeCompare(String(c.stage))).map((x, qi, arr) => `${qi === 0 || arr[qi - 1].stage !== x.stage
        ? '' : ''}${(() => { const bb = bundleOf(x.job), sub = `${x.job} · ${K.from} ${dm(x.from)} · ${x.days} ${L('days')}`;
        // 29 Dec 2026 (approved mock): one simple table per lot — To give · Given · Due · Back · With him + lump sizes; the old card stays only as a fallback
        const kmeta = { design: x.d, sub, late: x.late, photo: phImg(x.d, '', 36) }, card = bb ? (karSimpleCard(bb, k.n, x.stage, kmeta) || karigarLotCard(bb, k.n, x.stage, kmeta)) : '';
        return (card || `<div class="pr-row1${x.late ? ' late' : ''}">${phImg(x.d, '', 32)}<b>${esc(x.d)}</b> · ${esc(stageName(x.stage))}<br><small>${L('job')} ${esc(sub)}</small><div><b>${u(x.out)}</b> ${NUM('stillHim')}</div></div>`)
          + (bb ? entriesBox(bb, isSA(), (m) => m.stage === x.stage && sameK(m.k, k.n), `K|${k.n}|${x.job}|${x.stage}`) + closeHtml(bb, isSA(), state.d.level !== 'Viewer', isMgr()) : ''); })()}`).join('')
      + (Object.keys(k.st).length ? `<div class="pr-row1"><small>${Object.keys(k.st).filter((s) => k.st[s].done).map((s) => { const S = k.st[s];
        return `<b>${esc(stageName(s))}</b>: ${S.done} ${K.done}, ${S.avg} ${K.avg}, ${S.on ?? 0}% ${K.on}, ${Number(S.rejPct) || 0}% ${K.rej}${S.rank ? `, ${K.rank} ${S.rank} ${K.of} ${S.of}` : ''}`; }).join('<br>')}</small></div>` : '') : ''}</div>`).join('') + '</div>';
}
/* Add karigar from the Karigar card (Ankit 16 Dec 2026): own small word set (EN/HI/BN), owner only; saves to the same Karigars master as Ruh Central */
const AK_W = {
  en: { add: '+ Add karigar', title: 'Add karigar', name: 'Name', stage: 'Stage work', pick: 'Tap every stage he works on', code: 'Short code (optional)', save: 'Save', cancel: 'Cancel', needName: 'Type the name.', needStage: 'Pick at least one stage.', done: 'Karigar added', noAcc: 'Only an owner can add a karigar.' },
  hi: { add: '+ कारीगर जोड़ें', title: 'कारीगर जोड़ें', name: 'नाम', stage: 'स्टेज काम', pick: 'जिन स्टेज पर काम करता है, सब चुनें', code: 'छोटा कोड (ज़रूरी नहीं)', save: 'सेव करें', cancel: 'रद्द करें', needName: 'नाम लिखें।', needStage: 'कम से कम एक स्टेज चुनें।', done: 'कारीगर जोड़ा गया', noAcc: 'सिर्फ़ मालिक कारीगर जोड़ सकते हैं।' },
  bn: { add: '+ কারিগর যোগ', title: 'কারিগর যোগ', name: 'নাম', stage: 'স্টেজ কাজ', pick: 'যে যে স্টেজে কাজ করে, সব বাছুন', code: 'ছোট কোড (দরকার হলে)', save: 'সেভ করুন', cancel: 'বাতিল', needName: 'নাম লিখুন।', needStage: 'অন্তত একটি স্টেজ বাছুন।', done: 'কারিগর যোগ হয়েছে', noAcc: 'শুধু মালিক কারিগর যোগ করতে পারেন।' },
};
const akL = (k) => (AK_W[document.documentElement.lang] || AK_W.en)[k] || AK_W.en[k];
function addKarSheet() {
  const stages = ((state.d && state.d.stages) || []).slice().sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0));
  const sel = (state.ak && state.ak.stages) || [];
  const inSty = 'min-height:44px;padding:0 12px;border:1px solid var(--edge);border-radius:10px;font:500 15px/1 var(--sans,inherit);width:100%;box-sizing:border-box';
  const lbl = 'display:grid;gap:6px;font:600 14px/1.3 var(--sans,inherit);color:var(--ink)';
  return `<div class="pr-shade" data-akx></div><div class="pr-sheet pr-aksheet" role="dialog" aria-label="${esc(akL('title'))}">
    <div class="pr-sh"><b>${esc(akL('title'))}</b><button data-akx aria-label="${esc(akL('cancel'))}">${icon('x', 20)}</button></div>
    <div style="display:grid;gap:14px;padding:2px">
      <label style="${lbl}">${esc(akL('name'))}<input data-akname autocomplete="off" style="${inSty}" value="${esc((state.ak && state.ak.name) || '')}"></label>
      <div style="${lbl}"><span>${esc(akL('stage'))}</span><small class="muted" style="font-weight:400">${esc(akL('pick'))}</small>
        <div class="chips" style="display:flex;flex-wrap:wrap;gap:8px">${stages.map((x) => `<button type="button" class="chip${sel.includes(x.stage) ? ' on' : ''}" data-akst="${esc(x.stage)}">${esc(stageName(x.stage))}</button>`).join('')}</div></div>
      <label style="${lbl}">${esc(akL('code'))}<input data-akcode autocomplete="off" maxlength="12" style="${inSty}" value="${esc((state.ak && state.ak.code) || '')}"></label>
      <div data-akerr hidden style="color:var(--red-2);font:500 13px/1.3 var(--sans,inherit)"></div>
      <button class="btn-main big" data-aksave>${esc(akL('save'))}</button>
    </div></div>`;
}
const KG_CSS = CN_CSS + PF_CSS + KS_CSS + `.kg-av{position:relative;flex:none;width:40px;height:40px;border-radius:50%;background:var(--tint);color:var(--maroon);display:grid;place-items:center;font-weight:700;font-size:15px;margin-right:8px}
.kg-load{display:grid;gap:6px}.kg-bar{display:grid;grid-template-columns:minmax(90px,30%) 1fr auto;gap:8px;align-items:center;background:none;border:0;padding:4px 0;min-height:40px;text-align:left}
.kg-bar i{display:block;height:14px;border-radius:7px;background:var(--gold,var(--gold))}.kg-bar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kg-av i{position:absolute;top:0;right:0;width:11px;height:11px;border-radius:50%;background:var(--red,var(--red-2));border:2px solid var(--card)}
@media (min-width:900px){.kg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;align-items:start}.kg-grid>.lc.open{grid-column:1/-1}}`;
/** T1 P28 (Google More → "Problems & red flags"): every problem the engine finds on open lots, newest lot first — excess / short /
 *  rejected / extra fabric given / on hold / stock short; chips per kind with counts; a tap opens the job card */
let fmemo = { d: null, list: [] };
function flagList() {
  if (fmemo.d === state.d) return fmemo.list;
  const list = [];
  bundles().forEach((b) => { if (['Force Closed', 'Cancelled'].includes(b.res.status)) return;
    (b.res.flags || []).forEach((f) => { if (['excess', 'short', 'reject', 'extra', 'hold', 'stock'].includes(f.t)) list.push({ t: f.t, q: f.q, msg: f.msg, no: b.job.no, design: b.job.design, date: b.job.date }); }); });
  list.sort((a, c) => String(c.date).localeCompare(String(a.date)) || String(c.no).localeCompare(String(a.no)));
  return (fmemo = { d: state.d, list }).list;
}
function flagsHtml(q) {
  const FL = L('flk'), all = flagList().filter((f) => !q || String(f.no).toLowerCase().includes(q) || String(f.design).toLowerCase().includes(q)), k = state.ff || '';
  const kinds = [...new Set(all.map((f) => f.t))];
  const chips = `<div class="chips pr-fr"><button class="chip ${k ? '' : 'on'}" data-ff="">${L('all')} ${fmtNum(all.length)}</button>${kinds.map((t) => `<button class="chip ${k === t ? 'on' : ''}" data-ff="${t}">${esc(FL[t] || t)} ${fmtNum(all.filter((f) => f.t === t).length)}</button>`).join('')}</div>`;
  const list = all.filter((f) => !k || f.t === k);
  if (!list.length) return `<div class="pr-empty"><p>${L('noFlags')}</p></div>`;
  return chips + list.slice(0, 200).map((f) => `<div class="lc"><button class="jz lc-t" data-go="job" data-j="${esc(f.no)}" style="text-align:left;width:100%">
    <span>${phImg(f.design, '', 32)}<b>${esc(f.design)}</b> · ${esc(f.no)} · ${statusChip(FL[f.t] || f.t, f.t === 'hold' || f.t === 'stock' ? 'amber' : 'red')}</span><br><small class="muted">${esc(f.msg)}</small></button></div>`).join('');
}
/** Monthly output strip (live monthlyOutput_): pieces finished at the last stage, last 6 months; worked out again only when the data changes */
let outMemo = { ver: null, res: null };
function outputHtml() {
  if (outMemo.ver !== state.ver || !outMemo.res) outMemo = { ver: state.ver, res: monthlyOutput(state.d) };
  const m = Object.keys(outMemo.res); if (!m.length) return '';
  const max = Math.max(...m.map((k) => outMemo.res[k])) || 1;
  const name = (k) => fmtMonth(k);
  return `<div class="card" id="pout"><small class="label">${L('made')}</small><div style="display:flex;gap:6px;align-items:flex-end;margin-top:6px">${m.map((k) => `
    <div style="flex:1;text-align:center"><b>${fmtNum(Math.round(outMemo.res[k]))}</b><div style="height:${Math.max(4, Math.round(36 * outMemo.res[k] / max))}px;background:var(--gold,var(--gold));border-radius:4px 4px 0 0;margin:3px 4px 0"></div><small>${esc(name(k))}</small></div>`).join('')}</div></div>`;
}
/** T1 P24 (Google Designs): filter chips with counts — All · Late · At <stage> · Waiting for fabric (open lot, nothing given yet) */
const dfOk = (g, f) => !f || (f === 'late' ? g.late > 0 : f === 'wait' ? g.wait > 0 : f.startsWith('st:') ? g.at.has(f.slice(3)) : true);
function desChips(all) {
  if (!state.fo && !state.df) return '';   // look spec: filters closed until "Filter" is tapped (or one is picked)
  const f = state.df || '', stages = ((state.d && state.d.stages) || []).slice().sort((a, b) => (a.sort || 0) - (b.sort || 0)).map((x) => x.stage);
  const c = (k, t) => { const n = all.filter((g) => dfOk(g, k)).length; return k && !n ? '' : `<button class="chip ${f === k ? 'on' : ''}" data-df="${esc(k)}">${esc(t)} ${fmtNum(n)}</button>`; };
  return `<div class="chips pr-fr">${c('', L('all'))}${c('late', L('late'))}${stages.map((x) => c('st:' + x, `${L('atW') ? L('atW') + ' ' : ''}${stageName(x)}`)).join('')}${c('wait', L('waitFab'))}</div>`;
}
function designHtml(q) {
  const st = (x) => (L('status') || {})[x] || x;
  const all = designCards(q), cards = all.filter((g) => dfOk(g, state.df || ''));
  const mine = (q ? '' : outputHtml()) + (isSA() ? '' : requestsHtml(state.d, false));
  if (!cards.length) return mine + (all.length ? desChips(all) : '') + emptyHtml();
  return mine + desChips(all) + cards.map((g) => `<div class="lc pr-g${state.open === 'D|' + g.design ? ' open' : ''}"><div class="lc-1">${phImg(g.design, '', 44)}<button class="dz lc-t" data-d="${esc(g.design)}"><b>${esc(g.design)}</b></button>
      ${g.late ? statusChip(`${g.late} ${L('late')}`, 'red') : ''}</div>
      <div class="lc-2">${dots(plural(g.open, L('lotOpen1'), L('lotsOpen')), Object.keys(g.hand).length ? Object.keys(g.hand).map((u) => qty(g.hand[u], u)).join(' · ') + ' ' + L('withK') : '')}</div>
    ${state.open === 'D|' + g.design ? `<button class="kfs pr-sub" data-fd="${esc(g.design)}" style="margin:6px 0">${esc(FSW[lang()] || FSW.en)}</button>` + g.lots.map((l) => { const b = bundleOf(l.no);   // Ankit 09:28: one simple lot view (lot_view.js)
      return b ? lotViewHtml(b, { photo: phImg(g.design, (b.cols[0] || {}).name || '', 84), isSA: isSA(), canWrite: state.d.level !== 'Viewer', canLot: isMgr() })
        : `<div class="pr-row1"><b>${esc(jcShow(l.no, g.design))}</b> · ${dm(l.date)} · ${esc(st(l.status))}</div>`; }).join('') : ''}</div>`).join('');
}
/** Home numbers, worked out once per data version (and again when the QC data comes) */
let homeQcAsked = false, hmemo = { k: '', h: null };
function homeMemo() {
  const qc = qcHomeCounts(bundles()), k = state.ver + '|' + JSON.stringify(qc);
  if (hmemo.k !== k) hmemo = { k, h: homeData({ bundles: bundles(), rows: build(), d: state.d, today: todayIST(), qc, holds: qualityList(state.d).length }) };
  return hmemo.h;
}
async function load(quiet) {
  try {
    const d = await rpc(overlay() ? 'ruh_prod_test_data' : 'ruh_prod_data');
    state.d = d; state.ver = d.ver; state.msg = ''; state.off = false; altAt = 0;
    // Ankit 1 Dec: Manager / Dept Head / Super Admin land on Home; staff keep their Due list + Give / Receive
    if (!state.landed) { state.landed = true; if (['Manager', 'Admin', 'Super Admin'].includes(d.level) && state.tab === 'due') state.tab = 'hom'; }
    LS.set('ruh.prod', JSON.stringify(d));
    // 29 Dec 2026 (Ankit: "the screen is not staying"): after a slip is saved the data is reloaded quietly — the job card numbers arriving must NOT draw Production over the Saved screen (Print / WhatsApp / New slip)
    loadJobCards(() => { if (!quiet && here()) draw(); });   // job card numbers + POs of each design (10 Dec); the lists work without it
  } catch (e) {
    state.off = true;
    state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline');
  }
  if (!quiet && here()) draw();     // quiet = another screen is open (e.g. after a slip is saved): only the data is refreshed
  return state.d;
}
const here = () => typeof window.__ruhOpen !== 'function' || window.__ruhOpen() === 'production';   // SPA-01: still the app on screen?
async function poll() {
  if (!here()) return stop();   // SPA-01: Home or another app is on screen — stop asking, never draw over it
  if (document.hidden || qcFormOpen() || fabricFormOpen() || teamFormOpen() || oldFormOpen() || (state.tab === 'bal' && balBusy())) return;   // never refresh while a form is being filled
  if (state.tab === 'kar') { loadAlt(); loadBalSoft(draw); }
  try { const v = await rpc('ruh_prod_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
}
function stop() { clearInterval(timer); timer = null; }

// address of the open card (shell router, Ankit 13:21): #production/<tab>/open/<design | karigar | job>; refresh / Back reopen or close it
let routeOn = false;
function onRoute(e) { const r = e.detail || {}; if (r.app === 'production' && (r.item || [])[0] === 'give') { const t0 = Date.now(); const go = () => { if (Date.now() > t0 + 5000 || !root) return; const g = !root.querySelector('main.pr-slip') && root.querySelector('#pg'); if (g) g.click(); if (Date.now() < t0 + 2800) setTimeout(go, 300); }; go(); return; }   // a link to Give / Receive opens it: the button may not be drawn yet, and fresh data arriving in the first seconds can draw the lists over it once, so it looks again for 2.8 s
  if (r.app !== 'production' || !root || !timer) return;   /* audit #14: while a slip (or Home) owns the screen, Back never redraws the lists over it */ const it = r.item || [];
  const want = it[0] === 'open' && it[1] ? it[1] : ''; if (state.open !== want) { state.open = want; draw(); } }
export function openProduction(el, goHome, person) {
  if (!routeOn) { routeOn = true; addEventListener('ruh:route', onRoute); }
  root = el; onHome = goHome; me = person || me; loadCodes();
  const b1 = takeB1();   // B1: a GRN was sent from the PO app → open the Give slip pre-filled once the fresh data is in
  let goReq = null; try { goReq = LS.json('ruh.prod.goreq'); if (goReq) localStorage.removeItem('ruh.prod.goreq'); } catch (_) { /* best effort */ }
  if (goReq) state.tab = 'qc';   // opened from Ruh Central › Approvals "Open": land on the Requests tab, at this exact request
  try { state.d = JSON.parse(LS.get('ruh.prod') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; }
  if (state.d && !state.landed) { state.landed = true; if (['Manager', 'Admin', 'Super Admin', 'Department Head', 'General Manager', 'Owner'].includes(state.d.level) && state.tab === 'due') state.tab = 'hom'; }
  draw();       // saved data at once
  const p = load();       // then the server copy
  if (b1) p.then(() => openB1Slip(b1)).catch(() => { /* if the data could not load, the slip stays closed */ });
  if (goReq) p.then(() => { try { const q = (window.CSS && CSS.escape) ? CSS.escape(String(goReq)) : String(goReq).replace(/"/g, '\\"');
    const el2 = root.querySelector(`[data-rq="${q}"]`); if (el2) { el2.scrollIntoView({ block: 'center' }); el2.style.boxShadow = '0 0 0 2px var(--maroon)'; el2.style.borderRadius = '10px'; setTimeout(() => { try { el2.style.boxShadow = ''; } catch (_) { /* gone */ } }, 3000); } } catch (_) { /* the Requests tab is still shown */ } }).catch(() => {});
  rpc('ruh_prod_photos').then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) { PH = x; try { localStorage.setItem('ruh.prod.ph', JSON.stringify(x)); } catch { /* full */ } if (root.querySelector('[data-tab]')) draw(); } }).catch(() => {});
  stop(); timer = setInterval(poll, 20000);
}
// 19 Dec 2026 (Ankit, job card centre): "Make this lot again" — a Give slip opens with the colours, lot sizes and parts of that lot,
// as a new lot at its first stage. Nothing is saved until staff press Save; every box can be changed.
function openAgain(no) {
  const b = bundleOf(no); if (!b || !state.d) return;
  const r = repeatPreset(b), first = r.stages[0] || '';
  const preset = { type: 'I', _again: no, stage: first, karigar: '',
    designs: [{ design: r.design, sample: false, qty: {}, hold: {}, lot: '', colLots: {},
      nw: r.colours.map((c) => ({ colour: c.colour, lot: c.lot ? String(c.lot) : '',
        rows: c.parts.filter((p) => !first || !p.route.length || p.route[0] === first).map((p) => ({ part: p.part, fabric: p.fabric || p.part, uom: p.uom || 'MTR', qty: '' })) })) }] };
  stop();
  openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true), preset);
}
// B1: build a Give-slip preset from the GRN handoff (design, colours, received fabric as metres, PO lot pieces) and open it.
// Stage defaults to the lowest-sort stage (fabric's first stage); staff can change it. Nothing is saved until staff press Save.
function openB1Slip(b1) {
  if (!b1 || !state.d) return;
  const stages = (state.d.stages || []).slice().sort((a, c) => (Number(a.sort) || 0) - (Number(c.sort) || 0));
  const first = stages.length ? stages[0].stage : '';
  const preset = { type: 'I', _b1: true, stage: first, karigar: '',
    designs: (b1.designs || []).map((dd) => ({ design: dd.design, sample: false, qty: {}, hold: {}, lot: '', colLots: {},
      nw: (dd.colours || []).map((c) => ({ colour: c.colour, lot: c.lotPcs ? String(c.lotPcs) : '',
        rows: (c.fabrics || []).map((f) => ({ part: f.item, fabric: f.item, uom: f.uom || 'MTR', qty: f.metres || '', ...(b1.po ? { po: String(b1.po) } : {}) })) })) })) };
  stop();
  openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true), preset);
}
