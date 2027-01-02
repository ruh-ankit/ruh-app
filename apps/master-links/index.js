// Ruh Master Links (Ruh home) — server build from "Rulebook – Master Links" (30 Nov 2026).
// Home: the server apps this person may open (PO, Production, Price List, Photo Upload, Accounts first) + cards; Apps (Google links);
// Approvals (decide, Approve all, "for your information" Seen / Undo); bell list; People (people.js); Setup (admin.js: Lists, Sheet,
// Departments, KPI, Archive — Super Admin); Help with Training.
// One read call (public.ruh_ml_data): only what this person may see. Saved data first, then every 20 s "anything new?".
// Parallel run: every decision / change made here is a TEST row (schema masterlinks); the Google Master Links stays the real one.
import { hsnCard, wireHsn } from './hsn_load.js';
import { rpc } from '../../shared/auth.js';
import { softSet } from '../../shared/soft.js';
import { pick, lang, t as w } from '../../shared/words.js';
import { topBar, wireMenus, menu, listCard, statusChip, dots, howTo } from '../../shared/clean.js';
import { card, grid, rows, icon, navHtml, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtName, fmtDate, fmtTime, fmtNum } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';
import { liveData } from '../../shared/live.js';
import { save, plain, saveDoor } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { viewReal, masterMap, canSeeMasterLinks } from '../../shared/config.js';
import { td, openWaiting } from '../../shared/waiting.js';
import { arrangeApprovals } from './approvals_filter.js';   // Ankit 12 Dec 19:50: one approvals page, grouped by person / department   // A3: moved to the shell so Home can count approvals without loading this app
import { reportsPanelHtml, wireReportsPanel } from '../../shared/reports_panel.js';   // Ankit 21 Dec: one central Reports hub (see + PDF + Excel), reads the shared registry
import { openPoReportsFull } from '../../shared/po_reports_full.js';
import { openProdReportsFull } from '../../shared/prod_reports_full.js';   // full Production reports screen (read-only)
import { openReportCards } from '../../shared/report_cards.js';   // Report cards screen: customer / agent / company (read-only, owner-gated)
const PREM_LBL3 = () => ({ en: '📋 Report cards', hi: '📋 रिपोर्ट कार्ड', bn: '📋 রিপোর্ট কার্ড' }[lang()] || '📋 Report cards');
const PREM_LBL2 = () => ({ en: '🧵 Production Reports — full view', hi: '🧵 प्रोडक्शन रिपोर्ट — पूरा व्यू', bn: '🧵 প্রোডাকশন রিপোর্ট — সম্পূর্ণ ভিউ' }[lang()] || '🧵 Production Reports — full view');   // premium PO reports screen (mock port, live data, 3 languages)
const RS = { q: '', group: 'All', mode: {}, premium: false };   // Reports tab state (search, area, Summary/Detailed per report; premium = PO full-view open)
const PREM_LBL = () => ({ en: '📊 Purchase reports', hi: '📊 परचेज़ रिपोर्ट', bn: '📊 পারচেজ রিপোর্ট' }[lang()] || '📊 Purchase reports');   // the one place for every Purchase report (Ankit 26 Dec 2026)
const PREM_BACK = () => ({ en: '← All reports', hi: '← सभी रिपोर्ट', bn: '← সব রিপোর্ট' }[lang()] || '← All reports');
import { peopleView, wirePeople, peopleBusy, ML_CV, peopleWho, peopleGo, accessWord } from './people.js';
import { LOGINS_TITLE } from './logins.js';
import { ML_CSS, skel, empty, seg, filterBox, top, appIc, typeIc, ic, lw } from './look.js';
import { adminView, adminGo, adminSub, SETUP_HOME, wireAdmin, adminBusy, designsOnlyView, wireDesignsOnly } from './admin.js';
import { staffView, wireStaff, staffReset, STAFF_TITLE } from './staff.js';
import { listsGo } from './lists.js';
// Ankit 19 Dec: Directory (nine lists with codes, person card, address) — loaded only when its tile is tapped, so Ruh Central opens as light as before
let DIRM = null, DIRP = null;
const dirLoad = (then) => { if (!DIRP) DIRP = import('./directory.js').then((m) => { DIRM = m; then && then(); }).catch(() => { DIRP = null; }); };
const DIR_TITLE = () => ({ en: 'Directory', hi: 'डायरेक्टरी', bn: 'ডিরেক্টরি' }[lang()] || 'Directory');
// Vendors Team (Ankit 22 Dec 2026): the buy side — loaded only when its tile is tapped, like the Directory
let VENM = null, VENP = null;
const venLoad = (then) => { if (!VENP) VENP = import('./vendors.js').then((m) => { VENM = m; then && then(); }).catch(() => { VENP = null; }); };
const VEN_TITLE = () => ({ en: 'Vendors Team', hi: 'वेंडर टीम', bn: 'ভেন্ডর টিম' }[lang()] || 'Vendors Team');
import { openParties, openMissing } from '../../shared/parties.js';
import { loadPeopleWait, peopleWaitHtml, bindPeopleWait } from '../../shared/cust_people.js';

const W = {
  en: { title: 'Ruh Central', poReal: 'PO · real', poCheck: 'Check', accept: 'Accept', ret: 'Return', cancel: 'Cancel', bWait: 'waiting for you', bAnswer: 'answers to my requests', bInfo: 'notes for your information', oldScreen: 'A new version is ready.', update: 'Update now', liveDec: 'Your decisions here are saved', hist: 'History', decBy: 'decided by', agent: 'My parties', collect: 'Collections', agents: 'Agents', pre: 'Pre-orders', health: 'Health Check', testDec: 'TEST practice — decisions are not real', sureAllN: 'Approve {n} requests?', home: 'Home', apps: 'Apps', appr: 'Approvals', train: 'Training', wait: 'Waiting for you', mine: 'My requests', allApps: 'All apps', reports: 'Reports',
    open: 'Open', sheet: 'Sheet', noLink: 'No link yet', oldApp: 'Old app, closed', search: 'Search', all: 'All', myApps: 'My apps', links: 'Links', docs: 'Docs & links', none: 'Nothing here',
    loading: 'Loading…', offline: 'No connection. Saved data.', Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected', Info: 'For your information',
    'Passed on': 'Passed on', Seen: 'Seen', howApps: 'Tap Open. The app opens in a new tab.', reason: 'Reason', people: 'People', help: 'Help', lists: 'Lists',
    approve: 'Approve', reject: 'Reject', pass: 'Pass on', undo: 'Undo', seen: 'Seen', allBtn: 'Approve all', upTo: 'Up to', count: 'requests', yes: 'Yes',
    back: 'Back', test: 'TEST', saved: 'Saved · TEST', typeReason: 'Type the reason', serverApps: 'Ruh apps', googleApps: 'Google apps', serverHealth: 'Server health', hcGreen: 'Everything running', hcAmber: 'Needs a look', hcRed: 'Problem — open', hcCheck: 'Checking…',
    bell: 'Notifications', answered: 'Answered', news: 'New', sureAll: 'Approve these requests?', howAppr: 'Decisions here are TEST. Decide in the Google app too.',
    po: 'Purchase Order', production: 'Production', pricelist: 'Price List', photo: 'Photo Upload', accounts: 'Accounts', tasks: 'Tasks', parcels: 'Parcels',
    sales: 'Sales', ba: 'Business Analysis', customer: 'Customer App', vendor: 'Vendor App', setup: 'App settings', ownerUndo: 'Undo change',
    pinned: 'Pinned', notShared: 'Not shared', hiddenC: 'Hidden', pin: 'Pin', unpin: 'Unpin', hide: 'Hide', show: 'Show', up: 'Move up', down: 'Move down',
    sortSheet: 'Sheet order', sortNew: 'Newest first', most: 'Used most', some: 'Used sometimes', rare: 'Used rarely', newTab: 'New tab', tabName: 'Tab name',
    toTab: 'Add to tab', delTab: 'Remove tab', save: 'Save', takeBack: 'Take back', hold: 'Hold', sendBack: 'Send back', backWhat: 'What should they re-check?', sentBack: 'Sent back' },
  hi: { title: 'रूह सेंट्रल', poReal: 'PO · असली', poCheck: 'देखें', accept: 'स्वीकार', ret: 'वापस भेजें', cancel: 'रद्द करें', bWait: 'आपके लिए बाकी', bAnswer: 'मेरी रिक्वेस्ट के जवाब', bInfo: 'आपकी जानकारी के लिए', oldScreen: 'नया वर्ज़न तैयार है।', update: 'अभी अपडेट करें', liveDec: 'आपके फ़ैसले यहीं सेव होते हैं', hist: 'इतिहास', decBy: 'फ़ैसला', agent: 'मेरी पार्टियाँ', collect: 'वसूली', agents: 'एजेंट', pre: 'प्री-ऑर्डर', health: 'हेल्थ चेक', testDec: 'टेस्ट अभ्यास — फ़ैसले असली नहीं', sureAllN: '{n} रिक्वेस्ट मंज़ूर करें?', home: 'होम', apps: 'ऐप', appr: 'मंज़ूरी', train: 'ट्रेनिंग', wait: 'आपके लिए बाकी', mine: 'मेरी रिक्वेस्ट', allApps: 'सभी ऐप', reports: 'रिपोर्ट',
    open: 'खोलें', sheet: 'शीट', noLink: 'लिंक अभी नहीं', oldApp: 'पुराना ऐप, बंद', search: 'खोजें', all: 'सब', myApps: 'मेरे ऐप', links: 'लिंक', docs: 'डॉक और लिंक', none: 'यहाँ कुछ नहीं',
    loading: 'लोड हो रहा है…', offline: 'कनेक्शन नहीं। सेव डेटा।', Pending: 'बाकी', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर', Info: 'आपकी जानकारी के लिए',
    'Passed on': 'आगे भेजा', Seen: 'देखा', howApps: 'खोलें दबाएँ। ऐप नए टैब में खुलेगा।', reason: 'कारण', people: 'लोग', help: 'मदद', lists: 'लिस्ट',
    approve: 'मंज़ूर', reject: 'नामंज़ूर', pass: 'आगे भेजें', undo: 'वापस', seen: 'देखा', allBtn: 'सब मंज़ूर', upTo: 'तक', count: 'रिक्वेस्ट', yes: 'हाँ',
    back: 'वापस', test: 'टेस्ट', saved: 'सेव · टेस्ट', typeReason: 'कारण लिखें', serverApps: 'रूह ऐप', googleApps: 'Google ऐप', serverHealth: 'सर्वर हेल्थ', hcGreen: 'सब ठीक चल रहा है', hcAmber: 'एक नज़र चाहिए', hcRed: 'समस्या — खोलें', hcCheck: 'देख रहे हैं…',
    bell: 'सूचनाएँ', answered: 'जवाब आया', news: 'नया', sureAll: 'ये रिक्वेस्ट मंज़ूर करें?', howAppr: 'यहाँ फ़ैसले टेस्ट हैं। Google ऐप में भी करें।',
    po: 'परचेज़ ऑर्डर', production: 'प्रोडक्शन', pricelist: 'प्राइस लिस्ट', photo: 'फोटो अपलोड', accounts: 'अकाउंट्स', tasks: 'काम', parcels: 'पार्सल',
    sales: 'सेल्स', ba: 'बिज़नेस एनालिसिस', customer: 'कस्टमर ऐप', vendor: 'वेंडर ऐप', setup: 'ऐप सेटिंग', ownerUndo: 'बदलाव वापस',
    pinned: 'पिन', notShared: 'किसी को नहीं', hiddenC: 'छिपे', pin: 'पिन करें', unpin: 'पिन हटाएँ', hide: 'छिपाएँ', show: 'दिखाएँ', up: 'ऊपर', down: 'नीचे',
    sortSheet: 'शीट क्रम', sortNew: 'नए पहले', most: 'ज़्यादा इस्तेमाल', some: 'कभी-कभी', rare: 'कम इस्तेमाल', newTab: 'नया टैब', tabName: 'टैब का नाम',
    toTab: 'टैब में डालें', delTab: 'टैब हटाएँ', save: 'सेव', takeBack: 'वापस लें', hold: 'होल्ड', sendBack: 'वापस भेजें', backWhat: 'वे क्या दोबारा देखें?', sentBack: 'वापस भेजा' },
  bn: { title: 'রুহ সেন্ট্রাল', poReal: 'PO · আসল', poCheck: 'দেখুন', accept: 'গ্রহণ', ret: 'ফেরত', cancel: 'বাতিল', bWait: 'আপনার জন্য বাকি', bAnswer: 'আমার অনুরোধের উত্তর', bInfo: 'আপনার জানার জন্য', oldScreen: 'নতুন ভার্সন তৈরি।', update: 'এখনই আপডেট', liveDec: 'আপনার সিদ্ধান্ত এখানে সেভ হয়', hist: 'ইতিহাস', decBy: 'সিদ্ধান্ত', agent: 'আমার পার্টি', collect: 'আদায়', agents: 'এজেন্ট', pre: 'প্রি-অর্ডার', health: 'হেলথ চেক', testDec: 'টেস্ট অনুশীলন — সিদ্ধান্ত আসল নয়', sureAllN: '{n}টি অনুরোধ অনুমোদন করবেন?', home: 'হোম', apps: 'অ্যাপ', appr: 'অনুমোদন', train: 'ট্রেনিং', wait: 'আপনার জন্য বাকি', mine: 'আমার অনুরোধ', allApps: 'সব অ্যাপ', reports: 'রিপোর্ট',
    open: 'খুলুন', sheet: 'শিট', noLink: 'লিংক এখনও নেই', oldApp: 'পুরনো অ্যাপ, বন্ধ', search: 'খুঁজুন', all: 'সব', myApps: 'আমার অ্যাপ', links: 'লিংক', docs: 'ডক ও লিংক', none: 'এখানে কিছু নেই',
    loading: 'লোড হচ্ছে…', offline: 'সংযোগ নেই। সেভ করা ডেটা।', Pending: 'বাকি', Approved: 'অনুমোদিত', Rejected: 'বাতিল', Info: 'আপনার জানার জন্য',
    'Passed on': 'এগিয়ে দেওয়া', Seen: 'দেখা', howApps: 'খুলুন চাপুন। অ্যাপ নতুন ট্যাবে খুলবে।', reason: 'কারণ', people: 'লোক', help: 'সাহায্য', lists: 'তালিকা',
    approve: 'অনুমোদন', reject: 'বাতিল', pass: 'এগিয়ে দিন', undo: 'ফেরান', seen: 'দেখা', allBtn: 'সব অনুমোদন', upTo: 'পর্যন্ত', count: 'অনুরোধ', yes: 'হ্যাঁ',
    back: 'ফিরে যান', test: 'টেস্ট', saved: 'সেভ · টেস্ট', typeReason: 'কারণ লিখুন', serverApps: 'রুহ অ্যাপ', googleApps: 'Google অ্যাপ', serverHealth: 'সার্ভার হেলথ', hcGreen: 'সব ঠিক চলছে', hcAmber: 'একবার দেখা দরকার', hcRed: 'সমস্যা — খুলুন', hcCheck: 'দেখছি…',
    bell: 'নোটিফিকেশন', answered: 'উত্তর এসেছে', news: 'নতুন', sureAll: 'এই অনুরোধগুলো অনুমোদন করবেন?', howAppr: 'এখানের সিদ্ধান্ত টেস্ট। Google অ্যাপেও করুন।',
    po: 'পারচেজ অর্ডার', production: 'প্রোডাকশন', pricelist: 'প্রাইস লিস্ট', photo: 'ছবি আপলোড', accounts: 'অ্যাকাউন্টস', tasks: 'কাজ', parcels: 'পার্সেল',
    sales: 'সেলস', ba: 'ব্যবসা বিশ্লেষণ', customer: 'কাস্টমার অ্যাপ', vendor: 'ভেন্ডর অ্যাপ', setup: 'অ্যাপ সেটিংস', ownerUndo: 'বদল ফেরান',
    pinned: 'পিন', notShared: 'কাউকে নয়', hiddenC: 'লুকানো', pin: 'পিন করুন', unpin: 'পিন সরান', hide: 'লুকান', show: 'দেখান', up: 'উপরে', down: 'নিচে',
    sortSheet: 'শিটের ক্রম', sortNew: 'নতুন আগে', most: 'বেশি ব্যবহার', some: 'মাঝে মাঝে', rare: 'কম ব্যবহার', newTab: 'নতুন ট্যাব', tabName: 'ট্যাবের নাম',
    toTab: 'ট্যাবে দিন', delTab: 'ট্যাব সরান', save: 'সেভ', takeBack: 'ফিরিয়ে নিন', hold: 'হোল্ড', sendBack: 'ফেরত পাঠান', backWhat: 'তারা কী আবার দেখবেন?', sentBack: 'ফেরত পাঠানো' },
};
const L = pick(W);
const GW = { en: { allOf: 'Approve all %n of %w', g: 'Group', none: 'All in one list', person: 'Employee wise', dept: 'By department', 'dept-person': 'Department, then person', new: 'Newest first', old: 'Oldest first', nodept: 'No department' },
  hi: { allOf: '%w के सब %n मंज़ूर करें', g: 'समूह', none: 'सब एक सूची में', person: 'कर्मचारी के हिसाब से', dept: 'विभाग से', 'dept-person': 'विभाग, फिर व्यक्ति', new: 'नया पहले', old: 'पुराना पहले', nodept: 'विभाग नहीं' },
  bn: { allOf: '%w-এর সব %n অনুমোদন করুন', g: 'দল', none: 'সব এক তালিকায়', person: 'কর্মচারী অনুযায়ী', dept: 'বিভাগ অনুযায়ী', 'dept-person': 'বিভাগ, তারপর ব্যক্তি', new: 'নতুন আগে', old: 'পুরনো আগে', nodept: 'বিভাগ নেই' } };
const gw = (k) => (GW[lang()] || GW.en)[k] || GW.en[k] || k;
const TONE = { Pending: 'amber', Approved: 'green', Rejected: 'red', 'Passed on': 'amber', Seen: 'green', 'Sent back': 'amber' };
// server apps on the home, in this order (target 1 Dec: the first five); [ruh_me app name, word, icon, Home button id in main.js]
// [name, word, icon, Home button id in main.js, who sees it beyond the app level — the same rule as the app list in main.js]
export const SERVER_APPS = [['Purchase Order', 'po', 'file', 'a-po'], ['Production', 'production', 'scissors', 'a-prod'], ['Price List', 'pricelist', 'rupee', 'a-pl'],
  ['Photo Upload', 'photo', 'camera', 'a-photo'], ['Accounts', 'accounts', 'chart', 'a-acc'], ['Tasks', 'tasks', 'check', 'a-tasks'], ['Parcels', 'parcels', 'box', 'a-parcels'],
  ['Sales', 'sales', 'users', 'a-sales'], ['Business Analysis', 'ba', 'chart', 'a-ba'], ['Customer App', 'customer', 'user', 'a-cust'], ['Vendor App', 'vendor', 'truck', 'a-vend', 'super'],
  ['Agent', 'agent', 'user', 'a-agent'], ['Collections', 'collect', 'rupee', 'a-collect', 'collect'], ['Agents', 'agents', 'users', 'a-agents', 'only'],
  ['Pre-orders', 'pre', 'inbox', 'a-pre', 'only'], ['Health Check', 'health', 'alert', 'a-hc', 'only']];
const S = { d: null, m: null, hc: null, tab: 'home', sub: 'wait', chip: 'all', q: '', hq: '', off: false, rej: null, all: false, sel: new Set() };
let root = null, onHome = null, live = null, routeWired = false;
// EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): screens opened from a card or from More, which no menu tab stands for,
// get /central/<menu tab>/v/<screen> (Help, Training, Directory, Vendors Team, Staff, Designs, Notices).
const OWN_LINK = ['help', 'directory', 'vendors', 'staff', 'designs', 'bell'];
// Deep link restore: open the exact Apps sub-tab (Masters / Links / Ruh Team) from /central/apps/<sub-tab> on a cold load or Back.
function wireRoute() {
  if (routeWired) return; routeWired = true;
  addEventListener('ruh:route', (e) => {
    if (!root || !e.detail || e.detail.app !== 'links') return;
    const item = e.detail.item || [], it = item[0];
    if (e.detail.tab === 'reports') { const want = { purchase: true, production: 'prod', cards: 'cards' }[it] || false; if (RS.premium !== want || S.tab !== 'reports') { RS.premium = want; S.tab = 'reports'; draw(); } return; }   // /central/reports/purchase opens the Purchase reports page
    if (it === 'v' && OWN_LINK.includes(item[1])) { if (S.tab !== item[1] || (item[1] === 'help' && (S.hsub === 'train') !== (item[2] === 'train'))) { S.tab = item[1]; S.rej = null; S.all = false; S.newTab = false; if (item[1] === 'help') S.hsub = item[2] === 'train' ? 'train' : 'help'; draw(); if (['people', 'help'].includes(S.tab) && !S.m) loadMore(); } return; }   // /central/more/v/help, /central/apps/v/directory …
    if (!it && OWN_LINK.includes(S.tab)) { S.tab = e.detail.tab && e.detail.tab !== '-' ? e.detail.tab : 'more'; draw(); return; }   // Back from such a screen
    if (it === 'setup') { S.tab = 'setup'; S.rej = null; S.all = false; if (item[1]) adminGo(item[1]); draw(); return; }   // /central/apps/setup/<kpi|depts|…>
    if (it && ['masters', 'links', 'people'].includes(it) && S.tab !== it) {
      S.tab = it; S.rej = null; S.all = false; draw();
      if (it === 'people' && !S.m) loadMore();
    }
  });
}

const meLocal = () => { try { return JSON.parse(LS.get('ruh.me') || 'null') || {}; } catch { return {}; } };
/** the server apps this person may open (from ruh_me: apps with a level), in the home order */
export function myServerApps(me = meLocal()) {
  const a = me.apps || {}, sup = me.owner !== undefined ? !!me.owner : me.level === 'Super Admin';   // owner switch only (5 Dec): Super Admin in one app is not an owner
  return SERVER_APPS.filter(([n, , , , rule]) => (a[n] && a[n] !== 'None') || (sup && rule));   // Collections shows only with its own access
}
/** a Google link as shown: the Super Admin's TEST copy laid over (none in "Real only"); archived TEST copies drop out */
export function linkShown(a) {
  const t = !viewReal() && a.tedit ? a.tedit : null;
  if (!t) return a;
  return t.archived ? null : { ...a, ...t.data, url: (t.data && t.data.url) || a.url, test: true };
}
/** links for the Apps tab. chip: all | pinned | mine | docs | notshared | hidden | tab:<name>; sort: sheet | new; own order and
 *  hidden links from the person's prefs; search on name and "what it does" */
export function appList(d, chip = 'all', q = '', prefs = d.prefs || {}) {
  const k = q.trim().toLowerCase(), pins = prefs.pins || [], hid = prefs.hidden || [], order = prefs.order || [];
  const tab = chip.startsWith('tab:') ? (prefs.tabs || []).find((x) => x.name === chip.slice(4)) : null;
  let l = (d.apps || []).map(linkShown).filter(Boolean).filter((a) => (chip === 'hidden' ? hid.includes(a.name) : !hid.includes(a.name))
    && (chip === 'all' || chip === 'hidden' || (chip === 'pinned' && pins.includes(a.name)) || (chip === 'mine' && a.mine) || (chip === 'docs' && a.type !== 'App')
      || (chip === 'notshared' && a.type === 'App' && a.shared === 0) || (tab && (tab.apps || []).includes(a.name)))
    && (!k || `${a.name} ${a.what || ''}`.toLowerCase().includes(k)));
  const pos = (a) => { const i = order.indexOf(a.name); return i < 0 ? 1e6 + (a.sort ?? 1e5) : i; };
  l = prefs.sort === 'new' ? l.sort((x, y) => String(y.made || '').localeCompare(String(x.made || ''))) : l.sort((x, y) => pos(x) - pos(y));
  return l.sort((x, y) => (pins.includes(y.name) ? 1 : 0) - (pins.includes(x.name) ? 1 : 0));
}
/** usage group from the person's own Open taps (60 days): most = top third with taps, rarely = no taps */
export function useGroup(a, list) {
  const n = a.opens || 0; if (!n) return 'rare';
  const tops = list.map((x) => x.opens || 0).filter(Boolean).sort((p, q) => q - p);
  return n >= tops[Math.max(0, Math.ceil(tops.length / 3) - 1)] ? 'most' : 'some';
}
/** the bell: open waiting + answers to my requests of the last 7 days + unseen "for your information" (Super Admin) */
export function bellItems(d, now = Date.now()) {
  const week = now - 7 * 864e5;
  return [...openWaiting(d).map((a) => ({ kind: 'wait', a })),
    ...(d.mine || []).filter((a) => a.status !== 'Pending' && Date.parse(a.dat || a.at) > week).map((a) => ({ kind: 'answer', a })),
    ...(d.info || []).filter((a) => !a.seen && !td(a)).map((a) => ({ kind: 'info', a }))];
}
const trainName = (t) => (lang() === 'hi' && t.hi) || (lang() === 'bn' && t.bn) || t.card;
const trainUrl = (t) => (lang() === 'hi' && t.hi_url) || (lang() === 'bn' && t.bn_url) || t.en_url;
/** the old Google Apps Script apps are retired (Ankit 19 Dec 2026): their links are kept in the data but never offered to open */
const oldG = (u) => /^https?:\/\/script\.google\.com\//i.test(String(u || ''));
const openBtn = (url, name = '') => (oldG(url) ? statusChip(L('oldApp')) : url ? `<button class="btn-main" data-url="${esc(url)}" data-open="${esc(name)}">${L('open')}</button>` : statusChip(L('noLink')));
const APPN = { production: 'Production', 'photo-upload': 'Photo Upload', photo: 'Photo Upload', po: 'Purchase Order', purchase: 'Purchase Order', 'purchase-order': 'Purchase Order',
  pricelist: 'Price List', 'price-list': 'Price List', accounts: 'Accounts', tasks: 'Tasks', parcels: 'Parcels', sales: 'Sales', 'master-links': 'Master Links', 'staff account': 'Staff account' };
/** one spelling per app ("production" = "Production", "photo-upload" = "Photo Upload") */
export const appName = (x) => APPN[String(x || '').trim().toLowerCase()] || fmtName(x || '');
/** a person's name as typed, but an all-small name gets its first letter big ("anit" → "Anit") */
export const who = (x) => { const v = fmtName(x || ''); return /^[a-z]/.test(v) && !/[A-Z]/.test(v) ? v.charAt(0).toUpperCase() + v.slice(1) : v; };
/** first line of a request: app · what · record (job card / PO no.) — never a bare dot */
const head = (a) => `${appIc(appName(a.app))}<span class="lc-t"><b>${esc(appName(a.app))}</b>${esc(dots('', a.sa ? a.ref || '' : whatOf(a), a.sa ? whatOf(a) : a.ref || '').replace(/^/, whatOf(a) || a.ref ? ' · ' : ''))}</span>`;
// Staff account rows in the one inbox (accounts.sa_waiting, 12 Dec 2026): new entries + change / delete requests of a purchase.
// The server sends the fields; the line is written here in the person's language. Decided by Staff account's own doors (real).
const SAW = { en: { settle: 'Settlement', upTo: 'up to %d', sWork: 'Work', sSpent: 'Spent', sAdv: 'Advances', sPay: 'To pay', sTake: 'To take back', openSet: 'Open and settle', notNow: 'Not now', act: 'Actual', cnt: 'Counted', hShort: 'h', mShort: 'm', hours: 'Work hours', purchase: 'Bought', advance: 'Advance taken', personal: 'Personal advance', fuel: 'Fuel', edit: 'Change', delete: 'Delete', hrs: 'hours', forW: 'for %w', real: 'Real', selAll: 'Select all', selNone: 'Clear', apprN: 'Approve %n', rejN: 'Reject %n', holdN: 'Hold %n', sureN: 'Approve %n requests for real? They may affect money or stock.', nEnt: '%n entries', someBad: '%n could not be done' },
  hi: { settle: 'हिसाब', upTo: '%d तक', sWork: 'काम', sSpent: 'खर्च', sAdv: 'एडवांस', sPay: 'देना है', sTake: 'वापस लेना है', openSet: 'खोलें और हिसाब करें', notNow: 'अभी नहीं', act: 'असल', cnt: 'गिना', hShort: 'घं', mShort: 'मि', hours: 'काम के घंटे', purchase: 'खरीदा', advance: 'एडवांस लिया', personal: 'निजी एडवांस', fuel: 'ईंधन', edit: 'बदलाव', delete: 'हटाना', hrs: 'घंटे', forW: '%w के लिए', real: 'असली', selAll: 'सब चुनें', selNone: 'हटाएं', apprN: '%n मंज़ूर करें', rejN: '%n नामंज़ूर करें', holdN: '%n होल्ड', sureN: '%n रिक्वेस्ट असल में मंज़ूर करें? पैसे/स्टॉक पर असर पड़ सकता है।', nEnt: '%n एंट्री', someBad: '%n नहीं हो सकीं' },
  bn: { settle: 'হিসাব', upTo: '%d পর্যন্ত', sWork: 'কাজ', sSpent: 'খরচ', sAdv: 'অ্যাডভান্স', sPay: 'দিতে হবে', sTake: 'ফেরত নিতে হবে', openSet: 'খুলে হিসাব করুন', notNow: 'এখন নয়', act: 'আসল', cnt: 'গোনা', hShort: 'ঘ', mShort: 'মি', hours: 'কাজের ঘণ্টা', purchase: 'কেনা', advance: 'অগ্রিম নেওয়া', personal: 'ব্যক্তিগত অগ্রিম', fuel: 'জ্বালানি', edit: 'পরিবর্তন', delete: 'মোছা', hrs: 'ঘণ্টা', forW: '%w-এর জন্য', real: 'আসল', selAll: 'সব বাছুন', selNone: 'মুছুন', apprN: '%nটি অনুমোদন', rejN: '%nটি বাতিল', holdN: '%nটি হোল্ড', sureN: '%nটি অনুরোধ আসল হিসেবে অনুমোদন করবেন? টাকা/স্টকে প্রভাব পড়তে পারে।', nEnt: '%nটি এন্ট্রি', someBad: '%nটি করা যায়নি' } };
const saL = (k) => (SAW[lang()] || SAW.en)[k] || SAW.en[k] || k;
const saRs = (v) => '₹' + fmtNum(Math.round(Number(v) || 0));
const sa12 = (x) => { const m = /^(\d{1,2}):(\d\d)$/.exec(x || ''); if (!m) return ''; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'am' : 'pm'}`; };
const saSpan = (f, t) => (sa12(f) && sa12(t) ? `${sa12(f)} – ${sa12(t)}` : '');
const saQty = (q, un) => (q != null && q !== '' ? `${fmtNum(Number(q))} ${String(un || '').toLowerCase()}` : '');
export function saWhat(a) {
  if (a.sa === 's') { const c = a.calc || {}, b = Number(c.balance) || 0;   // a settlement asked by the person, up to his date; the sum is worked out now
    return dots(saL('settle'), saL('upTo').replace('%d', fmtDate(a.d)), `${saL('sWork')} ${saRs(c.pay)}`, `${saL('sSpent')} ${saRs(c.purchases)}`, `${saL('sAdv')} ${saRs(c.advances)}`, `${saL(b < 0 ? 'sTake' : 'sPay')} ${saRs(Math.abs(b))}`); }
  if (a.sa === 'r') { const o = a.was || {}, n = a.now || {};
    if (a.k === 'delete') return dots(saL('delete'), o.item || '', saQty(o.qty, o.unit), saRs(o.amount));
    const diff = [[o.item, n.item], [saQty(o.qty, o.unit), saQty(n.qty, n.unit)], [o.category, n.category], [o.whom, n.whom], [saRs(o.amount), saRs(n.amount)]]
      .filter(([x, y]) => String(x || '') !== String(y || '')).map(([x, y]) => `${x || '—'} → ${y || '—'}`).join(', ');
    return dots(saL('edit'), o.item || '', diff); }
  const day = a.d ? fmtDate(a.d) : '';   // the day of the entry itself (not the day it was typed)
  if (a.k === 'purchase') return dots(saL('purchase'), day, a.item || '', saQty(a.q, a.un), saRs(a.a), a.c || '', a.w ? saL('forW').replace('%w', a.w) : '');
  if (a.k === 'hours') {   // actual in – out next to what is counted for pay (whole hours), and that day's pay when the server can tell
    const act = saSpan(a.tf, a.tt), mins = Math.round((Number(a.h) || 0) * 60);
    return dots(saL('hours'), day, act ? `${saL('act')} ${act} (${fmtNum(Math.floor(mins / 60))} ${saL('hShort')} ${String(mins % 60).padStart(2, '0')} ${saL('mShort')})` : `${fmtNum(Number(a.h))} ${saL('hrs')}`,
      a.ch != null ? `${saL('cnt')} ${dots(saSpan(a.cf, a.ct), `${fmtNum(Number(a.ch))} ${saL('hrs')}`)}` : '', a.p != null ? saRs(a.p) : ''); }
  return dots(saL(a.k), day, saRs(a.a), a.n || '');
}
// Purpose lines on every waiting row: why it is here, and what Approve will do (Ankit 25 Dec 2026).
const PW = {
  en: { why: 'Why this is here', then: 'If you approve', chk: 'Check first', how: 'How it is counted', in: 'In', out: 'Out', hrs: 'Hours', pay: 'Pay', cnt: 'counted', first: 'First', hours: 'hours', pcs: 'pcs', openOrd: 'Open order',
    rule: 'In by :30 counts from that hour. Out by :40 counts till that hour.',
    wHours: 'Work day to be paid', tHours: '%a is added to his pay', tHours0: 'The day is counted for his pay',
    wBuy: 'Money spent for the company', tBuy: '%a is added to what the company owes him',
    wAdv: 'Advance taken', tAdv: '%a will be cut at settlement',
    wSa: 'Staff account entry to check', tSa: 'The entry is saved in his account',
    wSet: 'He asked to settle his account', tSet: 'Opens his settlement. Nothing is paid from here.',
    wEdit: 'He asked to change a saved purchase', tEdit: 'The saved purchase is changed',
    wDel: 'He asked to remove a saved purchase', tDel: 'The saved purchase is removed',
    wOrd: 'New customer order to confirm', tOrd: 'Stock is checked and the order is approved',
    wOpen: 'Open order to confirm, designs to be chosen later', tOpen: 'The open order is approved',
    cZero: 'This order has no pieces',
    wProd: 'Staff asked to correct a saved production entry', tProd: 'The correction is made in the live entry',
    wPo: 'Purchase Order request', tPo: 'The request is approved in Purchase Order',
    wGoods: 'Goods came with a problem', tGoods: 'Accept keeps the goods as received',
    wChg: 'Change to saved data asked', tChg: 'The change is saved' },
  hi: { why: 'यह यहाँ क्यों है', then: 'मंज़ूर करने पर', chk: 'पहले जाँचें', how: 'गिनती कैसे हुई', in: 'आना', out: 'जाना', hrs: 'घंटे', pay: 'भुगतान', cnt: 'गिना गया', first: 'पहले', hours: 'घंटे', pcs: 'पीस', openOrd: 'ओपन ऑर्डर',
    rule: ':30 तक आने पर उसी घंटे से गिनती। :40 तक जाने पर उसी घंटे तक गिनती।',
    wHours: 'काम का दिन, भुगतान के लिए', tHours: '%a उसके भुगतान में जुड़ेगा', tHours0: 'यह दिन उसके भुगतान में गिना जाएगा',
    wBuy: 'कंपनी के लिए खर्च किया पैसा', tBuy: '%a कंपनी की देनदारी में जुड़ेगा',
    wAdv: 'एडवांस लिया', tAdv: '%a हिसाब के समय कटेगा',
    wSa: 'स्टाफ खाते की एंट्री जाँचनी है', tSa: 'एंट्री उसके खाते में सेव होगी',
    wSet: 'उसने हिसाब करने को कहा है', tSet: 'उसका हिसाब खुलेगा। यहाँ से कोई भुगतान नहीं होगा।',
    wEdit: 'उसने सेव की हुई खरीद बदलने को कहा', tEdit: 'सेव की हुई खरीद बदल जाएगी',
    wDel: 'उसने सेव की हुई खरीद हटाने को कहा', tDel: 'सेव की हुई खरीद हट जाएगी',
    wOrd: 'नया ग्राहक ऑर्डर, पक्का करना है', tOrd: 'स्टॉक जाँचकर ऑर्डर मंज़ूर होगा',
    wOpen: 'ओपन ऑर्डर पक्का करना है, डिज़ाइन बाद में चुने जाएँगे', tOpen: 'ओपन ऑर्डर मंज़ूर होगा',
    cZero: 'इस ऑर्डर में कोई पीस नहीं है',
    wProd: 'स्टाफ ने प्रोडक्शन की सेव एंट्री सुधारने को कहा', tProd: 'लाइव एंट्री में सुधार हो जाएगा',
    wPo: 'परचेज़ ऑर्डर की रिक्वेस्ट', tPo: 'रिक्वेस्ट परचेज़ ऑर्डर में मंज़ूर होगी',
    wGoods: 'माल में गड़बड़ी आई है', tGoods: 'स्वीकार करने पर माल जैसा आया वैसा रखा जाएगा',
    wChg: 'सेव डेटा बदलने की रिक्वेस्ट', tChg: 'बदलाव सेव होगा' },
  bn: { why: 'এটি এখানে কেন', then: 'অনুমোদন করলে', chk: 'আগে দেখে নিন', how: 'কীভাবে গোনা হয়েছে', in: 'আসা', out: 'যাওয়া', hrs: 'ঘণ্টা', pay: 'পাওনা', cnt: 'গোনা হয়েছে', first: 'প্রথম', hours: 'ঘণ্টা', pcs: 'পিস', openOrd: 'ওপেন অর্ডার',
    rule: ':30 পর্যন্ত এলে সেই ঘণ্টা থেকে গোনা। :40 পর্যন্ত গেলে সেই ঘণ্টা পর্যন্ত গোনা।',
    wHours: 'কাজের দিন, পাওনার জন্য', tHours: '%a তার পাওনায় যোগ হবে', tHours0: 'দিনটি তার পাওনায় গোনা হবে',
    wBuy: 'কোম্পানির জন্য খরচ করা টাকা', tBuy: '%a কোম্পানির দেনায় যোগ হবে',
    wAdv: 'অগ্রিম নেওয়া', tAdv: '%a হিসাবের সময় কাটা হবে',
    wSa: 'স্টাফ খাতার এন্ট্রি দেখতে হবে', tSa: 'এন্ট্রি তার খাতায় সেভ হবে',
    wSet: 'সে হিসাব মেটাতে বলেছে', tSet: 'তার হিসাব খুলবে। এখান থেকে কিছু দেওয়া হবে না।',
    wEdit: 'সে সেভ করা কেনাকাটা বদলাতে বলেছে', tEdit: 'সেভ করা কেনাকাটা বদলে যাবে',
    wDel: 'সে সেভ করা কেনাকাটা মুছতে বলেছে', tDel: 'সেভ করা কেনাকাটা সরে যাবে',
    wOrd: 'নতুন গ্রাহক অর্ডার, নিশ্চিত করতে হবে', tOrd: 'স্টক দেখে অর্ডার অনুমোদন হবে',
    wOpen: 'ওপেন অর্ডার নিশ্চিত করতে হবে, ডিজাইন পরে বাছা হবে', tOpen: 'ওপেন অর্ডার অনুমোদন হবে',
    cZero: 'এই অর্ডারে কোনো পিস নেই',
    wProd: 'স্টাফ প্রোডাকশনের সেভ এন্ট্রি ঠিক করতে বলেছে', tProd: 'লাইভ এন্ট্রিতে সংশোধন হবে',
    wPo: 'পারচেজ অর্ডারের অনুরোধ', tPo: 'অনুরোধ পারচেজ অর্ডারে অনুমোদন হবে',
    wGoods: 'মালে সমস্যা এসেছে', tGoods: 'গ্রহণ করলে মাল যেমন এসেছে তেমন রাখা হবে',
    wChg: 'সেভ ডেটা বদলের অনুরোধ', tChg: 'বদল সেভ হবে' },
};
const pw = (k) => (PW[lang()] || PW.en)[k] || PW.en[k] || k;
const isOrd = (a) => String(a.id || '').startsWith('ord:') && a.pcs != null;
const ordWhat = (a) => (isOrd(a) ? dots(String(a.what || '').split(' · ')[0], a.city || '', Number(a.pcs) > 0 ? `${fmtNum(Number(a.pcs))} ${pw('pcs')}` : '',
  Number(a.opn) > 0 ? `${pw('openOrd')} ${fmtNum(Number(a.opn))} ${pw('pcs')}` : '', a.onote || '', Number(a.amt) > 0 ? saRs(a.amt) : '') : '');
export function hoursDetail(a) {   // actual in / out next to what is counted, and the pay sum when the person's rule explains it exactly
  if (!(a.sa && a.k === 'hours' && a.ch != null && sa12(a.tf) && sa12(a.tt))) return '';
  const mins = Math.round((Number(a.h) || 0) * 60), ch = Number(a.ch), r = a.rule || {}, row = (l, x, y) => `<tr><td style="padding:3px 8px 3px 0;color:var(--mute)">${esc(l)}</td><td style="padding:3px 8px 3px 0">${esc(x)}</td><td style="padding:3px 0;font-weight:600">${esc(y)}</td></tr>`;
  let sum = '';
  if (r.basis === 'day' && a.p != null && Number(r.h) > 0) {
    const b = Number(r.b) || 0, h = Number(r.h), x = Number(r.x) || 0;
    if (ch >= h && b + (ch - h) * x === Number(a.p)) sum = `${pw('first')} ${fmtNum(h)} ${pw('hours')} ${saRs(b)}${ch > h ? ` + ${fmtNum(ch - h)} ${pw('hours')} × ${saRs(x)}` : ''}`;
    else if (ch < h && r.s && ch * x === Number(a.p)) sum = `${fmtNum(ch)} ${pw('hours')} × ${saRs(x)}`;
  }
  return `<details class="apv-d" style="margin:0 0 8px;border:1px solid var(--edge);border-radius:10px;padding:8px 10px"><summary style="cursor:pointer;color:var(--maroon);font-size:13px">${esc(pw('how'))}</summary>
    <table style="font-size:13px;margin-top:6px;border-collapse:collapse">${row(pw('in'), sa12(a.tf), `${pw('cnt')} ${sa12(a.cf)}`)}${row(pw('out'), sa12(a.tt), `${pw('cnt')} ${sa12(a.ct)}`)}
    ${row(pw('hrs'), `${fmtNum(Math.floor(mins / 60))} ${saL('hShort')} ${String(mins % 60).padStart(2, '0')} ${saL('mShort')}`, `${fmtNum(ch)} ${pw('hours')}`)}${a.p != null ? row(pw('pay'), sum, saRs(a.p)) : ''}</table>
    <div style="font-size:12px;color:var(--mute);margin-top:4px">${esc(pw('rule'))}</div></details>`;
}
export function purposeOf(a) {   // { why, then, warn } for one waiting row
  if (a.sa === 's') return { why: pw('wSet'), then: pw('tSet') };
  if (a.sa === 'r') return a.k === 'delete' ? { why: pw('wDel'), then: pw('tDel') } : { why: pw('wEdit'), then: pw('tEdit') };
  if (a.sa) {
    if (a.k === 'hours') return { why: pw('wHours'), then: a.p != null ? pw('tHours').replace('%a', saRs(a.p)) : pw('tHours0') };
    if (a.k === 'purchase') return { why: pw('wBuy'), then: pw('tBuy').replace('%a', saRs(a.a)) };
    if (a.k === 'advance') return { why: pw('wAdv'), then: pw('tAdv').replace('%a', saRs(a.a)) };
    return { why: pw('wSa'), then: pw('tSa') };
  }
  if (a.po) return a.po === 'ruh_po_issue' ? { why: pw('wGoods'), then: pw('tGoods') } : { why: pw('wPo'), then: pw('tPo') };
  if (a.open && a.app === 'Production') return { why: pw('wProd'), then: pw('tProd') };
  if (a.open && a.app === 'Customer') {
    const open = Number(a.opn) > 0 && !(Number(a.pcs) > 0);
    if (isOrd(a) && !(Number(a.pcs) > 0) && !(Number(a.opn) > 0)) return { why: pw('wOrd'), warn: pw('cZero') };
    return open ? { why: pw('wOpen'), then: pw('tOpen') } : { why: pw('wOrd'), then: pw('tOrd') };
  }
  if (a.open) return null;
  return { why: pw('wChg'), then: pw('tChg') };
}
const purBox = (lab, txt, bg, c1, c2) => `<div class="apv-p" style="background:${bg};border-radius:10px;padding:7px 10px;margin:0 0 8px"><div style="font-size:12px;color:${c1}">${esc(lab)}</div><div style="font-size:14px;font-weight:600;color:${c2};line-height:1.35">${esc(txt)}</div></div>`;
const whatOf = (a) => (a.sa ? saWhat(a) : ordWhat(a) || a.what || '');
const change = (a) => (a.field ? `${a.field}: ${a.old ?? '—'} → ${a.new ?? '—'}` : '');

// Server-health dot on Home: one green/amber/red for "is the system running" (public.ruh_hc_badge, operational areas only).
// Shown only to people who can open the Health Check app; taps straight into it. Loaded on its own, like loadPo.
let hcAt = 0;
function canHc() { return myServerApps().some(([n]) => n === 'Health Check'); }
function loadHc(force) {
  if (!force && Date.now() - hcAt < 30000) return; hcAt = Date.now();
  if (!canHc()) return;
  rpc('ruh_hc_badge').then((b) => { const was = JSON.stringify(S.hc); S.hc = b; if (JSON.stringify(b) !== was && root && S.tab === 'home') draw(); }).catch(() => {});
}
function hcCard() {
  if (!canHc()) return null;
  const b = S.hc, lv = (b && b.level) || '';
  const col = lv === 'red' ? 'var(--red)' : lv === 'amber' ? 'var(--amber)' : lv === 'green' ? 'var(--green)' : '#A9B2AD';
  const halo = lv === 'red' ? 'var(--red-soft)' : lv === 'amber' ? 'var(--amber-soft)' : lv === 'green' ? 'var(--green-soft)' : '#B8A99A22';
  const word = !b ? L('hcCheck') : lv === 'red' ? L('hcRed') : lv === 'amber' ? L('hcAmber') : L('hcGreen');
  const body = `<div class="dquick"><button class="dq" data-app="Health Check" style="align-items:center">`
    + `<i style="flex:none;width:14px;height:14px;border-radius:50%;background:${col};box-shadow:0 0 0 3px ${halo}"></i>`
    + `<span>${esc(word)}</span></button></div>`;
  return card('hc', 'alert', L('serverHealth'), body);
}

function homeView(d) {
  const st = (s) => d.mine.filter((m) => m.status === s).length;
  const mine = myServerApps();
  return grid([
    mine.length ? card('ruh', 'home', L('serverApps'), `<div class="dquick">${mine.map(([n, w, ic]) =>
      `<button class="dq" data-app="${esc(n)}">${icon(ic, 22)}<span>${esc(L(w))}</span></button>`).join('')}</div>`) : null,
    hcCard(),
    card('wait', 'bell', L('wait'), rows([{ n: openWaiting(d).length, label: L('appr'), go: 'appr:wait', tone: openWaiting(d).length ? 'rose' : '' }])),
    card('mine', 'inbox', L('mine'), rows([{ n: st('Pending'), label: L('Pending'), go: 'appr:mine' }, { n: st('Approved'), label: L('Approved'), go: 'appr:mine' },
      { n: st('Rejected'), label: L('Rejected'), go: 'appr:mine' }])),
  ].filter(Boolean));
}
function appCard(d, a, list) {
  const pr = d.prefs || {}, pin = (pr.pins || []).includes(a.name), hid = (pr.hidden || []).includes(a.name);
  return listCard({ attr: a.url && !oldG(a.url) ? ' data-rowopen style="cursor:pointer"' : '', title: `${typeIc(a.type)}<span class="lc-t">${pin ? '★ ' : ''}<b>${esc(fmtName(a.name))}</b></span>`, status: a.test ? statusChip(L('test'), 'amber') : '', sub: esc(dots(a.what || '', a.opens ? (lang() === 'en' ? `opened ${fmtNum(a.opens)}×` : `${fmtNum(a.opens)} ${lw('opens')}`) : '')),
    main: openBtn(a.url, a.name),
    menu: menu('ml:' + a.name, [{ label: L(pin ? 'unpin' : 'pin'), attr: `data-pf="pin" data-n="${esc(a.name)}"` },
      { label: L(hid ? 'show' : 'hide'), attr: `data-pf="hide" data-n="${esc(a.name)}"` },
      pr.sort === 'new' ? null : { label: L('up'), attr: `data-pf="up" data-n="${esc(a.name)}"` }, pr.sort === 'new' ? null : { label: L('down'), attr: `data-pf="down" data-n="${esc(a.name)}"` },
      ...(pr.tabs || []).map((t) => ({ label: `${L('toTab')}: ${t.name}${(t.apps || []).includes(a.name) ? ' ✓' : ''}`, attr: `data-pf="tab" data-t="${esc(t.name)}" data-n="${esc(a.name)}"` })),
      a.sheet ? { label: L('sheet'), attr: `data-url="${esc(a.sheet)}"` } : null]) });
}
function appsView(d) {
  if (S.newTab) return `<section class="card" style="display:grid;gap:12px"><div class="row2"><button data-tback>← ${L('back')}</button><b style="align-self:center">${L('newTab')}</b></div>
    <input id="tname" placeholder="${L('tabName')}" maxlength="30" autocomplete="off"><button class="btn-main big" data-tsave>${L('save')}</button></section>`;
  const pr = d.prefs || {}, list = appList(d, S.chip, S.q).filter((a) => d.me.super || !oldG(a.url));   // staff do not see the closed Google apps at all
  const chips = [['all', L('all')], ['pinned', L('pinned')], ['mine', L('myApps')], ['docs', L('docs')], d.me.super ? ['notshared', L('notShared')] : null,
    ...(pr.tabs || []).map((t) => ['tab:' + t.name, t.name]), (pr.hidden || []).length ? ['hidden', L('hiddenC')] : null].filter(Boolean);
  const groups = pr.sort !== 'new' && list.some((a) => a.opens);
  // pinned apps sit on top in their own group (Ankit 5 Dec, neat look); the rest stay grouped by how much they are used
  const isPin = (a) => (pr.pins || []).includes(a.name), pinL = S.chip === 'pinned' ? [] : list.filter(isPin), rest = pinL.length ? list.filter((a) => !isPin(a)) : list;
  const body = (pinL.length ? `<h4 class="label" data-pinhead>${L('pinned')}</h4>${pinL.map((a) => appCard(d, a, list)).join('')}` : '')
    + (groups ? ['most', 'some', 'rare'].map((g) => { const l = rest.filter((a) => useGroup(a, list) === g);
    return l.length ? `<h4 class="label">${L(g)}</h4>${l.map((a) => appCard(d, a, list)).join('')}` : ''; }).join('') : rest.map((a) => appCard(d, a, list)).join(''));
  const tab = S.chip.startsWith('tab:');
  return `<div class="ml-bar"><input id="mq" type="search" placeholder="${L('search')}" value="${esc(S.q)}"></div>
    <div class="ml-bar">${filterBox(`<div class="chips">${chips.map(([k, n]) => `<button class="chip${S.chip === k ? ' on' : ''}" data-chip="${esc(k)}">${esc(n)}</button>`).join('')}
      <button class="chip" data-tnew>+ ${L('newTab')}</button>${tab ? `<button class="chip" data-tdel="${esc(S.chip.slice(4))}">${L('delTab')}</button>` : ''}</div>
      <select id="msort" aria-label="Sort"><option value="sheet">${L('sortSheet')}</option><option value="new"${pr.sort === 'new' ? ' selected' : ''}>${L('sortNew')}</option></select>`, S.chip !== 'all' || pr.sort === 'new')}
    ${howTo(L('howApps'))}</div>
    <div data-list>${body ? `<div class="list">${body}</div>` : empty(L('none'))}</div>`;
}
// a tick box on every waiting row that can be decided right here (Ankit 12 Dec 18:47: all approvals), so several can be approved
// or rejected together. Not on: rows already decided in practice, goods-with-issue rows (Accept / Return / Cancel is a 3-way choice)
// and rows that can only be opened in their own app.
const tickable = (a, boss) => (a.sa ? a.sa !== 's' : a.po ? a.po !== 'ruh_po_issue' : a.open ? (a.app === 'Production' ? !a.test : !!(boss && a.app === 'Customer' && !a.test)) : !td(a));
const tick = (a, boss, ticks) => (ticks && tickable(a, boss) ? `<label style="display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;margin:-8px 4px -8px -8px;vertical-align:middle;float:left"><input type="checkbox" data-sack="${esc(a.id)}"${S.sel.has(a.id) ? ' checked' : ''} style="width:24px;height:24px;accent-color:var(--maroon)"></label>` : '');
function waitCard(a, sup, boss, ticks) {   // the row, with its purpose on top and the effect of Approve under it
  const card = waitCard0(a, sup, boss, ticks), p = purposeOf(a);
  if (!p) return card;
  const top = purBox(pw('why'), p.why, '#F1EDE2', '#A5803F', 'var(--maroon)');
  const end = hoursDetail(a) + (p.warn ? purBox(pw('chk'), p.warn, 'var(--red-soft)', 'var(--red)', 'var(--red)') : purBox(pw('then'), p.then, 'var(--green-soft)', 'var(--green)', 'var(--green)'));
  return card.replace(/^<div class="lc"([^>]*)>/, (m) => m + top).replace(/<\/div>\s*$/, `<div class="apv-e" style="margin-top:8px">${end}</div></div>`);
}
function waitCard0(a, sup, boss, ticks) {
  if (a.open) {   // an item decided inside its own app (e.g. a customer order)
    if (a.app === 'Production') {   // a Production fix request (pf:): the row is shown only to a Production Super Admin, who decides it right here
      return listCard({ title: tick(a, boss, ticks) + head(a), status: '',
        main: `<button class="btn-main" data-pdec="${esc(a.id)}">${L('approve')}</button>`,   // Approve runs the live fix
        menu: menu('pf:' + a.id, [{ label: L('reject'), attr: `data-rej="${esc(a.id)}"`, bad: true },
          { label: L('hold'), attr: `data-hold="${esc(a.id)}"` },   // Hold = send back to the person who asked
          { label: L('open'), attr: `data-oprod="${esc(a.id)}"` }]),   // Open lands on this exact request in Production
        sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at))) });
    }
    const canDec = boss && a.app === 'Customer' && !a.test;   // a boss (Super Admin / Owner / General Manager) approves/rejects the order right here (real, full stock check); Open still available to adjust pieces
    return listCard({ title: tick(a, boss, ticks) + head(a), status: a.test ? statusChip(L('test'), 'amber') : '',
      main: canDec ? `<button class="btn-main" data-odec="${esc(a.id)}">${L('approve')}</button>` : `<button class="btn-main" data-oapp="${esc(a.app)}">${L('open')}</button>`,
      menu: canDec ? menu('od:' + a.id, [{ label: L('reject'), attr: `data-rej="${esc(a.id)}"`, bad: true }, { label: L('open'), attr: `data-oapp="${esc(a.app)}"` }]) : undefined,
      sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at))) });
  }
  if (a.po) {   // Purchase Order request: decided by PO's own door (real when PO is LIVE, H1) — not a TEST step
    const goods = a.po === 'ruh_po_issue';
    return listCard({ title: tick(a, boss, ticks) + head(a),
      status: a.test ? statusChip(L('test'), 'amber') : goods ? statusChip(L('poCheck'), 'amber') : masterMap()['Purchase Order'] ? statusChip(L('poReal'), 'green') : '',
      main: `<button class="btn-main" data-podec="${esc(a.id)}" data-ok="1">${L(goods ? 'accept' : 'approve')}</button>`,
      menu: menu('ap:' + a.id, goods ? [{ label: L('ret'), attr: `data-rej="${esc(a.id)}" data-act="Returned"`, bad: true }, { label: L('cancel'), attr: `data-rej="${esc(a.id)}" data-act="Cancelled"`, bad: true }]
        : [{ label: L('reject'), attr: `data-rej="${esc(a.id)}"`, bad: true }]),
      sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at))) });
  }
  if (a.sa === 's') {   // a settlement request: never settled from here — it opens the person's settle screen with the asked date; "Not now" needs a reason
    return listCard({ title: head(a), status: statusChip(saL('real'), 'green'),
      main: `<button class="btn-main" data-saset="${esc(a.id)}">${esc(saL('openSet'))}</button>`,
      menu: menu('ap:' + a.id, [{ label: saL('notNow'), attr: `data-rej="${esc(a.id)}"`, bad: true }]),
      sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at))) });
  }
  if (a.sa) {   // Staff account: a new entry, or a change / delete of a purchase — approved here, for real
    return listCard({ title: tick(a, boss, ticks) + head(a), status: statusChip(saL('real'), 'green'),
      main: `<button class="btn-main" data-sadec="${esc(a.id)}">${L('approve')}</button>`,
      menu: menu('ap:' + a.id, [{ label: L('reject'), attr: `data-rej="${esc(a.id)}"`, bad: true }]),
      sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at))) });
  }
  const t = td(a);
  return listCard({ title: tick(a, boss, ticks) + head(a),
    status: t ? statusChip(`${L('test')} · ${L(t.d)}`, TONE[t.d] || 'amber') : (a.test ? statusChip(L('test'), 'amber') : ''),
    main: t ? '' : `<button class="btn-main" data-dec="Approved" data-id="${esc(a.id)}">${L('approve')}</button>`,
    menu: menu('ap:' + a.id, t ? [sup ? { label: L('takeBack'), attr: `data-dec="Back" data-id="${esc(a.id)}"` } : null]
      : [{ label: L('reject'), attr: `data-rej="${esc(a.id)}"`, bad: true }, sup ? null : { label: L('pass'), attr: `data-dec="Passed on" data-id="${esc(a.id)}"` }]),
    sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at), change(a), a.reason ? `${L('reason')}: ${a.reason}` : '', t && t.note ? t.note : '')) });
}
function rejectView(d) {
  const hold = S.rejKind === 'hold';   // the same screen is used to Reject (with a reason) and to Hold = send back (with what to re-check)
  const a = S.rej === 'bulk:sel' ? { what: saL('nEnt').replace('%n', fmtNum(S.sel.size)) } : d.waiting.find((x) => x.id === S.rej) || {};
  const ttl = hold ? L('sendBack') : L('reject');
  return `<section class="card" style="display:grid;gap:12px"><div class="row2"><button data-rback>← ${L('back')}</button><b style="align-self:center">${ttl}</b></div>
    <div>${esc(dots(appName(a.app), a.sa ? a.ref || '' : '', whatOf(a), a.sa ? '' : a.ref || '', change(a)))}</div>
    <input id="rr" placeholder="${hold ? L('backWhat') : L('typeReason')}" autocomplete="off"><button class="btn-main big" data-rsave>${ttl}</button></section>`;
}
function allView(d) {
  const cut = S.allAt || new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 16);
  const lim = Date.parse(cut + ':00+05:30'), n = openWaiting(d).filter((a) => !a.test && !a.po && !a.sa && Date.parse(a.at) <= lim).slice(0, 50).length;   // PO is decided one by one
  return `<section class="card" style="display:grid;gap:12px"><div class="row2"><button data-aback>← ${L('back')}</button><b style="align-self:center">${L('allBtn')}</b></div>
    <label style="display:grid;gap:4px"><span class="label">${L('upTo')}</span><input id="acut" type="datetime-local" value="${esc(cut)}"></label>
    <p><b>${n}</b> ${L('count')}</p><button class="btn-main big" data-asave data-n="${n}" ${n ? '' : 'disabled'}>${L('allBtn')} · ${n}</button></section>`;
}
// History / Decided: the last 3 weeks of decided approval requests across apps (read-only, Super-Admin gated server side)
async function loadHist() { S.hist = null; draw(); try { S.hist = await rpc('ruh_ml_history', { p_days: 21 }); } catch { S.hist = []; } draw(); }
function apprView(d) {
  if (S.rej) return rejectView(d);
  if (S.all) return allView(d);
  const sup = d.me.super;
  const boss = sup || ['Owner', 'General Manager'].includes(d.me.level);   // business approver: sees info + decides orders
  const nAll = openWaiting(d).filter((a) => !a.test && !a.po && !a.sa).length;   // rows the "Approve all" cutoff can actually pass (plain requests; PO and Staff are decided one by one)
  const subs = [['wait', L('wait'), openWaiting(d).length || ''], ['mine', L('mine'), d.mine.filter((a) => (a.status || 'Pending') === 'Pending').length || ''], boss ? ['info', L('Info'), (d.info || []).filter((a) => !a.seen && !td(a)).length || ''] : null, boss ? ['hist', L('hist')] : null].filter(Boolean);   // counts live on the tabs now (count tiles removed 22 Dec)
  // one inbox: everything that needs the owner lands in d.waiting from every app; filter by the app it came from
  const appsIn = S.sub === 'wait' ? [...new Set((d.waiting || []).map((a) => appName(a.app)))].sort() : [];
  const selApp = S.wapp && appsIn.includes(S.wapp) ? S.wapp : '';
  const waitRows = selApp ? d.waiting.filter((a) => appName(a.app) === selApp) : (d.waiting || []);
  const appf = S.sub === 'wait' && appsIn.length > 1 ? `<div class="ml-bar"><div class="chips">${[['', `${L('allApps')} ${(d.waiting || []).length}`]].concat(appsIn.map((n) => [n, `${n} ${d.waiting.filter((a) => appName(a.app) === n).length}`])).map(([k, lab]) => `<button class="chip${selApp === k ? ' on' : ''}" data-wapp="${esc(k)}">${esc(lab)}</button>`).join('')}</div></div>` : '';
  // rows can be ticked and decided together (Ankit 12 Dec 18:38, all apps 18:47): Select all, Approve n, Reject n
  const saRows = S.sub === 'wait' ? waitRows.filter((a) => tickable(a, boss)) : [];
  [...S.sel].forEach((id) => { if (!saRows.some((a) => a.id === id)) S.sel.delete(id); });
  const nSel = S.sel.size;
  const showTicks = saRows.length > 1;   // tick-boxes appear as a set with the bulk bar, never a lone orphan checkbox
  const selProd = [...S.sel].filter((id) => { const a = saRows.find((x) => x.id === id); return a && a.open && a.app === 'Production'; }).length;   // selected Production requests — only these can be sent back (Hold)
  const saBar = saRows.length > 1 ? `<div class="ml-bar" data-sabar style="gap:8px;flex-wrap:wrap"><button data-saall>${esc(nSel === saRows.length ? saL('selNone') : `${saL('selAll')} · ${fmtNum(saRows.length)}`)}</button>
    ${nSel ? `<button class="btn-main" data-sabok>${esc(saL('apprN').replace('%n', fmtNum(nSel)))}</button><button data-sabno style="color:var(--red)">${esc(saL('rejN').replace('%n', fmtNum(nSel)))}</button>${selProd ? `<button data-sabhold>${esc(saL('holdN').replace('%n', fmtNum(selProd)))}</button>` : ''}` : ''}</div>` : '';
  const deptOf = (u) => (d.depts || {})[String(u || '').trim().toLowerCase()] || '';
  const grpf = S.sub === 'wait' && waitRows.length > 1 ? `<div class="ml-bar"><div class="chips" data-wgrpbar>${['person', 'dept', 'dept-person', 'none'].map((g) => `<button class="chip${(S.wgrp || 'person') === g ? ' on' : ''}" data-wgrp="${g}">${esc(gw(g))}</button>`).join('')}</div><select data-wsort aria-label="${esc(gw('g'))}">${['new', 'old'].map((o) => `<option value="${o}"${(S.wsort || 'new') === o ? ' selected' : ''}>${esc(gw(o))}</option>`).join('')}</select></div>` : '';
  // Employee wise first (Ankit 24 Dec 2026): one box per employee — name, what is waiting, every request, and one button for all of that employee
  const wg = S.wgrp || 'person', byEmp = wg === 'person' || wg === 'dept-person';
  const body = S.sub === 'wait' ? arrangeApprovals(waitRows, { deptOf, group: wg, sort: S.wsort || 'new' }).map((g) => {
      const name = g.label ? g.label.split(' · ').map((x) => x === '(none)' ? gw('nodept') : who(x)).join(' · ') : '';
      const cards = g.rows.map((a) => waitCard(a, sup, boss, showTicks)).join('');
      if (!g.label) return cards;
      const apps = {}; g.rows.forEach((a) => { const n = appName(a.app); apps[n] = (apps[n] || 0) + 1; });
      const can = g.rows.filter((a) => tickable(a, boss)).map((a) => a.id), emp = byEmp ? who(g.person || '') : '';
      return `<section data-wgbox style="border:1px solid var(--sand);border-radius:14px;background:var(--card);padding:10px;margin:12px 0;display:grid;gap:8px">
        <div style="display:flex;align-items:center;gap:10px;padding:2px 4px">${byEmp ? `<i style="flex:none;width:36px;height:36px;border-radius:50%;background:var(--maroon);color:var(--on-brand);display:flex;align-items:center;justify-content:center;font-weight:700;font-style:normal">${esc((emp || '?').slice(0, 1))}</i>` : ''}
          <div style="min-width:0"><h3 data-wgh style="margin:0;font-size:15px">${esc(name)} · ${g.rows.length}</h3><p data-wgsum style="margin:2px 0 0;font-size:12px;color:var(--mute)">${esc(Object.keys(apps).sort().map((n) => `${n} ${fmtNum(apps[n])}`).join(' · '))}</p></div></div>
        ${cards}${byEmp && can.length > 1 ? `<button class="btn-main" data-grpall="${esc(can.join('|'))}">${esc(gw('allOf').replace('%n', fmtNum(can.length)).replace('%w', emp))}</button>` : ''}</section>`; }).join('')
    : S.sub === 'info' ? (d.info || []).map((a) => { const t = td(a); return listCard({ title: head(a),
        status: a.seen ? statusChip(L('Seen'), 'green') : t ? statusChip(`${L('test')} · ${t.d === 'Undo' ? L('ownerUndo') : L('Seen')}`, t.d === 'Undo' ? 'amber' : 'green') : statusChip(L('news'), 'red'),
        main: a.seen || t ? '' : `<button class="btn-main" data-dec="Seen" data-id="${esc(a.id)}">${L('seen')}</button>`,
        menu: menu('in:' + a.id, t ? [{ label: L('takeBack'), attr: `data-dec="Back" data-id="${esc(a.id)}"` }] : [{ label: L('ownerUndo'), attr: `data-dec="Undo" data-id="${esc(a.id)}"`, bad: true }]),
        sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at), change(a))) }); }).join('')
    : S.sub === 'hist' ? (S.hist == null ? skel(4) : (S.hist.length ? S.hist.map((a) => { const stt = String(a.status || '').toLowerCase(); const tone = stt.includes('reject') ? 'red' : (stt.includes('sent') || stt.includes('hold')) ? 'amber' : 'green';
        return listCard({ title: head({ app: a.app, what: a.what, ref: a.ref }), status: statusChip(String(a.status || '').replace(/^./, (x) => x.toUpperCase()), tone),
          sub: esc(dots(a.by ? who(a.by) : '', a.dec ? `${L('decBy')} ${who(a.dec)}` : '', fmtDate(a.at), fmtTime(a.at), a.note || '')) }); }).join('') : empty(L('none'))))
    : d.mine.map((a) => listCard({ title: head(a),
        status: statusChip(L(a.status || 'Pending') || a.status, TONE[a.status || 'Pending'] || ''),
        sub: esc(dots(a.by ? who(a.by) : '', fmtDate(a.at), a.note || '')) })).join('');
  return `<div class="ml-bar">${seg('sub', subs, S.sub)}
      ${sup && S.sub === 'wait' && nAll ? `<button class="btn-main" data-all>${L('allBtn')}</button>` : ''}</div>
    ${statusChip(masterMap()['Master Links'] ? L('liveDec') : L('testDec'), 'amber')}${appf}${saBar}${grpf}${body ? `<div class="list">${body}</div>` : empty(L('none'))}`;
}
/** the bell count in plain words: N waiting for you · N answers to my requests (7 days) · N notes "for your information" */
export function bellParts(d) { const c = { wait: 0, answer: 0, info: 0 }; bellItems(d).forEach((x) => c[x.kind]++); return c; }
function bellView(d) {
  const items = bellItems(d), c = bellParts(d);
  const line = [[c.wait, L('bWait')], [c.answer, L('bAnswer')], [c.info, L('bInfo')]].filter(([n]) => n).map(([n, w]) => `<b>${n}</b> ${esc(w)}`).join(' · ');
  return `${line ? `<p class="ml-bellsum">${line}</p>` : ''}<div class="list">${items.map(({ kind, a }) => listCard({ title: head(a),
    status: kind === 'wait' ? statusChip(L('wait'), 'amber') : kind === 'info' ? statusChip(L('Info'), 'red') : statusChip(L(a.status) || a.status, TONE[a.status] || ''),
    main: `<button class="btn-main" data-goto="${kind === 'wait' ? 'wait' : kind === 'info' ? 'info' : 'mine'}">${L('open')}</button>`,
    sub: esc(dots(fmtDate(a.dat || a.at), fmtTime(a.dat || a.at))) })).join('')}</div>${items.length ? '' : empty(L('none'))}`;
}
function trainView(d) {
  return d.training.length ? `<div class="list">${d.training.map((t) => listCard({ title: `${ic('file')}<b>${esc(trainName(t))}</b>`, main: openBtn(trainUrl(t)) })).join('')}</div>` : empty(L('none'));
}
function helpView(d) {
  const chips = d && d.training.length ? seg('hsub', [['help', L('help')], ['train', L('train'), d.training.length]], S.hsub === 'train' ? 'train' : 'help') : '';
  if (S.hsub === 'train' && d) return chips + trainView(d);
  const m = S.m; if (!m) return chips + skel();
  const k = S.hq.trim().toLowerCase();
  const list = m.help.filter((h) => !k || `${h.q} ${h.a} ${h.hi || ''} ${h.bn || ''} ${h.k || ''} ${h.app || ''}`.toLowerCase().includes(k)).slice(0, 60);
  return `${chips}<input id="hq" type="search" placeholder="${L('search')}" value="${esc(S.hq)}"><div class="ml-help" data-hlist>${list.map((h) =>
    `<details class="card"><summary><b>${esc(h.q)}</b> <span class="muted">${esc(h.app || '')}</span></summary><p>${esc((lang() === 'hi' && h.hi) || (lang() === 'bn' && h.bn) || h.a)}</p></details>`).join('') || empty(L('none'))}</div>`;
}

const loadMore = () => rpc('ruh_ml_more').then((m) => { S.m = m; draw(); }).catch(() => {});
/** PO requests and goods-with-issue rows waiting for the Super Admin (ruh_po_ml_waiting, H1) — shown in Waiting with the rest */
async function loadPo() {
  if (!S.d || !S.d.me.super) return;
  try {
    const l = await rpc('ruh_po_ml_waiting', { p_test: !viewReal() });
    const items = (l || []).map((x) => ({ id: 'po:' + x.id, poId: x.id, po: x.decide, app: 'Purchase Order', what: x.what, ref: x.po, by: x.by, at: x.at, test: !!x.test }));
    S.d = { ...S.d, waiting: [...(S.d.waiting || []).filter((a) => !a.po), ...items] }; draw();
  } catch { /* PO not reachable: Master Links still works */ }
}
async function poDecide(id, ok, note, act, btn) {
  const a = (S.d.waiting || []).find((x) => x.id === id); if (!a) return;
  const args = a.po === 'ruh_po_issue' ? { p_id: a.poId, p_action: ok ? 'Accepted' : act || 'Returned', p_remark: note || null } : { p_id: a.poId, p_approve: ok, p_note: note || null };
  try {
    const r = await save(a.po, args, btn);
    if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
    toast(a.test ? L('saved') : w('saved')); S.rej = null; S.rejAct = null; loadPo();
  } catch (e) { toast(String(e.message || e), true); }
}
async function decide(id, decision, note, btn) {
  try {
    const r = await save('ruh_ml_decide', { p_id: id, p_decision: decision, p_note: note || null }, btn);
    if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
    toast(r.real ? w('saved') : L('saved')); S.rej = null; S.d = await rpc('ruh_ml_data'); draw();
  } catch (e) { toast(String(e.message || e), true); }
}
// a Staff account row ('sa:e:<id>' entry, 'sa:r:<id>' change / delete request): decided by Staff account's own doors, for real
async function saDecide(id, ok, note, btn) {
  const a = ((S.d && S.d.waiting) || []).find((x) => x.id === id); if (!a) return;
  try {
    const r = await save(a.sa === 'r' ? 'ruh_sa_req' : a.sa === 's' ? 'ruh_sa_ask_decide' : 'ruh_sa_decide', { p: { id: String(a.said), act: ok ? 'ok' : 'no', reason: note || null } }, btn);
    if (!r || r.ok === false) return toast((r && (r['msg_' + lang()] || r.msg)) || 'Error', true);
    toast(w('saved')); S.rej = null; S.d = await rpc('ruh_ml_data'); draw();
  } catch (e) { toast(String(e.message || e), true); }
}
// the ticked rows, decided together. Each row goes through its own app's door, exactly as its single Approve / Reject does:
// Staff account rows in one call (ruh_sa_bulk), PO requests, customer orders and the other apps' requests one after another.
// A row that cannot be done is skipped and counted; the rest are done.
// kind: 'approve' | 'reject' | 'hold'. Hold = send back, which only Production fix requests support — the other apps have no "send back".
async function bulkDecide(kind, note, btn) {
  const rows = ((S.d && S.d.waiting) || []).filter((a) => S.sel.has(a.id)); if (!rows.length) return;
  const ok = kind === 'approve';
  if (ok && !(await sure(saL('sureN').replace('%n', fmtNum(rows.length))))) return;
  let bad = 0; if (btn) btn.disabled = true;
  const one = async (fn, args) => { try { const r = await save(fn, args); if (!r || r.ok === false) bad++; } catch { bad++; } };
  const isProd = (a) => a.open && a.app === 'Production';   // a Production fix request (pf:)
  const oneProd = async (a) => { const reqId = String(a.id).replace(/^pf:/, '');
    const body = kind === 'approve' ? { id: reqId, approve: true } : kind === 'hold' ? { id: reqId, sendback: true, note: note || '' } : { id: reqId, approve: false, why: 'Other', note: note || '' };
    try { const r = await saveDoor('production', 'decide', body); if (!r || r.ok === false) bad++; } catch { bad++; } };
  if (kind === 'hold') {   // only Production requests can be sent back; any other selected row is left as it is
    for (const a of rows.filter(isProd)) await oneProd(a);
  } else {
    const sa = rows.filter((a) => a.sa);
    if (sa.length) { try { const r = await save('ruh_sa_bulk', { p: { ids: sa.map((a) => `${a.sa}:${a.said}`), act: ok ? 'ok' : 'no', reason: note || null } }); bad += !r || r.ok === false ? sa.length : (r.failed || []).length; } catch { bad += sa.length; } }
    for (const a of rows.filter((x) => !x.sa)) {
      if (isProd(a)) await oneProd(a);
      else if (a.po) await one(a.po, { p_id: a.poId, p_approve: ok, p_note: note || null });
      else if (a.open) await one('ruh_ml_order', { p: { id: a.id, do: ok ? 'approve' : 'reject', note: note || null } });
      else await one('ruh_ml_decide', { p_id: a.id, p_decision: ok ? 'Approved' : 'Rejected', p_note: note || null });
    }
  }
  toast(bad ? saL('someBad').replace('%n', fmtNum(bad)) : w('saved'), !!bad); if (!bad) S.sel.clear(); S.rej = null; S.rejKind = null;
  try { S.d = await rpc('ruh_ml_data'); } catch { /* the next refresh brings it */ } draw(); loadPo();
}
// a customer order ('ord:<id>'): approve/reject it for real from the inbox — the server runs the same free-stock check as the app (short stock = a plain message, then tap Open to adjust)
async function orderDecide(id, decision, note, btn) {
  try {
    const r = await save('ruh_ml_order', { p: { id, do: decision, note: note || null } }, btn);
    if (!r || r.ok === false) return toast((r && (r['msg_' + lang()] || r.msg)) || 'Error', true);
    toast(w('saved')); S.rej = null; S.d = await rpc('ruh_ml_data'); draw();
  } catch (e) { toast(String(e.message || e), true); }
}
// a Production fix request ('pf:<id>'): Approve runs the live fix, Reject declines it, Hold sends it back to the asker — all through Production's own decide door
async function prodDecide(id, kind, note, btn) {
  const reqId = String(id).replace(/^pf:/, '');
  const body = kind === 'approve' ? { id: reqId, approve: true }
    : kind === 'hold' ? { id: reqId, sendback: true, note: note || '' }
    : { id: reqId, approve: false, why: 'Other', note: note || '' };
  try {
    const r = await saveDoor('production', 'decide', body, btn);
    if (!r || r.ok === false) {
      const msg = (r && r.msg) || 'Error';
      if (kind === 'approve') { S.rej = id; S.rejKind = 'reject'; toast(msg, true); return draw(); }   // Approve could not run (e.g. the job card was removed) → open Reject instead of a dead end
      return toast(msg, true);
    }
    toast(w('saved')); S.rej = null; S.rejKind = null; S.d = await rpc('ruh_ml_data'); draw();
  } catch (e) { toast(String(e.message || e), true); }
}
/** opens a server app from the home: back to the Ruh app list (main.js), then the same tap as its Home button */
function openApp(name) {
  const a = SERVER_APPS.find(([n]) => n === name); if (!a) return;
  live && live.stop(); onHome && onHome();
  const b = document.getElementById(a[3]); if (b) b.click();
}

/** my own Apps tab: pin, hide, move, own tabs, sort — saved for me only (TEST copy on the server); shown at once */
async function savePrefs(p) {
  S.d = { ...S.d, prefs: p }; draw();
  try { const r = await save('ruh_ml_prefs_save', { p }); if (!r || r.ok === false) toast((r && r.msg) || 'Error', true); } catch (e) { toast(String(e.message || e), true); }
}
function wireApps() {
  const pr = () => JSON.parse(JSON.stringify(S.d.prefs || {}));
  const so = root.querySelector('#msort'); if (so) so.onchange = () => savePrefs({ ...pr(), sort: so.value });
  const tn = root.querySelector('[data-tnew]'); if (tn) tn.onclick = () => { S.newTab = true; draw(); };
  const tb = root.querySelector('[data-tback]'); if (tb) tb.onclick = () => { S.newTab = false; draw(); };
  const ts = root.querySelector('[data-tsave]');
  if (ts) ts.onclick = () => { const n = root.querySelector('#tname').value.trim(); if (!n) return; const p = pr();
    p.tabs = [...(p.tabs || []).filter((t) => t.name !== n), { name: n, apps: [] }]; S.newTab = false; S.chip = 'tab:' + n; savePrefs(p); };
  const td = root.querySelector('[data-tdel]');
  if (td) td.onclick = () => { const p = pr(); p.tabs = (p.tabs || []).filter((t) => t.name !== td.dataset.tdel); S.chip = 'all'; savePrefs(p); };
  root.querySelectorAll('[data-pf]').forEach((b) => b.onclick = () => {
    const p = pr(), n = b.dataset.n, tog = (k) => { p[k] = p[k] || []; p[k] = p[k].includes(n) ? p[k].filter((x) => x !== n) : [...p[k], n]; };
    if (b.dataset.pf === 'pin') tog('pins');
    if (b.dataset.pf === 'hide') tog('hidden');
    if (b.dataset.pf === 'tab') { const t = (p.tabs || []).find((x) => x.name === b.dataset.t); if (t) t.apps = (t.apps || []).includes(n) ? t.apps.filter((x) => x !== n) : [...(t.apps || []), n]; }
    if (b.dataset.pf === 'up' || b.dataset.pf === 'down') {
      const cur = appList({ ...S.d, prefs: { ...p, pins: [] } }, 'all', '', { ...p, pins: [] }).map((a) => a.name), i = cur.indexOf(n), j = i + (b.dataset.pf === 'up' ? -1 : 1);
      if (i < 0 || j < 0 || j >= cur.length) return; [cur[i], cur[j]] = [cur[j], cur[i]]; p.order = cur;
    }
    savePrefs(p);
  });
}

// ---------- Ruh Central (Ankit 5 Dec, layout approved): Home · Approvals · Masters · People · More ----------
// Masters = every list in one place; apps only pick from them. Parties (accounts) · Products · Other lists. Nothing is removed:
// Apps, Setup and Help sit under More.
const CW = {
  en: { masters: 'Masters', more: 'More', parties: 'Parties', products: 'Products', other: 'Other lists', missing: 'Missing details', customers: 'Customers', agents: 'Agents', araths: 'Araths', transports: 'Transports', suppliers: 'Suppliers', karigars: 'Karigars',
    designs: 'Designs', colours: 'Colours', items: 'Fabrics & items', sizes: 'Sizes', units: 'Units, stages, slips', skus: 'SKUs', pWait: 'New accounts waiting', cAsk: 'Customers asked to change', apv: 'Approve', rej: 'Reject', open: 'Open', askedBy: 'asked by', apps: 'Apps', setup: 'App settings', help: 'Help' },
  hi: { masters: 'मास्टर', more: 'और', parties: 'पार्टियाँ', products: 'माल', other: 'बाक़ी सूचियाँ', missing: 'अधूरी जानकारी', customers: 'ग्राहक', agents: 'एजेंट', araths: 'आढ़त', transports: 'ट्रांसपोर्ट', suppliers: 'सप्लायर', karigars: 'कारीगर',
    designs: 'डिज़ाइन', colours: 'रंग', items: 'कपड़ा और आइटम', sizes: 'साइज़', units: 'यूनिट, स्टेज, स्लिप', skus: 'SKU', pWait: 'नए खाते रुके हैं', cAsk: 'ग्राहकों ने बदलने को कहा', apv: 'मंज़ूर करें', rej: 'नामंज़ूर', open: 'खोलें', askedBy: 'किसने कहा', apps: 'ऐप', setup: 'ऐप सेटिंग', help: 'मदद' },
  bn: { masters: 'মাস্টার', more: 'আরও', parties: 'পার্টি', products: 'মাল', other: 'বাকি তালিকা', missing: 'অসম্পূর্ণ তথ্য', customers: 'কাস্টমার', agents: 'এজেন্ট', araths: 'আড়ত', transports: 'ট্রান্সপোর্ট', suppliers: 'সাপ্লায়ার', karigars: 'কারিগর',
    designs: 'ডিজাইন', colours: 'রং', items: 'কাপড় ও আইটেম', sizes: 'সাইজ', units: 'ইউনিট, স্টেজ, স্লিপ', skus: 'SKU', pWait: 'নতুন অ্যাকাউন্ট অপেক্ষায়', cAsk: 'কাস্টমার বদলাতে বলেছেন', apv: 'অনুমোদন', rej: 'বাতিল করুন', open: 'খুলুন', askedBy: 'কে বলেছে', apps: 'অ্যাপ', setup: 'অ্যাপ সেটিংস', help: 'সাহায্য' },
};
const cw = (k) => (CW[lang()] || CW.en)[k] || CW.en[k];
// Ruh Team (Ankit 22 Dec 2026): the People area is shown as "Ruh Team" — all internal people + all app access + logins + powers
const RG = { pa: { en: 'People and access', hi: 'लोग और एक्सेस', bn: 'লোক ও অ্যাক্সেস' }, as: { en: 'App settings', hi: 'ऐप सेटिंग्स', bn: 'অ্যাপ সেটিংস' }, cust: { en: 'Customers and agents', hi: 'ग्राहक और एजेंट', bn: 'গ্রাহক ও এজেন্ট' }, ven: { en: 'Vendors and karigars', hi: 'वेंडर और कारीगर', bn: 'ভেন্ডর ও কারিগর' }, lists: { en: 'Lists', hi: 'सूचियाँ', bn: 'তালিকা' }, links: { en: 'App links', hi: 'ऐप लिंक', bn: 'অ্যাপ লিংক' }, col: { en: 'App colours', hi: 'ऐप के रंग', bn: 'অ্যাপের রং' }, chk: { en: 'Checks and archive', hi: 'जाँच और आर्काइव', bn: 'চেক ও আর্কাইভ' }, edit: { en: 'Add or change a link', hi: 'लिंक जोड़ें या बदलें', bn: 'লিংক যোগ বা বদল করুন' } };
const rg = (k) => RG[k][lang()] || RG[k].en;   // Ruh Central regrouping, step 1 (2 Jan 2027): two places, "People and access" and "App settings"
const teamWord = () => ({ en: 'Ruh Team', hi: 'रूह टीम', bn: 'রুহ টিম' }[lang()] || 'Ruh Team');
const RC_CSS = `<style>.rc-g{margin:14px 2px 8px;font-size:12.5px;font-weight:600;color:var(--gold,var(--gold))}.rc-t{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.rc-t button{position:relative;display:grid;justify-items:start;align-content:center;gap:6px;min-height:84px;padding:14px;border-radius:16px;background:var(--card);border:1px solid var(--sand);box-shadow:0 2px 10px rgba(70,30,25,.04);color:var(--ink);font-weight:600;font-size:15px;text-align:left}
.rc-t button .ic{color:var(--maroon)}.rc-t button:hover{background:var(--card);border-color:var(--edge)}.rc-t button i{position:absolute;top:10px;right:10px;font-style:normal;font-size:11px;font-weight:700;background:var(--maroon);color:var(--on-brand);border-radius:999px;padding:0 7px;line-height:1.7}</style>`;
// waiting party accounts (asked by staff): shown in Approvals and as a badge on Masters
let PW8 = null, pwAt = 0;
function loadPartyWait(force) { if (!force && Date.now() - pwAt < 30000) return; pwAt = Date.now();
  Promise.all(['Agent', 'Arat', 'Transport'].map((k) => rpc('ruh_central_parties', { p_kind: k }).then((r) => ((r && r.rows) || []).filter((x) => x.status === 'Waiting').map((x) => ({ ...x, kind: k, can: !!r.can_edit }))).catch(() => [])))
    .then((l) => { const n = l.flat(), was = JSON.stringify(PW8); PW8 = n; if (JSON.stringify(n) !== was && root && ['appr', 'masters'].includes(S.tab)) draw(); }); }
const partyWait = () => PW8 || [];
// what customers asked from their own app (GST, billing, delivery address, new branch, new transport): an Admin decides here
let CA8 = null, caAt = 0;
// people a customer's Owner wants to add (Purchaser / Accounts): an Admin approves here; the PIN shows once (shared/cust_people.js)
function loadCustAsks(force) { if (!force && Date.now() - caAt < 30000) return; caAt = Date.now();
  rpc('ruh_cust_self_requests').then((r) => { const n = { can: !!(r && r.can), rows: ((r && r.rows) || []).filter((x) => x.status === 'Waiting') }, was = JSON.stringify(CA8); CA8 = n; if (JSON.stringify(n) !== was && root && S.tab === 'appr') draw(); }).catch(() => { CA8 = CA8 || { can: false, rows: [] }; }); }
const custAsks = () => (CA8 ? CA8.rows : []);
const CAK = { gst: { en: 'GST number', hi: 'GST नंबर', bn: 'GST নম্বর' }, billing: { en: 'Billing name / address', hi: 'बिल का नाम / पता', bn: 'বিলের নাম / ঠিকানা' }, ship_to: { en: 'Delivery address', hi: 'डिलीवरी का पता', bn: 'ডেলিভারির ঠিকানা' }, branch: { en: 'New branch', hi: 'नई शाखा', bn: 'নতুন শাখা' }, transport: { en: 'New transport', hi: 'नया ट्रांसपोर्ट', bn: 'নতুন ট্রান্সপোর্ট' } };
const custAskCard = () => { const l = custAsks(), can = CA8 && CA8.can; return l.length ? `<section class="card" data-cask style="display:grid;gap:8px;margin-bottom:10px"><b>${esc(cw('cAsk'))} · ${l.length}</b>${l.map((x) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span style="min-width:0;flex:1 1 200px"><b>${esc(fmtName(x.shop || ''))}</b> <small class="muted">${esc((CAK[x.kind] || {})[lang()] || (CAK[x.kind] || {}).en || x.kind)}</small><br><small>${esc(Object.values(x.v || {}).join(', '))}</small></span>${can ? `<span style="display:flex;gap:6px"><button data-cadec="${esc(x.id)}" data-do="reject" style="min-height:40px">${esc(cw('rej'))}</button><button class="btn-main" data-cadec="${esc(x.id)}" data-do="approve" style="min-height:40px">${esc(cw('apv'))}</button></span>` : ''}</div>`).join('')}</section>` : ''; };
const rcTile = (go, name, ic, n) => `<button data-rc="${go}">${icon(ic, 22)}<span>${esc(name)}</span>${n ? `<i>${n}</i>` : ''}</button>`;
function mastersView(d) { const sup = !!d.me.super, full = canSeeMasterLinks();
  return `${RC_CSS}
    ${sup || d.me.designs || d.me.colours ? `<div class="rc-g">${esc(cw('products'))}</div><div class="rc-t" data-rcproducts>${sup || d.me.designs ? rcTile(sup ? 'setup:designs' : 'tab:designs', cw('designs'), 'scissors') : ''}${sup || d.me.colours ? rcTile(sup ? 'setup:colours' : 'tab:designs', cw('colours'), 'search') : ''}${sup ? rcTile('list:items', cw('items'), 'box') + rcTile('list:sizes', cw('sizes'), 'list') + rcTile('setup:skus', cw('skus'), 'file') : ''}</div>` : ''}
    ${sup ? `<div class="rc-g">${esc(cw('other'))}</div><div class="rc-t" data-rcother>${rcTile('list:units', cw('units'), 'list')}</div>${hsnCard()}` : ''}${full ? '' : ''}`; }
const partyWaitCard = () => { const l = partyWait(); return l.length ? `<section class="card" data-pwait style="display:grid;gap:6px;margin-bottom:10px"><b>${esc(cw('pWait'))} · ${l.length}</b>${l.map((x) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span><b>${esc(fmtName(x.name))}</b> <small class="muted">${esc([cw(x.kind === 'Agent' ? 'agents' : x.kind === 'Arat' ? 'araths' : 'transports'), x.city, x.asked_by ? `${cw('askedBy')} ${fmtName(x.asked_by)}` : ''].filter(Boolean).join(' · '))}</small></span><button class="btn-main" data-rc="party:${x.kind}" style="min-height:40px">${esc(cw('open'))}</button></div>`).join('')}</section>` : ''; };
function wireCentral() {
  wireHsn(root, draw);
  bindPeopleWait(root, () => { if (root && S.tab === 'appr') draw(); });
  root.querySelectorAll('[data-cadec]').forEach((b) => b.onclick = async () => { try { const r = plain(await save('ruh_cust_self_decide', { p: { id: b.dataset.cadec, decision: b.dataset.do } }, b)); toast((r && (r['msg_' + lang()] || r.msg)) || '', !r || r.ok === false); } catch (_) { toast('Error', true); } loadCustAsks(true); });
  root.querySelectorAll('[data-rc]').forEach((b) => b.onclick = () => { const [how, arg] = b.dataset.rc.split(':');
    if (how === 'missing') return void openMissing();
    if (how === 'party') return void openParties({ kind: arg, onChange: () => loadPartyWait(true) });
    if (how === 'go') { return void location.assign('/' + arg); }
    if (how === 'who') { peopleGo(arg); S.tab = 'people'; } else if (how === 'list') { listsGo(arg); adminGo('lists'); S.tab = 'setup'; } else if (how === 'setup') { adminGo(arg); S.tab = 'setup'; } else S.tab = arg;
    S.rej = null; S.all = false; S.newTab = false; draw(); if (['people', 'help'].includes(S.tab) && !S.m) loadMore(); });
}

function draw() {
  if (!root || S.old) return;
  const d = S.d, sup = !!(d && d.me.super);
  const boss = sup || !!(d && ['Owner', 'General Manager'].includes(d.me.level));   // business approver: sees the Info count too
  setTitle('Ruh Central', { masters: 'Masters', more: 'More', home: 'Home', apps: 'Apps', appr: 'Approvals', train: 'Training', people: 'Ruh Team', lists: 'Lists', setup: 'App settings', help: 'Help', staff: 'Staff', bell: 'Notifications', directory: 'Directory', vendors: 'Vendors Team', reports: 'Reports' }[S.tab]);
  // Ankit 09:25: below Super Admin / Owner / General Manager only Approvals + notifications (from the bell / My requests); Home = Ruh home
  // Ankit 2 Dec 08:36: a senior with 'Can manage people' ON also gets People (the server shows only people below, inside the scope)
  const mgr = sup || (() => { try { return !!(JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}).can_manage; } catch { return false; } })();
  const full = canSeeMasterLinks(); if (!full && !['appr', 'bell', ...(mgr ? ['people', 'staff'] : [])].includes(S.tab)) S.tab = 'appr';   // below GM: Agents / Araths / Transports are reached from the customer card ("Manage list")
  if (full && ['apps', 'more'].includes(S.tab)) S.tab = 'masters';   // Apps hub opens on Masters (Masters + People + Links folded into one Apps screen, Ankit 21 Dec)
  const PGRP = ['people', 'directory', 'vendors', 'staff'], SGRP = ['masters', 'links', 'apps', 'more', 'designs'];   // the screens under "People and access" and under "App settings"
  const setupHome = S.tab === 'setup' ? (SETUP_HOME[adminSub()] === 'people' ? 'people' : 'apps') : '';
  const pw8 = partyWait().length;
  const nav = full ? [{ key: 'home', name: L('home'), ic: 'home' }, { key: 'appr', name: L('appr'), ic: 'check', n: (d ? openWaiting(d).length : 0) + pw8 + custAsks().length },
    { key: 'people', name: rg('pa'), ic: 'users', n: pw8 }, { key: 'apps', name: rg('as'), ic: 'gear' }, { key: 'reports', name: L('reports'), ic: 'file' }]
    : [{ key: 'home', name: L('home'), ic: 'home' }, { key: 'appr', name: L('appr'), ic: 'check', n: d ? openWaiting(d).length : 0 }, mgr ? { key: 'people', name: L('people'), ic: 'users' } : null].filter(Boolean);
  loadPartyWait(); if (full) { loadCustAsks(); loadPeopleWait(() => { if (root && S.tab === 'appr') draw(); }); }
  const segBtn = (go, on, name) => `<button ${/^tab:(masters|links|people)$/.test(go) ? `data-tab="${go.slice(4)}"` : `data-rc="${go}"`} class="keepcase${on ? ' on' : ''}">${esc(name)}</button>`;
  // People and access: Ruh team · Access · Logins · Customers and agents · Vendors and karigars (Access and Logins: the Super Admin only)
  const whoTop = (a) => (a === 'people' && ['access', 'logins'].includes(peopleWho()) ? peopleWho() : '');
  const whoBtn = (a, k, name) => (a === 'people' ? `<button data-who="${k}" class="keepcase${whoTop(a) === k ? ' on' : ''}">${esc(name)}</button>` : segBtn('who:' + k, false, name));
  const peopleStrip = (a) => full ? `<div class="ml-seg"${a === 'people' ? ' data-route="people" data-route-sub' : ''} style="margin-bottom:12px">${whoTop(a) ? `<button data-who="role" class="keepcase">${esc(teamWord())}</button>` : segBtn('tab:people', a === 'people', teamWord())}${sup ? whoBtn(a, 'access', accessWord()) + whoBtn(a, 'logins', LOGINS_TITLE()) : ''}${segBtn('tab:directory', a === 'directory', rg('cust'))}${segBtn('tab:vendors', a === 'vendors', rg('ven'))}</div>` : '';
  // App settings: Lists · App links · App colours · Checks and archive
  const setStrip = (a) => full ? `<div class="ml-seg"${['masters', 'links'].includes(a) ? ` data-route="${a}"` : ''} style="margin-bottom:12px">${segBtn('tab:masters', a === 'masters', rg('lists'))}${segBtn('tab:links', a === 'links', rg('links'))}${sup ? segBtn('setup:appcol', a === 'appcol', rg('col')) + segBtn('setup:check', a === 'check', rg('chk')) : ''}</div>` : '';
  const setupStrip = () => (adminBusy() ? '' : setupHome === 'people' ? peopleStrip('') : setStrip({ sheet: 'links', appcol: 'appcol', check: 'check', arch: 'check' }[adminSub()] || 'masters'));
  const views = { home: homeView, masters: () => setStrip('masters') + mastersView(d), links: () => setStrip('links') + (sup && !S.newTab ? `<div style="margin:0 0 10px"><button type="button" class="keepcase" data-rc="setup:sheet" style="min-height:40px">${esc(rg('edit'))}</button></div>` : '') + appsView(d), reports: () => RS.premium ? `<div class="rpf-hostwrap" data-route="${RS.premium === 'prod' ? 'production' : RS.premium === 'cards' ? 'cards' : 'purchase'}"><style>main.ml:has(.rpf-hostwrap) .ml-top{display:none}</style><button class="btn" id="rpfBack" style="margin:0 0 2px;min-height:32px;padding:2px 10px;font-size:13px;border:0;background:none;box-shadow:none">${PREM_BACK()}</button><div id="rpfHost"></div></div>` : (`<button class="btn" id="rpfOpen" style="width:100%;margin:0 0 12px;padding:14px;font-size:15px;font-weight:700;background:var(--maroon-2);color:var(--on-brand);border:0;border-radius:12px;text-align:left">${PREM_LBL()}</button><button class="btn" id="prfOpen" style="width:100%;margin:0 0 12px;padding:14px;font-size:15px;font-weight:700;background:var(--maroon-2);color:var(--on-brand);border:0;border-radius:12px;text-align:left">${PREM_LBL2()}</button><button class="btn" id="rcOpen" style="width:100%;margin:0 0 12px;padding:14px;font-size:15px;font-weight:700;background:var(--maroon-2);color:var(--on-brand);border:0;border-radius:12px;text-align:left">${PREM_LBL3()}</button>` + reportsPanelHtml(RS)), appr: (x) => partyWaitCard() + custAskCard() + peopleWaitHtml() + apprView(x), train: trainView, bell: bellView, help: helpView,
    people: () => (peopleBusy() ? '' : peopleStrip('people')) + peopleView(S.m, mgr, sup, `${mgr ? `<button type="button" class="keepcase" data-rc="tab:staff">${esc(STAFF_TITLE(['en', 'hi', 'bn'].indexOf(lang())))}</button>` : ''}${sup ? `<button type="button" class="keepcase" data-rc="setup:depts">${esc({ en: 'Departments', hi: 'विभाग', bn: 'বিভাগ' }[lang()] || 'Departments')}</button><button type="button" class="keepcase" data-rc="setup:kpi">${esc({ en: 'KPI & Checklists', hi: 'KPI और चेकलिस्ट', bn: 'KPI ও চেকলিস্ট' }[lang()] || 'KPI & Checklists')}</button>` : ''}`, sup), setup: () => (sup ? `${setupStrip()}<div data-route="setup/${esc(adminSub())}">${adminView()}</div>` : ''), staff: () => staffView(['en', 'hi', 'bn'].indexOf(lang())), designs: () => (!sup && (d.me.designs || d.me.colours) ? designsOnlyView(d.me) : ''), directory: () => (!full ? '' : DIRM ? peopleStrip('directory') + `${RC_CSS}<div class="rc-t" data-rcparties style="margin-bottom:12px">${rcTile('missing:1', cw('missing'), 'alert')}</div>` + DIRM.directoryView() : (dirLoad(() => { if (root && S.tab === 'directory') draw(); }), skel(6))),
    vendors: () => (!full ? '' : VENM ? peopleStrip('vendors') + (sup ? `${RC_CSS}<div class="rc-t" data-rcother style="margin-bottom:12px">${rcTile('list:suppliers', cw('suppliers'), 'file')}${rcTile('list:karigars', cw('karigars'), 'scissors')}</div>` : '') + VENM.vendorsView() : (venLoad(() => { if (root && S.tab === 'vendors') draw(); }), skel(6))) };
  let ttl = { home: L('home'), apps: L('apps'), links: L('apps'), reports: L('reports'), appr: L('appr'), train: L('train'), bell: L('bell'), help: L('help'), people: teamWord(), setup: L('setup'), masters: cw('masters'), more: cw('more'), staff: STAFF_TITLE(['en','hi','bn'].indexOf(lang())), designs: ({ en: 'Designs', hi: 'डिज़ाइन', bn: 'ডিজাইন' }[lang()] || 'Designs'), directory: DIR_TITLE(), vendors: VEN_TITLE() }[S.tab] || L('home');
  if (full && (PGRP.includes(S.tab) || setupHome === 'people')) ttl = rg('pa'); else if (full && (SGRP.includes(S.tab) || setupHome === 'apps')) ttl = rg('as');   // every screen of a place carries the place's name
  const nums = !d ? [] : S.tab === 'help' && S.m ? [[S.m.help.length, lw('q'), 0, 'help:help'], d.training.length ? [d.training.length, L('train'), 0, 'train'] : null] : [];   // count tiles dropped on Links + Approvals (22 Dec): Links uses its filter chips; Approvals shows the counts on its own tabs
  const body = !d ? skel(6) : (S.tab === 'home' || S.rej || S.all || S.newTab || (S.tab === 'people' && peopleBusy()) || (S.tab === 'setup' && adminBusy()) ? '' : top(ttl, nums, S.tab === 'help' ? '' : L('help'))) + (views[S.tab] || homeView)(d);
  const n = d ? bellItems(d).length : 0;
  softSet(root).innerHTML = `${topBar({ title: L('title'), me: d ? d.me.name : '', live: !S.off, bell: 'data-bell="1"', n })}
    ${ML_CSS}<main class="ml">${OWN_LINK.includes(S.tab) && d ? `<i hidden data-route="v/${S.tab}${S.tab === 'help' && S.hsub === 'train' ? '/train' : ''}"></i>` : ''}
      ${S.off ? `<div class="msg">${L('offline')}</div>` : ''}${navHtml(nav, S.tab === 'bell' ? '' : full && PGRP.includes(S.tab) ? 'people' : full && SGRP.includes(S.tab) ? 'apps' : full && S.tab === 'setup' ? setupHome : S.tab === 'staff' && nav.some((n) => n.key === 'people') ? 'people' : full && ['help', 'train'].includes(S.tab) ? '' : S.tab)}${body}</main>`;
  wireCentral();
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { if (b.dataset.tab === 'home' && onHome) { live && live.stop(); S.tab = 'home'; return onHome(); }   // one home: Ruh home
    S.tab = b.dataset.tab; S.rej = null; S.all = false; S.newTab = false; draw();
    if (['people', 'help'].includes(S.tab) && !S.m) loadMore(); });
  const hq = root.querySelector('#hq');
  if (hq) hq.oninput = () => { S.hq = hq.value; const tmp = document.createElement('div'); tmp.innerHTML = helpView(S.d); root.querySelector('[data-hlist]').replaceWith(tmp.querySelector('[data-hlist]')); };
  root.querySelectorAll('[data-hsub]').forEach((b) => b.onclick = () => { S.hsub = b.dataset.hsub; draw(); if (!S.m) loadMore(); });
  root.querySelectorAll('[data-chip]').forEach((b) => b.onclick = () => { S.chip = b.dataset.chip; draw(); });
  root.querySelectorAll('[data-sub]').forEach((b) => b.onclick = () => { S.sub = b.dataset.sub; S.wapp = ''; draw(); if (S.sub === 'hist') loadHist(); });
  root.querySelectorAll('[data-wapp]').forEach((b) => b.onclick = () => { S.wapp = b.dataset.wapp; draw(); });
  root.querySelectorAll('[data-wgrp]').forEach((b) => b.onclick = () => { S.wgrp = b.dataset.wgrp; draw(); });
  root.querySelectorAll('[data-grpall]').forEach((b) => b.onclick = () => { S.sel = new Set(b.dataset.grpall.split('|')); bulkDecide('approve', null, b); });   // all of one employee: asks once, then the same doors as the tick boxes
  const ws = root.querySelector('[data-wsort]'); if (ws) ws.onchange = (e) => { e.stopPropagation(); S.wsort = ws.value; draw(); };
  root.querySelectorAll('[data-bell]').forEach((b) => b.onclick = () => { S.tab = 'bell'; draw(); });
  root.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => { S.tab = 'appr'; S.sub = b.dataset.goto; draw(); });
  root.querySelectorAll('button.dq[data-app]').forEach((b) => b.onclick = () => openApp(b.dataset.app));   // only the Home app tiles open an app (Ankit 09:19: a level picker in People opened Photo Upload)
  root.querySelectorAll('[data-dec]').forEach((b) => b.onclick = () => decide(b.dataset.id, b.dataset.dec, null, b));
  root.querySelectorAll('[data-odec]').forEach((b) => b.onclick = () => orderDecide(b.dataset.odec, 'approve', null, b));
  root.querySelectorAll('[data-pdec]').forEach((b) => b.onclick = () => prodDecide(b.dataset.pdec, 'approve', null, b));
  root.querySelectorAll('[data-rej]').forEach((b) => b.onclick = () => { S.rej = b.dataset.rej; S.rejKind = 'reject'; S.rejAct = b.dataset.act || null; draw(); });
  root.querySelectorAll('[data-hold]').forEach((b) => b.onclick = () => { S.rej = b.dataset.hold; S.rejKind = 'hold'; draw(); });   // Hold = send back, asks for a reason first
  root.querySelectorAll('[data-podec]').forEach((b) => b.onclick = () => poDecide(b.dataset.podec, true, null, null, b));
  root.querySelectorAll('[data-saset]').forEach((b) => b.onclick = () => { const a = ((S.d && S.d.waiting) || []).find((x) => x.id === b.dataset.saset); if (!a) return;
    LS.put('ruh.sa.gosettle', { u: a.u, upto: a.d, t: Date.now() }); live && live.stop(); onHome && onHome(); const t = document.getElementById('a-sacc'); if (t) t.click(); });   // the usual settle screen, date filled in
  root.querySelectorAll('[data-sadec]').forEach((b) => b.onclick = () => saDecide(b.dataset.sadec, true, null, b));
  root.querySelectorAll('[data-sack]').forEach((c) => c.onchange = () => { if (c.checked) S.sel.add(c.dataset.sack); else S.sel.delete(c.dataset.sack); draw(); });
  const sall = root.querySelector('[data-saall]'); if (sall) sall.onclick = () => { const l = [...root.querySelectorAll('[data-sack]')].map((c) => c.dataset.sack); if (S.sel.size === l.length) S.sel.clear(); else l.forEach((id) => S.sel.add(id)); draw(); };
  const sbo = root.querySelector('[data-sabok]'); if (sbo) sbo.onclick = () => bulkDecide('approve', null, sbo);
  const sbn = root.querySelector('[data-sabno]'); if (sbn) sbn.onclick = () => { S.rej = 'bulk:sel'; S.rejKind = 'reject'; draw(); };
  const sbh = root.querySelector('[data-sabhold]'); if (sbh) sbh.onclick = () => { S.rej = 'bulk:sel'; S.rejKind = 'hold'; draw(); };
  root.querySelectorAll('[data-oapp]').forEach((b) => b.onclick = () => { const map = { Customer: 'Sales' }; openApp(map[b.dataset.oapp] || b.dataset.oapp); });
  root.querySelectorAll('[data-oprod]').forEach((b) => b.onclick = () => { try { LS.put('ruh.prod.goreq', String(b.dataset.oprod).replace(/^pf:/, '')); } catch (_) { /* private window */ } openApp('Production'); });
  const rb = root.querySelector('[data-rback]'); if (rb) rb.onclick = () => { S.rej = null; S.rejKind = null; draw(); };
  const rs = root.querySelector('[data-rsave]');
  if (rs) rs.onclick = () => { const note = root.querySelector('#rr').value;
    if (String(S.rej).startsWith('po:')) { if (note.trim().length < 2) return toast(L('typeReason'), true); return poDecide(S.rej, false, note, S.rejAct, rs); }
    if (S.rej === 'bulk:sel') { if (note.trim().length < 2) return toast(L('typeReason'), true); return bulkDecide(S.rejKind === 'hold' ? 'hold' : 'reject', note, rs); }
    if (String(S.rej).startsWith('sa:')) { if (note.trim().length < 2) return toast(L('typeReason'), true); return saDecide(S.rej, false, note, rs); }
    if (String(S.rej).startsWith('ord:')) { if (note.trim().length < 2) return toast(L('typeReason'), true); return orderDecide(S.rej, 'reject', note, rs); }
    if (String(S.rej).startsWith('pf:')) { if (note.trim().length < 2) return toast(L('typeReason'), true); return prodDecide(S.rej, S.rejKind === 'hold' ? 'hold' : 'reject', note, rs); }
    decide(S.rej, 'Rejected', note, rs); };
  const al = root.querySelector('[data-all]'); if (al) al.onclick = () => { S.all = true; S.allAt = null; draw(); };
  const ab = root.querySelector('[data-aback]'); if (ab) ab.onclick = () => { S.all = false; draw(); };
  const ac = root.querySelector('#acut'); if (ac) ac.onchange = () => { S.allAt = ac.value; draw(); };
  const as = root.querySelector('[data-asave]');
  if (as) as.onclick = async () => {
    const n = as.dataset.n; if (!(await sure(L('sureAllN').replace('{n}', n)))) return;
    try {
      const r = await save('ruh_ml_approve_all', { p_before: new Date(Date.parse((S.allAt || root.querySelector('#acut').value) + ':00+05:30')).toISOString() }, as);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(`${L('saved')} · ${r.n}`); S.all = false; S.d = await rpc('ruh_ml_data'); draw();
    } catch (e) { toast(String(e.message || e), true); }
  };
  root.onclick = (e) => { let b = e.target.closest('[data-url]');
    if (!b && !e.target.closest('button,a,details,summary,input,select')) { const row = e.target.closest('[data-rowopen]'); b = row && row.querySelector('.lc-1 > [data-url]'); }   // a tap anywhere on an app's row opens it
    if (!b) return;   // links open in a new tab; my Open taps feed "Used most / rarely"
    window.open(b.dataset.url, '_blank', 'noopener'); if (b.dataset.open) rpc('ruh_ml_open', { p_name: b.dataset.open }).catch(() => {}); };
  const q = root.querySelector('#mq');
  if (q) q.oninput = () => { S.q = q.value; const tmp = document.createElement('div'); tmp.innerHTML = appsView(S.d); root.querySelector('[data-list]').replaceWith(tmp.querySelector('[data-list]')); wireApps(); wireMenus(root, draw); };
  if (S.tab === 'people') wirePeople(root, sup || (() => { try { return !!(JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}).can_manage; } catch { return false; } })(), draw, sup);
  if (S.tab === 'setup' && sup) wireAdmin(root, draw);
  if (S.tab === 'staff') wireStaff(root, draw);
  if (S.tab === 'directory' && DIRM) DIRM.wireDirectory(root, draw);
  if (S.tab === 'vendors' && VENM) VENM.wireVendors(root, draw);
  if (S.tab === 'designs' && !sup && d && (d.me.designs || d.me.colours)) wireDesignsOnly(root, draw);
  if (S.tab === 'links') wireApps();
  if (S.tab === 'reports') {
    if (RS.premium) {
      const host = root.querySelector('#rpfHost'); if (host) (RS.premium === 'prod' ? openProdReportsFull : RS.premium === 'cards' ? openReportCards : openPoReportsFull)(host, { rpc, me: (S.d && S.d.me && S.d.me.name) || '' });
      const bk = root.querySelector('#rpfBack'); if (bk) bk.onclick = () => { RS.premium = false; draw(); };
    } else {
      wireReportsPanel(root, RS, draw, { rpc, onOpenApp: (app) => openApp(app) });
      const op = root.querySelector('#rpfOpen'); if (op) op.onclick = () => { RS.premium = true; draw(); };
      const op2 = root.querySelector('#prfOpen'); if (op2) op2.onclick = () => { RS.premium = 'prod'; draw(); };
      const op3 = root.querySelector('#rcOpen'); if (op3) op3.onclick = () => { RS.premium = 'cards'; draw(); };
    }
  }
  const go = (g) => { const [tab, sub] = g.split(':'); S.tab = tab === 'train' ? 'help' : tab; if (tab === 'train') S.hsub = 'train'; if (tab === 'help') S.hsub = sub; else if (sub) S.sub = sub; draw(); };
  root.querySelectorAll('.ml-strip [data-go]').forEach((b) => b.onclick = () => go(b.dataset.go));
  wireDash(root, (g) => { const [tab, sub] = g.split(':'); S.tab = tab === 'train' ? 'help' : tab; if (tab === 'train') S.hsub = 'train'; if (sub) S.sub = sub; draw(); });
  wireMenus(root, draw);
  const oh = root.querySelector('#oh'); if (oh) oh.onclick = () => { live && live.stop(); onHome && onHome(); };
}

/** Opens Ruh home (Master Links) inside el; goHome goes back to the app list. */
/** an old screen never stays: on open ask the server's minimum screen version; when this screen is older, update once and reload
 *  (C1 05:05 / Ankit 08:26). If the update cannot load (offline), the save door still refuses old screens ("Please refresh"). */
async function newestScreen() {
  try {
    const min = await rpc('ruh_ml_min_cv'); if (!(Number(min) > ML_CV)) return true;
    if (sessionStorage.getItem('ruh.ml.upd') === String(min)) return false;   // tried once this visit: show the button, no loop
    sessionStorage.setItem('ruh.ml.upd', String(min));
    const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration()); if (reg) await reg.update().catch(() => {});
    location.reload(); return false;
  } catch { return true; }
}
function oldScreen() {
  S.old = true;   // nothing else draws over this screen
  root.innerHTML = `<main class="ml-old"><p>${esc(L('oldScreen'))}</p><button class="btn-main big" data-upd>${esc(L('update'))}</button></main>`;
  root.querySelector('[data-upd]').onclick = () => { sessionStorage.removeItem('ruh.ml.upd'); location.reload(); };
}
export function openMasterLinks(el, goHome, tab) {
  root = el; onHome = goHome; wireRoute();
  newestScreen().then((ok) => { if (!ok && root === el) { live && live.stop(); oldScreen(); } });
  if (tab) { const [t, sub] = String(tab).split(':'); S.tab = t; if (sub) S.sub = sub; S.rej = null; S.all = false; }   // Ruh home → straight to Approvals / My requests
  draw();
  live && live.stop();
  const typing = () => { const a = document.activeElement; return !!(a && root.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); };
  live = liveData({ key: 'ruh.ml.data', load: () => rpc('ruh_ml_data'), version: () => rpc('ruh_ml_ver'),
    onData: (d) => { S.d = d; S.off = false; draw(); loadPo(); loadHc(); }, onLive: (ok) => { if (S.off === ok) { S.off = !ok; draw(); } },
    busy: () => typing() || !!S.rej || S.all || S.newTab || peopleBusy() || adminBusy() || !!document.querySelector('.rh-rv-ov') });
  return live;
}
