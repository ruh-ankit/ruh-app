// Price List (server), same ru
// Tabs: Price list · Stock · U
import { softDraw } from '../../shared/soft.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { lang, pick } from '../../shared/words.js';
import { topBar, wireMenus, menu, howTo } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { toast } from '../../shared/ui.js';
import { pickPhoto, cropPhoto, stampDesign, thumbAndHash, lightbox } from '../../shared/photo.js';
import { signedUrl } from '../../shared/storage.js';
import { ownPic } from '../../shared/design_card.js';
import { RUN_MODE, showTest } from '../../shared/config.js';
import { fmtMoney, fmtDate, fmtNum, fmtName, fmtTime } from '../../shared/format.js';

import { navHtml, icon } from '../../shared/dash.js';
import { xlsTables } from '../../shared/xls_rows.js';
const W = {
  en: { sfL: 'List', soL: 'Sort', sf_active: 'In stock', sf_pinned: 'Pinned', sf_archived: 'Archived (stock below 1)', sf_coming: 'Coming / in production', sf_all: 'All designs', sf_noprice: 'Price not set', sf_photo: 'With photo', sf_nophoto: 'No photo',
    so_best: 'Ready first', searchS: 'Design no.', so_updated: 'Recently updated', so_added: 'Recently added', so_dno: 'Design no.', so_plow: 'Price: low to high', so_phigh: 'Price: high to low', so_stock: 'Most stock', so_change: 'Biggest price change',
    dlClean: 'Download without label', noClean: 'No copy without label — the labelled photo is downloaded.', origP: 'Original price', updP: 'Updated price', curP: 'Current price', addedW: 'Added', lastCh: 'Last change', stIn: 'Designs in stock', stArch: 'Archived', stPcs: 'Pcs in stock', stAsOn: 'Stock as on', newB: 'New', pin: 'Pin', unpin: 'Unpin', vList: 'List view', vGrid: 'Photo view',
    title: 'Price List', list: 'Price list', stock: 'Stock', upload: 'Upload', wait: 'Waiting', search: 'Design no., name, category', all: 'All',
    back: 'Back', loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Price List. Ask Ankit.', none: 'Nothing here.',
    noPrice: 'Price not set', since: 'since', hist: 'Price history', pcs: 'pcs', noStock: 'No stock in the latest file', found: 'Found in other lists',
    archived: 'Archived', fabric: 'Fabric', notes: 'Notes', asOn: 'Stock as on', designs: 'designs', more: 'more – type to search', colour: 'Colour',
    ready: 'ready', inStockN: 'In stock', total: 'Total', short: 'Shortage / to check', inStock: 'In stock', neg: 'Negative', zero: 'Zero', coming: 'Coming', inProd: 'In production', exp: 'expected', test: 'Test', eList: 'No design matches. Try another search.', eNoD: 'No designs yet.', eStock: 'No stock for this search.', eWait: 'No requests waiting. All done.', eUps: 'No stock file uploaded yet.', eAct: 'No activity yet.', eSim: 'No similar names. All clean.', waiting: 'Waiting',
    add: '+ Add', edit: 'Edit', archive: 'Archive', bring: 'Bring back', dl: 'Download photo', share: 'Share', exportX: 'Export to Excel',
    design: 'Design no.', name: 'Name', category: 'Category', price: 'Price ₹', pr: 'Price', photo: '📷 Photo', photoOn: '✓ Photo', camera: 'Camera', gallery: 'Gallery',
    save: 'Save', cancel: 'Cancel', reason: 'Reason', why: 'Why?', send: 'Send', bigSize: '3XL–5XL', addTitle: 'New design', editTitle: 'Edit',
    r_disc: 'Discontinued', r_dup: 'Duplicate card', r_wrong: 'Wrong design no.', r_other: 'Other',
    pick: 'Pick the stock Excel', reading: 'Reading…', skus: 'SKUs', newSku: 'New', changed: 'Changed', same: 'Same', notIn: 'Not in file',
    newDes: 'New designs', ignored: 'Ignored', older: 'Older than the last upload', first: 'First upload', uploads: 'Uploads', changes: 'Changes',
    pending: 'Pending', approve: 'Approve', reject: 'Reject', withdraw: 'Withdraw', note: 'Note', by: 'by', t_EDIT: 'Change', t_DELETE: 'Archive',
    t_RESTORE: 'Bring back', st_Approved: 'Approved', st_Rejected: 'Rejected', st_Withdrawn: 'Withdrawn', st_Pending: 'Pending', newPhoto: 'New photo',
    samePh: 'Same photo as', checks: 'Checks', myTab: '+ My tab', tabName: 'Tab name', rmTab: 'Remove this tab', allOk: 'All checks passed',
    c_two: 'Design on two cards', c_sku: 'SKU twice', c_nocard: 'Stock design without a card', c_price: 'Price without first price', c_old: 'Waiting over 7 days', c_count: 'Stock count vs last upload',
    more2: 'More', similar: 'Similar names', activity: 'Activity', powers: 'Roles & powers', sameN: 'Same', diffN: 'Different', keep: 'Keep',
    inML: 'Changed in Master Links', w_INSERT: 'Added', w_UPDATE: 'Changed', w_ARCHIVE: 'Archived', w_export_list: 'Exported price list', w_export_stock: 'Exported stock', w_share: 'Shared photo', w_download: 'Downloaded photo', c_nophoto: 'Designs with no photo', chkN: 'Checks: items to look at',
    noXls: 'Could not read this file.', sure: 'Sure?', yes: 'Yes', no: 'No', saved: 'Saved',
    how_edit: 'Empty boxes are saved at once. Changing a filled box goes to the Super Admin for approval.',
    how_up: 'Pick the Stock Valuation Excel from Expand. Only RUH SKUs and the closing qty are read. Check the counts, then Save.' },
  hi: { sfL: 'लिस्ट', soL: 'क्रम', sf_active: 'स्टॉक में', sf_pinned: 'पिन किए', sf_archived: 'पुराने (स्टॉक 1 से कम)', sf_coming: 'आने वाले / बन रहे', sf_all: 'सभी डिज़ाइन', sf_noprice: 'दाम नहीं', sf_photo: 'फ़ोटो वाले', sf_nophoto: 'फ़ोटो नहीं',
    so_best: 'तैयार पहले', searchS: 'डिज़ाइन नंबर', so_updated: 'हाल में बदले', so_added: 'हाल में जुड़े', so_dno: 'डिज़ाइन नंबर', so_plow: 'दाम: कम से ज़्यादा', so_phigh: 'दाम: ज़्यादा से कम', so_stock: 'सबसे ज़्यादा स्टॉक', so_change: 'सबसे ज़्यादा दाम बदला',
    dlClean: 'बिना लेबल डाउनलोड', noClean: 'बिना लेबल की कॉपी नहीं — लेबल वाली फ़ोटो डाउनलोड हुई।', origP: 'पहला दाम', updP: 'नया दाम', curP: 'अभी का दाम', addedW: 'जोड़ा', lastCh: 'आख़िरी बदलाव', stIn: 'स्टॉक वाले डिज़ाइन', stArch: 'पुराने', stPcs: 'स्टॉक पीस', stAsOn: 'स्टॉक की तारीख', newB: 'नया', pin: 'पिन करें', unpin: 'पिन हटाएँ', vList: 'लिस्ट', vGrid: 'फ़ोटो',
    title: 'प्राइस लिस्ट', list: 'प्राइस लिस्ट', stock: 'स्टॉक', upload: 'अपलोड', wait: 'रुके हुए', search: 'डिज़ाइन नंबर, नाम, कैटेगरी', all: 'सब',
    back: 'वापस', loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास प्राइस लिस्ट नहीं है। अंकित से पूछें।', none: 'यहाँ कुछ नहीं।',
    noPrice: 'दाम नहीं लिखा', since: 'से', hist: 'दाम का इतिहास', pcs: 'पीस', noStock: 'नई फ़ाइल में स्टॉक नहीं', found: 'दूसरी लिस्ट में मिला',
    archived: 'पुराना', fabric: 'कपड़ा', notes: 'नोट', asOn: 'स्टॉक की तारीख', designs: 'डिज़ाइन', more: 'और – खोजने के लिए लिखें', colour: 'रंग',
    ready: 'तैयार', inStockN: 'स्टॉक में', total: 'कुल', short: 'कमी / जाँचें', inStock: 'स्टॉक में', neg: 'माइनस', zero: 'शून्य', coming: 'आने वाला', inProd: 'बन रहा है', exp: 'उम्मीद', test: 'टेस्ट', eList: 'कोई डिज़ाइन नहीं मिला। दूसरा खोजें।', eNoD: 'अभी कोई डिज़ाइन नहीं।', eStock: 'इस खोज में स्टॉक नहीं।', eWait: 'कोई रिक्वेस्ट बाकी नहीं। सब पूरा।', eUps: 'अभी कोई स्टॉक फ़ाइल अपलोड नहीं हुई।', eAct: 'अभी कोई काम नहीं।', eSim: 'कोई मिलते-जुलते नाम नहीं।', waiting: 'रुका',
    add: '+ नया', edit: 'बदलें', archive: 'पुराने में डालें', bring: 'वापस लाएँ', dl: 'फ़ोटो डाउनलोड', share: 'शेयर', exportX: 'Excel में निकालें',
    design: 'डिज़ाइन नंबर', name: 'नाम', category: 'कैटेगरी', price: 'दाम ₹', pr: 'दाम', photo: '📷 फ़ोटो', photoOn: '✓ फ़ोटो', camera: 'कैमरा', gallery: 'गैलरी',
    save: 'सेव', cancel: 'रहने दें', reason: 'कारण', why: 'क्यों?', send: 'भेजें', bigSize: '3XL–5XL', addTitle: 'नया डिज़ाइन', editTitle: 'बदलें',
    r_disc: 'बंद हो गया', r_dup: 'दो कार्ड', r_wrong: 'गलत डिज़ाइन नंबर', r_other: 'और कुछ',
    pick: 'स्टॉक Excel चुनें', reading: 'पढ़ रहे हैं…', skus: 'SKU', newSku: 'नए', changed: 'बदले', same: 'वही', notIn: 'फ़ाइल में नहीं',
    newDes: 'नए डिज़ाइन', ignored: 'छोड़े', older: 'पिछली अपलोड से पुरानी', first: 'पहली अपलोड', uploads: 'अपलोड', changes: 'बदलाव',
    pending: 'रुके', approve: 'मंज़ूर', reject: 'नामंज़ूर', withdraw: 'वापस लें', note: 'नोट', by: '', t_EDIT: 'बदलाव', t_DELETE: 'पुराने में',
    t_RESTORE: 'वापस लाना', st_Approved: 'मंज़ूर', st_Rejected: 'नामंज़ूर', st_Withdrawn: 'वापस लिया', st_Pending: 'रुका', newPhoto: 'नई फ़ोटो',
    samePh: 'यही फ़ोटो इसमें भी', checks: 'जाँच', myTab: '+ मेरा टैब', tabName: 'टैब का नाम', rmTab: 'यह टैब हटाएँ', allOk: 'सब ठीक',
    c_two: 'एक डिज़ाइन दो कार्ड पर', c_sku: 'SKU दो बार', c_nocard: 'स्टॉक है, कार्ड नहीं', c_price: 'पहला दाम नहीं', c_old: '7 दिन से रुका', c_count: 'स्टॉक गिनती बनाम अपलोड',
    more2: 'और', similar: 'मिलते-जुलते नाम', activity: 'गतिविधि', powers: 'लेवल और अधिकार', sameN: 'एक ही', diffN: 'अलग', keep: 'रखें',
    inML: 'मास्टर लिंक्स में बदलें', w_INSERT: 'जोड़ा', w_UPDATE: 'बदला', w_ARCHIVE: 'पुराने में', w_export_list: 'प्राइस लिस्ट निकाली', w_export_stock: 'स्टॉक निकाला', w_share: 'फ़ोटो भेजी', w_download: 'फ़ोटो डाउनलोड', c_nophoto: 'बिना फ़ोटो के डिज़ाइन', chkN: 'जाँच: देखने वाली बातें',
    noXls: 'यह फ़ाइल नहीं पढ़ी जा सकी।', sure: 'पक्का?', yes: 'हाँ', no: 'नहीं', saved: 'सेव हुआ',
    how_edit: 'खाली डिब्बे तुरंत सेव होते हैं। भरा हुआ बदलने पर सुपर एडमिन की मंज़ूरी चाहिए।',
    how_up: 'Expand की स्टॉक वैल्यूएशन Excel चुनें। सिर्फ़ RUH SKU और क्लोज़िंग पढ़ी जाती है। गिनती देखें, फिर सेव।' },
  bn: { sfL: 'তালিকা', soL: 'ক্রম', sf_active: 'স্টকে আছে', sf_pinned: 'পিন করা', sf_archived: 'পুরনো (স্টক ১-এর কম)', sf_coming: 'আসছে / তৈরি হচ্ছে', sf_all: 'সব ডিজাইন', sf_noprice: 'দাম নেই', sf_photo: 'ছবি আছে', sf_nophoto: 'ছবি নেই',
    so_best: 'তৈরি আগে', searchS: 'ডিজাইন নম্বর', so_updated: 'সম্প্রতি বদলানো', so_added: 'সম্প্রতি যোগ', so_dno: 'ডিজাইন নম্বর', so_plow: 'দাম: কম থেকে বেশি', so_phigh: 'দাম: বেশি থেকে কম', so_stock: 'সবচেয়ে বেশি স্টক', so_change: 'সবচেয়ে বেশি দাম বদল',
    dlClean: 'লেবেল ছাড়া ডাউনলোড', noClean: 'লেবেল ছাড়া কপি নেই — লেবেল সহ ছবি ডাউনলোড হলো।', origP: 'প্রথম দাম', updP: 'নতুন দাম', curP: 'এখনকার দাম', addedW: 'যোগ', lastCh: 'শেষ বদল', stIn: 'স্টকে থাকা ডিজাইন', stArch: 'পুরনো', stPcs: 'স্টক পিস', stAsOn: 'স্টকের তারিখ', newB: 'নতুন', pin: 'পিন করুন', unpin: 'পিন সরান', vList: 'তালিকা', vGrid: 'ছবি',
    title: 'প্রাইস লিস্ট', list: 'প্রাইস লিস্ট', stock: 'স্টক', upload: 'আপলোড', wait: 'অপেক্ষায়', search: 'ডিজাইন নম্বর, নাম, ক্যাটাগরি', all: 'সব',
    back: 'ফিরে যান', loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার প্রাইস লিস্ট নেই। অঙ্কিতকে জিজ্ঞেস করুন।', none: 'এখানে কিছু নেই।',
    noPrice: 'দাম লেখা নেই', since: 'থেকে', hist: 'দামের ইতিহাস', pcs: 'পিস', noStock: 'নতুন ফাইলে স্টক নেই', found: 'অন্য লিস্টে পাওয়া গেছে',
    archived: 'পুরনো', fabric: 'কাপড়', notes: 'নোট', asOn: 'স্টকের তারিখ', designs: 'ডিজাইন', more: 'আরও – খুঁজতে লিখুন', colour: 'রং',
    ready: 'তৈরি', inStockN: 'স্টকে আছে', total: 'মোট', short: 'ঘাটতি / দেখুন', inStock: 'স্টকে আছে', neg: 'মাইনাস', zero: 'শূন্য', coming: 'আসছে', inProd: 'তৈরি হচ্ছে', exp: 'আশা', test: 'টেস্ট', eList: 'কোনো ডিজাইন মেলেনি। অন্যভাবে খুঁজুন।', eNoD: 'এখনও কোনো ডিজাইন নেই।', eStock: 'এই খোঁজে স্টক নেই।', eWait: 'কোনো রিকোয়েস্ট বাকি নেই। সব শেষ।', eUps: 'এখনও কোনো স্টক ফাইল আপলোড হয়নি।', eAct: 'এখনও কোনো কাজ নেই।', eSim: 'কোনো মিল থাকা নাম নেই।', waiting: 'অপেক্ষায়',
    add: '+ নতুন', edit: 'বদলান', archive: 'পুরনোতে রাখুন', bring: 'ফিরিয়ে আনুন', dl: 'ছবি ডাউনলোড', share: 'শেয়ার', exportX: 'Excel-এ নিন',
    design: 'ডিজাইন নম্বর', name: 'নাম', category: 'ক্যাটাগরি', price: 'দাম ₹', pr: 'দাম', photo: '📷 ছবি', photoOn: '✓ ছবি', camera: 'ক্যামেরা', gallery: 'গ্যালারি',
    save: 'সেভ', cancel: 'থাক', reason: 'কারণ', why: 'কেন?', send: 'পাঠান', bigSize: '3XL–5XL', addTitle: 'নতুন ডিজাইন', editTitle: 'বদলান',
    r_disc: 'বন্ধ হয়ে গেছে', r_dup: 'দুটো কার্ড', r_wrong: 'ভুল ডিজাইন নম্বর', r_other: 'অন্য কিছু',
    pick: 'স্টক Excel বেছে নিন', reading: 'পড়া হচ্ছে…', skus: 'SKU', newSku: 'নতুন', changed: 'বদলেছে', same: 'একই', notIn: 'ফাইলে নেই',
    newDes: 'নতুন ডিজাইন', ignored: 'বাদ', older: 'আগের আপলোডের চেয়ে পুরনো', first: 'প্রথম আপলোড', uploads: 'আপলোড', changes: 'বদল',
    pending: 'অপেক্ষায়', approve: 'অনুমোদন', reject: 'বাতিল', withdraw: 'ফেরত নিন', note: 'নোট', by: '', t_EDIT: 'বদল', t_DELETE: 'পুরনোতে',
    t_RESTORE: 'ফিরিয়ে আনা', st_Approved: 'অনুমোদিত', st_Rejected: 'বাতিল', st_Withdrawn: 'ফেরত নেওয়া', st_Pending: 'অপেক্ষায়', newPhoto: 'নতুন ছবি',
    samePh: 'একই ছবি এতেও', checks: 'পরীক্ষা', myTab: '+ আমার ট্যাব', tabName: 'ট্যাবের নাম', rmTab: 'এই ট্যাব সরান', allOk: 'সব ঠিক আছে',
    c_two: 'এক ডিজাইন দুই কার্ডে', c_sku: 'SKU দুবার', c_nocard: 'স্টক আছে, কার্ড নেই', c_price: 'প্রথম দাম নেই', c_old: '৭ দিনের বেশি অপেক্ষায়', c_count: 'স্টক গণনা বনাম আপলোড',
    more2: 'আরও', similar: 'একই রকম নাম', activity: 'কাজের তালিকা', powers: 'লেভেল ও অধিকার', sameN: 'একই', diffN: 'আলাদা', keep: 'রাখুন',
    inML: 'মাস্টার লিংকসে বদলান', w_INSERT: 'যোগ', w_UPDATE: 'বদল', w_ARCHIVE: 'পুরনোতে', w_export_list: 'প্রাইস লিস্ট বের করা', w_export_stock: 'স্টক বের করা', w_share: 'ছবি পাঠানো', w_download: 'ছবি ডাউনলোড', c_nophoto: 'ছবি ছাড়া ডিজাইন', chkN: 'চেক: দেখার মতো বিষয়',
    noXls: 'এই ফাইল পড়া গেল না।', sure: 'নিশ্চিত?', yes: 'হ্যাঁ', no: 'না', saved: 'সেভ হয়েছে',
    how_edit: 'খালি ঘর সঙ্গে সঙ্গে সেভ হয়। ভরা ঘর বদলালে সুপার অ্যাডমিনের অনুমোদন লাগে।',
    how_up: 'Expand-এর স্টক ভ্যালুয়েশন Excel বেছে নিন। শুধু RUH SKU আর ক্লোজিং পড়া হয়। সংখ্যা দেখে সেভ করুন।' },
};
const PCS = (n) => (Number(n) === 1 && (document.documentElement.lang || 'en') === 'en' ? 'pc' : L('pcs'));   // '1 pc' (coordinator 05:08)
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const rs = (n) => fmtMoney(n);
const pic = (id, w = 400) => ownPic(id, w > 600);   // our own copy first; the photo guard falls back to Google by itself
/* card photo */
const sized = (u, w) => (/^https:\/\/lh3\.googleusercontent\.com\//.test(u) ? u.replace(/=w\d+$/, '') + '=w' + (w || 400) : u);
const driveId = (u) => (String(u || '').match(/\/d\/([\w-]{20,})/) || [])[1] || '';
/* other addresses for the */
const altPics = (c) => { const a = [c.tph && sized(c.tph, 400), c.photo && pic(c.photo, 400)].filter(Boolean), ids = [...new Set(a.map(driveId).filter(Boolean))];
  return [...new Set(a.slice(1).concat(ids.map((id) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w400`)))]; };
const cardPic = (c, w) => c.img || (c.tph ? sized(c.tph, w) : '') || (c.photo ? pic(c.photo, w) : '');
const SHOW = 60;
const TEST = () => showTest(RUN_MODE);

// ---------- rules (live) ----------
// Ruh size chart (live sizeRan
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', 'XXXL', '4XL', '5XL', '6XL'];
const NUM_SIZE = { 38: 'M', 40: 'L', 42: 'XL', 44: '2XL', 46: '3XL', 48: '4XL', 50: '5XL' };
export const sizeName = (s) => NUM_SIZE[String(s).toUpperCase()] || String(s).toUpperCase();
export function sizeRank(s) {
  s = sizeName(s); const i = SIZE_ORDER.indexOf(s);
  return i > -1 ? i : /^\d+$/.test(s) ? 100 + Number(s) : 999;
}
/* selling price of one siz */
export const sizePrice = (base, s) => (base == null ? null : Number(base) + (['3XL', 'XXXL', '4XL', '5XL'].includes(sizeName(s)) ? 100 : 0));
/* live designKey_: "RUH220 */
export function designKey(v) {
  const s = String(v || '').trim().toUpperCase(), m = s.match(/^RUH(R?\d.*)$/), k = m ? m[1] : s, n = k.match(/^(R?\d+)[A-Z]{1,2}$/);
  return n ? n[1] : k;
}
/* live parseSku_ (server v */
export function parseSku(code) {
  code = String(code || '').trim().toUpperCase();
  const m = code.match(/^RUH(R?\d+)([A-Z]+)_([A-Z0-9]+)$/);
  return m ? { sku: code, design: m[1], colour: m[2].length >= 2 ? m[2].slice(-2) : m[2], size: m[3] } : null;
}
/* live extractStock: find */
export function extractStock(aoa) {
  let asOn = '';
  aoa.slice(0, 15).forEach((r) => r.forEach((c) => { const m = String(c).match(/As on\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/i);
    if (m && !asOn) asOn = `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }));
  let hi = -1, codeCol = 0, qtyCol = -1;
  for (let i = 0; i < Math.min(aoa.length, 80); i++) {
    const r = aoa[i].map((c) => String(c).trim().toUpperCase()), pc = r.findIndex((c) => /^(PRODUCT NO\.?|SKU|ITEM CODE)$/.test(c)), cc = r.indexOf('CLOSING');
    if (pc > -1 && cc > -1) { hi = i; codeCol = pc; const sub = (aoa[i + 1] || []).map((c) => String(c).trim().toUpperCase()); qtyCol = sub.indexOf('QTY', cc); if (qtyCol < 0) qtyCol = cc; break; }
  }
  if (hi < 0) return null;
  const seen = {}; let ignored = 0;
  for (let i = hi + 1; i < aoa.length; i++) {
    const code = String(aoa[i][codeCol] ?? '').trim();
    if (!code || /^total/i.test(code)) continue;
    const p = parseSku(code); if (!p) { ignored++; continue; }
    const q = Number(String(aoa[i][qtyCol] ?? '').replace(/[^\d.-]/g, ''));
    seen[p.sku] = [p.sku, isNaN(q) ? 0 : q];
  }
  return { asOn, items: Object.values(seen), ignored };
}
/* stock of one design by c */
export function stockOf(d, design) {
  const by = {};
  (d.skus || []).forEach(([dn, c, s, q]) => { if (dn === design) (by[c] = by[c] || []).push([s, q]); });
  const colours = Object.keys(by).sort().map((c) => {
    const sizes = by[c].sort((a, b) => sizeRank(a[0]) - sizeRank(b[0]));
    return { c, sizes, total: sizes.reduce((t, x) => t + Math.max(0, Number(x[1]) || 0), 0) };
  });
  return { colours, total: colours.reduce((t, x) => t + x.total, 0) };
}
function totals(d) {
  if (d._tot) return d._tot;
  const t = {}, neg = {}; (d.skus || []).forEach(([dn, , , q]) => { q = Number(q) || 0; if (q > 0) t[dn] = (t[dn] || 0) + q; if (q < 0) neg[dn] = (neg[dn] || 0) + q; });
  return (d._tot = { pos: t, neg });
}
/* Stock per design for the */
export function stockDesigns(d, mode = 'pos') {
  const t = totals(d)[mode === 'neg' ? 'neg' : 'pos'];
  return Object.entries(t).map(([dn, total]) => ({ d: dn, total })).sort((a, b) => (mode === 'neg' ? a.total - b.total : b.total - a.total) || a.d.localeCompare(b.d, undefined, { numeric: true }));
}
/* cards; archived only by */
export function findCards(d, q = '', cat = '', instock = false) {
  q = q.trim().toLowerCase();
  const pos = totals(d).pos, hit = (c) => !q || [c.d, c.name, c.cat, c.fab].join(' ').toLowerCase().includes(q);
  const live = (d.cards || []).filter((c) => !c.arch && (!cat || c.cat === cat) && (!instock || pos[c.d] > 0) && hit(c));
  const old = q ? (d.cards || []).filter((c) => c.arch && hit(c)) : [];
  const exact = (c) => (q && String(c.d).toLowerCase() === q ? 0 : 1);
  const rich = (c) => (c.photo || c.tph || c.img ? 0 : 2) + (c.cur != null || c.name ? 0 : 1);
  live.sort((a, b) => exact(a) - exact(b) || rich(a) - rich(b) || String(b.d).localeCompare(String(a.d), undefined, { numeric: true }));
  return { live, old };
}
const SFS = ['active', 'pinned', 'archived', 'coming', 'all', 'noprice', 'photo', 'nophoto'], SORTS = ['best', 'updated', 'added', 'dno', 'plow', 'phigh', 'stock', 'change'];
const hasPic = (c) => !!(c.photo || c.tph || c.img);
/* Google buildStockIndex */
export function cardState(d, c, pipe = {}) {
  const pos = totals(d).pos, inf = d._inf || (d._inf = new Set((Array.isArray(d.infile) ? d.infile : d._allsku || []).map(String)));
  const q = pos[c.d] || 0, inFile = inf.has(String(c.d)) || q > 0, p = pipe[designKey(c.d)] || null;
  return { q, isArch: !(q > 0) && inFile, pipe: p, pipeOnly: !!(p && p.st) && !inFile };
}
/* Google filtered(): list */
export function listCards(d, o = {}) {
  const toks = String(o.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean), sf = o.sf || 'active', pins = o.pins || [], T = o.times || {};
  const live = (d.cards || []).filter((c) => {
    if (c.arch) return false;
    const st = cardState(d, c, o.pipe);
    if ((sf === 'pinned' && !pins.includes(c.id)) || (o.cat && c.cat !== o.cat) || (sf === 'active' && st.isArch && !toks.length)) return false;
    if ((sf === 'archived' && !st.isArch) || (sf === 'noprice' && c.cur != null) || (sf === 'nophoto' && hasPic(c)) || (sf === 'photo' && !hasPic(c))) return false;
    if ((sf === 'coming' && !(st.pipe && (st.pipe.st || st.pipe.fin))) || (st.pipeOnly && sf !== 'coming' && sf !== 'all')) return false;
    return !toks.length || toks.every((t) => [c.d, c.name, c.cat, c.fab, c.notes].join(' ').toLowerCase().includes(t));
  });
  const t = (c, i) => (T[c.id] || [])[i] || '', pv = (c, x) => (c.cur != null ? Number(c.cur) : x), chg = (c) => (c.cur != null && c.orig ? Math.abs(c.cur - c.orig) / c.orig : 0);
  const num = (a, b) => String(a.d).localeCompare(String(b.d), undefined, { numeric: true }), pos = totals(d).pos;
  const ready = (c) => (hasPic(c) ? 0 : 1) + (c.cur != null ? 0 : 1);
  const by = { best: (a, b) => ready(a) - ready(b) || (pos[b.d] > 0) - (pos[a.d] > 0) || t(b, 0).localeCompare(t(a, 0)) || num(b, a), updated: (a, b) => t(b, 0).localeCompare(t(a, 0)) || num(b, a), added: (a, b) => t(b, 1).localeCompare(t(a, 1)) || num(b, a), dno: num,
    plow: (a, b) => pv(a, Infinity) - pv(b, Infinity), phigh: (a, b) => pv(b, -Infinity) - pv(a, -Infinity), stock: (a, b) => (pos[b.d] || 0) - (pos[a.d] || 0), change: (a, b) => chg(b) - chg(a) };
  const q1 = toks.join(' '), exact = (c) => (q1 && String(c.d).toLowerCase() === q1 ? 0 : 1);
  live.sort((a, b) => exact(a) - exact(b) || (by[o.sort] || by.best)(a, b));
  return live;
}
export function categories(d) {
  const n = {}; (d.cards || []).forEach((c) => { if (c.cat && !c.arch) n[c.cat] = (n[c.cat] || 0) + 1; });
  return Object.keys(n).sort().map((c) => ({ name: c, count: n[c] }));
}
const names = (d, k) => [...new Set((d.cards || []).map((c) => c[k]).filter(Boolean))].sort();

// Excel / CSV reading on the p
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = {};
  let e = buf.byteLength - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e <= 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), td = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    const off = v.getUint32(p + 42, true), name = td.decode(u8.subarray(p + 46, p + 46 + nl));
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), data = u8.subarray(start, start + size);
    out[name] = async () => td.decode(method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    p += 46 + nl + xl + cl;
  }
  return out;
}
const colNo = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
async function readXlsx(buf) {
  const z = await unzip(buf), dp = new DOMParser(), x = async (n) => (z[n] ? dp.parseFromString(await z[n](), 'application/xml') : null);
  const ss = await x('xl/sharedStrings.xml'), shared = ss ? [...ss.getElementsByTagName('si')].map((s) => [...s.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
  const wb = await x('xl/workbook.xml'), rels = await x('xl/_rels/workbook.xml.rels');
  let target = 'xl/worksheets/sheet1.xml';
  try { const rid = wb.getElementsByTagName('sheet')[0].getAttribute('r:id'); const r = [...rels.getElementsByTagName('Relationship')].find((y) => y.getAttribute('Id') === rid);
    if (r) target = 'xl/' + r.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, ''); } catch { /* first sheet file */ }
  const sh = await x(target) || await x('xl/worksheets/sheet1.xml'); if (!sh) throw new Error('sheet');
  return [...sh.getElementsByTagName('row')].map((row) => { const r = [];
    for (const c of row.getElementsByTagName('c')) { const t = c.getAttribute('t'), vv = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
      r[colNo(c.getAttribute('r') || 'A1')] = t === 's' ? shared[+vv?.textContent] ?? '' : t === 'inlineStr' ? is?.textContent ?? '' : vv ? vv.textContent : ''; }
    for (let i = 0; i < r.length; i++) if (r[i] === undefined) r[i] = '';
    return r; });
}
function readCsv(text) {
  return text.split(/\r?\n/).map((line) => { const r = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { r.push(cur); cur = ''; } else cur += ch; }
    r.push(cur); return r; });
}
/* old .xls (binary BIFF) — parsed locally via our OLE/BIFF reader (xls_rows.js); no CDN, clears SheetJS CVE-2023-30533 (E5) */
export async function readStockFile(file) {
  const name = file.name.toLowerCase(), buf = await file.arrayBuffer();
  let aoa;
  if (name.endsWith('.csv')) aoa = readCsv(new TextDecoder().decode(buf));
  else if (name.endsWith('.xlsx')) aoa = await readXlsx(buf);
  else aoa = (xlsTables(new Uint8Array(buf)).find((s) => s.rows && s.rows.length) || { rows: [] }).rows;
  return extractStock(aoa);
}
function csvDownload(rows, name) {
  const txt = '﻿' + rows.map((r) => r.map((v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
}

/* in-app question */
function askText(title, value = '') {
  return new Promise((done) => {
    const ov = document.createElement('div'); ov.className = 'rp-ov noprint';
    ov.innerHTML = `<div class="rp-box card" role="dialog" aria-label="${esc(title)}"><h3>${esc(title)}</h3>
      <input id="ask-in" value="${esc(value)}" style="width:100%">
      <div class="rp-row"><button class="big" data-x>${esc(L('cancel'))}</button><button class="btn-main big" data-ok>${esc(L('save'))}</button></div></div>`;
    const end = (v) => { ov.remove(); done(v); };
    ov.querySelector('[data-x]').onclick = () => end(null);
    ov.querySelector('[data-ok]').onclick = () => end(ov.querySelector('#ask-in').value);
    ov.querySelector('#ask-in').onkeydown = (e) => { if (e.key === 'Enter') end(e.target.value); if (e.key === 'Escape') end(null); };
    document.body.appendChild(ov); ov.querySelector('#ask-in').focus();
  });
}

// ---------- state ----------
// L5 look (Ruh Look Spec): scr
const CSS = `.pl-lk{padding:16px;max-width:1100px;margin:0 auto;display:grid;gap:14px;align-content:start}
.pl-lk input#q{text-align:left}
.pl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:14px}
@media(max-width:600px){.pl-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
.pl-card{display:grid;align-content:start;padding:0;border-radius:12px;background:var(--card);box-shadow:var(--shadow);overflow:hidden;text-align:left;color:var(--ink);font-weight:400;min-width:0}
button.pl-card:hover{background:var(--card);box-shadow:var(--shadow),0 0 0 1px var(--sand)}
.pl-ph{width:100%;aspect-ratio:3/4;object-fit:cover;background:var(--gold-soft) url(./ruh-logo.png) center/36px no-repeat;display:block}
.pl-ph.none{background:var(--gold-soft);opacity:1;display:grid;place-items:center}.pl-ph.none::after{content:'NA';font:600 15px var(--sans);color:var(--mute)}
.pl-tx{padding:10px 12px 12px;display:grid;gap:3px;min-width:0}
.pl-d{font-size:15px;font-weight:600}
.pl-s{font-size:13px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-pr{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}.pl-pr s{font-size:12px;font-weight:400;color:var(--mute);margin-left:6px}
.pl-pr.no{font-size:13px;font-weight:400;color:var(--mute)}
.pl-tags{display:flex;gap:4px;flex-wrap:wrap;margin-top:2px}.pl-tags .chip,.pl-tags .st{font-size:12px;min-height:0;height:auto;padding:2px 8px;line-height:1.4}
.pl-row{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:10px 14px 10px 10px;min-height:64px;width:100%;text-align:left;color:var(--ink);font-weight:400;min-width:0}
.pl-row img,.pl-row .pl-nopic{width:44px;height:56px;border-radius:8px;object-fit:cover;background:var(--gold-soft);flex:none}
.pl-row .pl-tx{padding:0;flex:1}
.pl-n{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.pl-n small{font-size:12px;font-weight:400;color:var(--mute);margin-left:4px}
.pl-empty{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:26px 16px;text-align:center;color:var(--mute)}
.pl-list{display:grid;gap:8px}
.pl-lk .langs{flex-wrap:nowrap;overflow-x:auto}
.pl-det{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:16px;align-items:start}
@media(max-width:760px){.pl-det{grid-template-columns:minmax(0,1fr)}}
.pl-det>div{display:grid;gap:14px;min-width:0}
.pl-box{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:16px;display:grid;gap:10px;min-width:0}
.pl-box h2{font-size:20px;font-weight:600;margin:0;flex:1}.pl-box h3{font-size:15px;font-weight:600;margin:0}
.pl-big{width:100%;max-height:70vh;object-fit:contain;border-radius:12px;background:var(--gold-soft);display:block;cursor:zoom-in}
.pl-kv{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}.pl-kv>span:first-child{color:var(--mute)}
.pl-st{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}
.pl-st th,.pl-st td{padding:8px 4px;text-align:right;border-bottom:1px solid var(--line)}
.pl-st th{font-size:12px;font-weight:500;color:var(--mute);line-height:1.2;vertical-align:bottom}.pl-st th small{display:block;font-size:11px;opacity:.8}
.pl-st th:first-child,.pl-st td:first-child{text-align:left;padding-left:0;overflow-wrap:anywhere}
.pl-st tr:last-child td{border-bottom:0;font-weight:600}.pl-st td.z{color:var(--sand)}.pl-st td.t{font-weight:600}
.pl-st img{width:18px;height:18px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:5px}
@media(max-width:480px){.pl-st{font-size:13px}.pl-st th,.pl-st td{padding:7px 2px}}`;
const plEmpty = (t) => `<div class="pl-empty">${t}</div>`;
// design no. once per card: th
const plName = (c) => String(c.name || '').replace(new RegExp('(^|\\b)(ruh[\\s\\-_.]*)?' + String(c.d || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'ig'), '').replace(/^[\s\-–·,:]+|[\s\-–·,:]+$/g, '').trim();
let state = { d: null, ver: '', q: '', cat: '', instock: false, sf: 'active', sort: lsGet('ruh.pl.sort') || 'best', view: lsGet('ruh.pl.view') || 'grid', pins: [], times: {}, tab: 'list', open: '', hist: {}, cph: {}, full: {}, msg: '', smode: 'pos', zero: null,
  pipe: {}, form: null, up: null, reqs: null, rst: 'Pending', ups: null, upOpen: '', upCh: null, mt: '', more: {}, tabs: [], tabOn: '' }, timer = null, root = null, onHome = null;
/* usernames in normal case */
const who = (v) => { const t = fmtName(v); return /^[a-z][a-z0-9._-]*$/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } }
const can = () => { const c = (state.d && state.d.can) || {}; return !TEST() && !(state.d && state.d.live) ? { download: c.download, all: c.all, super: c.super } : c; };
const busyForm = () => !!state.form || !!(state.up && state.up.preview);

function tag(c) {
  const p = state.pipe[designKey(c.d)]; if (!p) return '';
  return (p.st ? `<span class="chip" style="font-size:12px">${p.st === 'production' ? L('inProd') : L('coming')}${p.lot ? ' · ' + fmtNum(p.lot) : ''}</span>` : '')
    + (p.fin ? `<span class="chip" style="font-size:12px">${fmtNum(p.fin)} ${L('ready')}</span>` : '');
}
/* Google price boxes */
function priceBoxes(c) {
  if (c.cur == null) return `<div class="pl-pr no">${L('noPrice')}</div>`;
  const box = (k, v, dt, cur) => `<div class="card" style="padding:8px 10px;display:grid;gap:2px${cur ? ';border-color:var(--maroon)' : ''}"><span class="label">${esc(k)}</span><b style="font-size:18px">${v}</b>${dt ? `<span class="label">${fmtDate(String(dt).slice(0, 10))}</span>` : ''}</div>`;
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${c.orig != null ? box(L('origP'), rs(c.orig), c.odate) : ''}${box(L(c.prev != null ? 'updP' : 'curP'), rs(c.cur) + badges(c), c.pdate, 1)}</div>`;
}
/* Google "Added" and "Last */
function whoWhen(c) {
  const t = state.times[c.id]; if (!t || !(can().add || can().details || can().super)) return '';
  const row = (k, at, by, time) => at ? `<div class="pl-kv"><span>${L(k)}</span> <span>${fmtDate(at.slice(0, 10))}${time && at.length >= 16 ? ', ' + ((+at.slice(11, 13)) % 12 || 12) + ':' + at.slice(14, 16) + (+at.slice(11, 13) < 12 ? ' am' : ' pm') : ''}${by ? ' · ' + esc(who(by)) : ''}</span></div>` : '';
  return row('addedW', t[1], t[3]) + row('lastCh', t[0], t[2], 1);
}
function priceLine(c) {
  if (!state.d.prices) return '';
  return c.cur != null ? `<span class="pl-pr">${rs(c.cur)}${c.prev != null ? `<s>${rs(c.prev)}</s>` : ''}</span>` : `<span class="pl-pr no">${L('noPrice')}</span>`;
}
const noPic = '<div style="width:100%;aspect-ratio:3/4;border-radius:8px;background:var(--tint);display:grid;place-items:center"><img src="./ruh-logo.png" alt="" style="height:36px;opacity:.35"></div>';
function cardTile(c) {
  const st = state.d.stock ? totals(state.d).pos[c.d] : 0, nm = plName(c) || c.cat || '';
  return `<button class="pl-card pl" data-open="${esc(c.d)}" data-id="${esc(c.id)}">
    ${cardPic(c) ? `<img class="pl-ph" ${state.eager-- > 0 ? '' : 'loading="lazy"'} src="${esc(cardPic(c))}" data-alt="${esc(altPics(c).join(' '))}" alt="">` : '<span class="pl-ph none"></span>'}
    <span class="pl-tx"><span class="pl-d">${esc(c.d)}</span>${nm ? `<span class="pl-s">${esc(nm)}</span>` : ''}${priceLine(c)}${badges(c)}
    <span class="pl-tags">${st ? `<span class="chip">${fmtNum(st)} ${PCS(st)}</span>` : ''}${tag(c)}
      ${c.pend ? `<span class="chip">${L('waiting')}</span>` : ''}${c.test ? `<span class="chip">${L('test')}</span>` : ''}
      ${c.arch ? `<span class="label">${L('archived')}</span>` : ''}</span></span></button>`;
}
const empty = (t) => `<div class="card" style="text-align:center;padding:24px 12px;display:grid;gap:8px;justify-items:center"><img src="./ruh-logo.png" alt="" style="height:28px;opacity:.4"><span class="label">${t}</span></div>`;
const sub = (on, attr, t) => `<button ${attr}${on ? ' class="on"' : ''} style="border:0;background:none;padding:6px 2px;min-height:0;font:inherit;color:${on ? 'inherit' : '#56645F'};font-weight:${on ? 600 : 400};border-bottom:2px solid ${on ? 'currentColor' : 'transparent'}">${t}</button>`;
const grid = (list) => `<div class="pl-grid">${list}</div>`;
function listView() {
  const d = state.d, cats0 = categories(d), liveN = (d.cards || []).filter((c) => !c.arch).length, cats = cats0.length >= 2 && cats0.reduce((t, c) => t + c.count, 0) >= liveN * 0.05 ? cats0 : [];
  const o = { q: state.q, cat: state.cat, sf: state.sf, sort: state.sort, pins: state.pins, times: state.times, pipe: state.pipe }, live = listCards(d, o), old = findCards(d, state.q).old;
  const sfs = SFS.filter((k) => (d.stock || !['active', 'archived'].includes(k)) && (d.prices || k !== 'noprice')), n = (k) => listCards(d, { ...o, q: '', sf: k }).length;
  const opt = (k, t, on) => `<option value="${k}" ${on ? 'selected' : ''}>${esc(t)}</option>`;
  return `${statTiles(d)}<div style="display:flex;gap:8px;align-items:center"><input id="q" type="search" placeholder="${L('searchS')}" value="${esc(state.q)}" style="flex:1;min-width:0">
      <button class="chip" data-view="${state.view === 'list' ? 'grid' : 'list'}" aria-label="${L(state.view === 'list' ? 'vGrid' : 'vList')}" title="${L(state.view === 'list' ? 'vGrid' : 'vList')}" style="min-width:44px">${state.view === 'list' ? '▦' : '☰'}</button>
      ${can().add ? `<button class="btn-main" id="add">${L('add')}</button>` : ''}
      ${menu('lm', [{ attr: 'data-key="my-tab"', label: L('myTab') }, state.tabOn && { attr: 'data-key="rm-tab"', label: L('rmTab') },
        can().download && { attr: 'data-key="export-list"', label: L('exportX') }])}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><select id="sf" aria-label="${L('sfL')}" style="min-width:0;width:100%;font-size:14px">${sfs.map((k) => opt(k, `${L('sf_' + k)} ${fmtNum(n(k))}`, state.sf === k)).join('')}</select>
      <select id="sort" aria-label="${L('soL')}" style="min-width:0;width:100%;font-size:14px">${SORTS.filter((k) => d.prices || !['plow', 'phigh', 'change'].includes(k)).map((k) => opt(k, L('so_' + k), state.sort === k)).join('')}</select>
</div>
    <div class="langs scroll-x" style="justify-content:flex-start"><button class="chip ${state.cat || state.tabOn ? '' : 'on'}" data-cat="">${L('all')}</button>
      ${state.tabs.map((t) => `<button class="chip ${state.tabOn === t.id ? 'on' : ''}" data-mytab="${esc(t.id)}">${esc(t.name)}</button>`).join('')}
      ${cats.map((c) => `<button class="chip ${state.cat === c.name ? 'on' : ''}" data-cat="${esc(c.name)}">${esc(c.name)} ${c.count}</button>`).join('')}</div>
    ${live.length ? (state.view === 'list' ? `<div style="display:grid;gap:6px">${live.slice(0, SHOW).map(cardRow).join('')}</div>` : grid(live.slice(0, SHOW).map(cardTile).join(''))) : plEmpty(L(liveN ? 'eList' : 'eNoD'))}
    ${live.length > SHOW ? `<p class="label">+${fmtNum(live.length - SHOW)} ${L('more')}</p>` : ''}
    ${old.length ? `<h3>${L('found')}</h3>${grid(old.slice(0, 20).map(cardTile).join(''))}` : ''}`;
}
/* Google renderStats: four */
function statTiles(d) {
  const live = (d.cards || []).filter((c) => !c.arch), st = (c) => cardState(d, c, state.pipe), up = d.upload;
  const tile = (k, v, sf) => sf ? `<button data-sfset="${sf}" style="border:0;background:none;padding:2px 0;min-height:0;font:inherit;color:inherit;text-decoration:underline dotted"><b>${esc(String(v))}</b> ${esc(k)}</button>` : `<span><b>${esc(String(v))}</b> ${esc(k)}</span>`;
  const n = (sf) => fmtNum(listCards(d, { sf, pins: state.pins, pipe: state.pipe }).length);   // same counts as the List
  const sa = can().super, t = [d.stock && tile(L('sf_active'), n('active'), 'active'), sa && d.stock && tile(L('stArch'), n('archived'), 'archived'),
    sa && d.prices ? tile(L('sf_noprice'), n('noprice'), 'noprice') : d.stock && tile(L('stPcs'), fmtNum(live.reduce((a, c) => a + st(c).q, 0))),
    can().add ? tile(L('wait'), fmtNum(d.waiting || 0)) : d.stock && up && `<span>${esc(L('stAsOn'))} <b>${esc(up.asOn ? fmtDate(up.asOn) : up.at ? fmtDate(String(up.at).slice(0, 10)) : '–')}</b></span>`].filter(Boolean);
  const hb = can().super && state.health > 0 ? `<button class="card" data-health style="text-align:left;padding:8px 10px;color:var(--gold-ink)">⚠ ${L('chkN')}: ${fmtNum(state.health)} ›</button>` : '';
  return t.length || hb ? `<h1 style="font-size:20px;font-weight:600;margin:0">${esc(L('list'))}</h1>${hb}<div class="label" style="display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center">${t.join('<span aria-hidden="true">·</span>')}</div>` : '';
}
/* Google chgBadge, New, pin */
function badges(c) {
  const t = (state.times[c.id] || [])[1], nw = t && Date.now() - new Date(t).getTime() < 7 * 864e5;
  const v = c.prev != null && c.cur != null && c.orig && c.cur !== c.orig ? (c.cur - c.orig) / c.orig * 100 : 0;
  return `${v ? ` <span class="label" style="color:${v > 0 ? 'var(--green)' : 'var(--red)'}">${v > 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(1)}%</span>` : ''}${nw ? ` <span class="label">${L('newB')}</span>` : ''}${state.pins.includes(c.id) ? ' ★' : ''}`;
}
function cardRow(c) {
  const st = state.d.stock ? totals(state.d).pos[c.d] : 0, pic = cardPic(c, 120);
  return `<button class="card" data-open="${esc(c.d)}" data-id="${esc(c.id)}" style="text-align:left;padding:6px 8px;display:flex;gap:10px;align-items:center">
    ${pic ? `<img loading="lazy" src="${esc(pic)}" alt="" style="width:44px;height:58px;object-fit:cover;border-radius:6px">` : '<span style="width:44px;height:58px;border-radius:6px;background:var(--tint)"></span>'}
    <span style="flex:1;display:grid;gap:2px"><b>${esc(c.d)}</b>${c.name ? `<span class="label">${esc(c.name)}</span>` : ''}<span>${priceLine(c)}${badges(c)}</span></span>
    ${st ? `<span class="label">${fmtNum(st)} ${PCS(st)}</span>` : ''}</button>`;
}
const SIZE_NUM = { M: 38, L: 40, XL: 42, '2XL': 44, '3XL': 46, '4XL': 48, '5XL': 50 };
const CNAME = { GN: 'Green', RD: 'Red', WE: 'Wine', WH: 'White', MI: 'Mehendi', MD: 'Mustard', BE: 'Blue' };
const colourName = (code) => { const k = String(code).toUpperCase(); return (state.d && state.d.cnames && state.d.cnames[k]) || CNAME[k] || code; };
/* Google stockMatrix: posi */
function stockTable(s) {
  const cell = {}, neg = [];
  s.colours.forEach((c) => c.sizes.forEach(([sz, q]) => { const k = c.c + '|' + sizeName(sz); cell[k] = (cell[k] || 0) + (Number(q) || 0); }));
  const all = [...new Set(s.colours.flatMap((c) => c.sizes.map(([sz]) => sizeName(sz))))].sort((a, b) => sizeRank(a) - sizeRank(b));
  s.colours.forEach((c) => all.forEach((z) => { const v = cell[c.c + '|' + z]; if (v < 0) neg.push(`${colourName(c.c)} ${z} ${fmtNum(v)}`); }));
  const sizes = all.filter((z) => s.colours.some((c) => cell[c.c + '|' + z] > 0)), rows = s.colours.filter((c) => c.total > 0);
  const short = neg.length && can().super ? `<div class="label" style="color:var(--mute);margin-top:4px">${L('short')}: ${esc(neg.join(' · '))}</div>` : '';
  if (!rows.length) return plEmpty(L('noStock')) + short;
  const pos = (v) => Math.max(0, v || 0), td = (v, b) => `<td class="${pos(v) ? '' : 'z'}${b ? ' t' : ''}">${pos(v) ? fmtNum(pos(v)) : '–'}</td>`;
  const th = (z) => `<th>${esc(z)}${SIZE_NUM[z] ? `<small>${SIZE_NUM[z]}</small>` : ''}</th>`;
  const ph = state.cph[state.open] || {}, dot = (code) => { const u = ph[String(code).toUpperCase()] || ph[String(colourName(code)).toUpperCase()];
    return u && /^(https:|data:image\/)/.test(u) ? `<img src="${esc(u)}" alt="" loading="lazy">` : ''; };
  return `<div style="overflow-x:auto"><table class="pl-st">
    <tr><th>${L('colour')}</th>${sizes.map(th).join('')}<th>${L('total')}</th></tr>
    ${rows.map((c) => `<tr><td>${dot(c.c)}${esc(colourName(c.c))}</td>${sizes.map((z) => td(cell[c.c + '|' + z])).join('')}${td(c.total, true)}</tr>`).join('')}
    <tr><td>${L('total')}</td>${sizes.map((z) => td(rows.reduce((t, c) => t + pos(cell[c.c + '|' + z]), 0), true)).join('')}${td(s.total, true)}</tr>
  </table></div>${short}`;
}
function stockView() {
  const d = state.d, q = state.q.trim().toUpperCase(), byD = {}; (d.cards || []).forEach((c) => { if (!byD[c.d] || byD[c.d].arch) byD[c.d] = c; });
  const modes = [['all', L('all')], ['pos', L('inStock')], can().super && ['neg', L('neg')], ['zero', `${L('zero')} ${fmtNum(d.zero || 0)}`]].filter(Boolean);
  if (state.smode === 'neg' && !can().super) state.smode = 'pos';
  let rows;
  if (state.smode === 'zero') {
    if (!state.zero) { loadZero(); rows = `<p class="label">${L('loading')}</p>`; }
    else { const z = {}; state.zero.forEach(([dn, c, s]) => { if (!q || dn.toUpperCase().includes(q)) (z[dn] = z[dn] || []).push(`${c} ${sizeName(s)}`); });
      const ks = Object.keys(z).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      rows = ks.length ? `<div class="pl-list">${ks.slice(0, SHOW).map((dn) => `<button class="pl-row" data-open="${esc(dn)}"><span class="pl-tx"><span class="pl-d">${esc(dn)}</span><span class="pl-s">${esc(z[dn].join(', '))}</span></span></button>`).join('')}</div>` : plEmpty(L('eStock')); }
  } else {
    let list;
    if (state.smode === 'all') {
      if (!state.zero) loadZero();
      const net = {}; (d.skus || []).forEach(([dn, , , qq]) => { net[dn] = (net[dn] || 0) + (Number(qq) || 0); }); (state.zero || []).forEach(([dn]) => { if (!(dn in net)) net[dn] = 0; });
      list = Object.entries(net).map(([dn, total]) => ({ d: dn, total })).sort((a, b) => a.d.localeCompare(b.d, undefined, { numeric: true }));
    } else list = stockDesigns(d, state.smode);
    list = list.filter((x) => !q || x.d.toUpperCase().includes(q));
    rows = list.length ? `<div class="pl-list">${list.slice(0, SHOW).map((x) => { const c = byD[x.d], nm = c ? plName(c) || c.cat || '' : '';
      return `<button class="pl-row" data-open="${esc(x.d)}">${c && cardPic(c, 120) ? `<img loading="lazy" src="${esc(cardPic(c, 120))}" alt="">` : '<span class="pl-nopic"></span>'}
      <span class="pl-tx"><span class="pl-d">${esc(x.d)}</span>${nm ? `<span class="pl-s">${esc(nm)}</span>` : ''}</span>
      <span class="pl-n"${x.total < 0 ? ' style="color:var(--red)"' : ''}>${fmtNum(x.total)}<small>${PCS(x.total)}</small></span></button>`; }).join('')}</div>` : plEmpty(L('eStock'));
    if (list.length > SHOW) rows += `<p class="label">+${fmtNum(list.length - SHOW)} ${L('more')}</p>`;
  }
  return `${d.upload ? `<div class="label">${L('asOn')} ${fmtDate(d.upload.asOn)}${d.upload.test ? ' · ' + L('test') : ''}</div>` : ''}
    <div style="display:flex;gap:8px;align-items:center"><input id="q" type="search" placeholder="${L('search')}" value="${esc(state.q)}" style="flex:1;min-width:0">${menu('sm', [can().download && { attr: 'data-key="export-stock"', label: L('exportX') }])}</div>
    <div class="langs" style="justify-content:flex-start">${modes.map(([k, n]) => `<button class="chip ${state.smode === k ? 'on' : ''}" data-smode="${k}">${n}</button>`).join('')}</div>${rows}`;
}
function pipeLine(c) {
  const p = state.pipe[designKey(c.d)]; if (!p) return '';
  return `<div>${p.st ? `<span class="chip">${p.st === 'production' ? L('inProd') : L('coming')}</span> ${p.lot ? fmtNum(p.lot) + ' ' + PCS(p.lot) : ''}${p.colours && p.colours.length ? ' · ' + esc(p.colours.join(', ')) : ''}${p.exp ? (String(p.exp).slice(0, 10) < new Date(Date.now() + 19800000).toISOString().slice(0, 10) ? ` <span class="chip" style="background:var(--red-soft);color:var(--red-2)">${({ hi: 'देर', bn: 'দেরি' })[document.documentElement.lang] || 'Late'} · ${fmtDate(p.exp)}</span>` : ` · ${L('exp')} ${fmtDate(p.exp)}`) : ''}` : ''}${p.fin ? ` <span class="chip">${fmtNum(p.fin)} ${PCS(p.fin)} ${L('ready')}</span>` : ''}</div>`;
}
function cardOf(id, design) {
  const cs = state.d.cards || [];
  return cs.find((x) => x.id === id) || cs.find((x) => x.d === design && !x.arch) || cs.find((x) => x.d === design) || { d: design };
}
function detailView() {
  const d = state.d, c = cardOf(state.openId, state.open), s = stockOf(d, c.d), h = state.hist[c.d], src = state.full[c.d] || cardPic(c, 800);
  const editable = !c.arch && !c.pend && c.id && (TEST() || (state.d && state.d.live)) && (can().details || can().ask || can().super);
  const items = [c.id && { attr: 'data-key="pin"', label: L(state.pins.includes(c.id) ? 'unpin' : 'pin') }, !c.arch && c.id && !c.pend && (can().ask || can().super) && { attr: 'data-key="archive"', label: L('archive') },
    can().download && src && { attr: 'data-key="dl"', label: L('dl') }, can().download && (state.path || {})[c.d] && { attr: 'data-key="dlc"', label: L('dlClean') }, src && navigator.share && { attr: 'data-key="share"', label: L('share') }];
  const nm = plName(c);
  return `<div class="pl-det"><div>${src ? `<img id="bigpic" class="pl-big" src="${esc(state.full[c.d] || cardPic(c) || src)}" data-hi="${esc(src)}" alt="">` : '<span class="pl-ph none" style="border-radius:12px"></span>'}</div><div>
    <section class="pl-box"><div style="display:flex;gap:8px;align-items:center"><h2>${esc(c.d)}${c.arch ? ` <span class="label">${L('archived')}</span>` : ''}${c.test ? ` <span class="chip">${L('test')}</span>` : ''}</h2>
      ${editable ? `<button class="btn-main" id="edit">${L('edit')}</button>` : ''}${c.arch && c.id ? `<button class="btn-main" id="bring">${L('bring')}</button>` : ''}${menu('cm', items)}</div>
    ${c.pend ? `<div class="msg">${L('waiting')}: ${esc(L('t_' + c.pend.type))} · ${esc(who(c.pend.by || ''))}</div>` : ''}
    ${nm ? `<div style="font-size:15px">${esc(nm)}</div>` : ''}
    ${d.prices ? priceBoxes(c) : ''}
    <div>${c.cat ? `<div class="pl-kv"><span>${L('category')}</span> <span>${esc(c.cat)}</span></div>` : ''}${c.fab ? `<div class="pl-kv"><span>${L('fabric')}</span> <span>${esc(c.fab)}</span></div>` : ''}
      ${c.notes ? `<div class="pl-kv"><span>${L('notes')}</span> <span>${esc(c.notes)}</span></div>` : ''}
      ${d.prices && c.cur != null ? `<div class="pl-kv"><span>${L('bigSize')}</span> <span><b>${rs(sizePrice(c.cur, '3XL'))}</b></span></div>` : ''}${whoWhen(c)}</div>
    ${pipeLine(c)}</section>
    ${d.stock ? `<section class="pl-box"><h3>${L('inStockN')}: ${fmtNum(s.total)} ${PCS(s.total)}</h3>${stockTable(s)}</section>` : ''}
    ${d.prices && h && h.length ? `<section class="pl-box"><h3>${L('hist')}</h3><div>${h.map((x) =>
      `<div class="pl-kv"><span>${fmtDate(String(x.at).slice(0, 10))}${x.by ? ' · ' + esc(who(x.by)) : ''}${x.test ? ' · ' + L('test') : ''}</span> <span>${x.old != null ? rs(x.old) + ' → ' : ''}<b>${rs(x.new)}</b></span></div>`).join('')}</div></section>` : ''}
  </div></div>`;
}

// forms: add / edit / bring ba
function formView() {
  const f = state.form, d = state.d, v = f.d;
  if (f.kind === 'archive') {
    const rs_ = ['r_disc', 'r_dup', 'r_wrong', 'r_other'];
    return `<div class="card" style="display:grid;gap:10px"><h2 style="margin:0">${L('archive')} · ${esc(f.design)}</h2>
      ${can().super ? '' : `<div class="label">${L('why')}</div><div style="display:grid;gap:8px">${rs_.map((r) => `<button class="big ${f.reason === L(r) ? 'btn-main' : ''}" data-reason="${esc(L(r))}">${L(r)}</button>`).join('')}</div>`}
      <div style="display:flex;gap:8px"><button class="big" id="fx">${L('cancel')}</button><button class="btn-main big" id="fs" ${can().super || f.reason ? '' : 'disabled'}>${can().super ? L('archive') : L('send')}</button></div></div>`;
  }
  const fld = (k, label, extra = '') => `<label style="display:grid;gap:4px"><span class="label">${label}</span><input data-f="${k}" value="${esc(v[k] ?? '')}" ${extra}></label>`;
  return `<div class="card" style="display:grid;gap:10px"><h2 style="margin:0">${f.kind === 'add' ? L('addTitle') : f.kind === 'restore' ? L('bring') + ' · ' + esc(f.design) : L('editTitle') + ' · ' + esc(f.design)}</h2>
    ${f.kind !== 'restore' ? fld('designNo', L('design'), 'autocapitalize="characters"') : ''}
    ${fld('name', L('name'))}${fld('category', L('category'), 'list="pl-cats"')}${fld('fabric', L('fabric'), 'list="pl-fabs"')}${fld('notes', L('notes'))}
    ${d.prices ? fld('price', L('price'), 'inputmode="decimal" type="number" min="1" step="1"') : ''}
    <datalist id="pl-cats">${names(d, 'cat').map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
    <datalist id="pl-fabs">${names(d, 'fab').map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
    <div style="display:flex;gap:8px;align-items:center">${f.photo ? `<img src="${esc(f.thumb || f.photo)}" alt="" style="height:72px;border-radius:6px">` : ''}
      <button class="big" data-ph="1">${L('camera')}</button><button class="big" data-ph="0">${L('gallery')}</button></div>
    ${f.same && f.same.length ? `<div class="msg">${L('samePh')} ${esc(f.same.join(', '))}</div>` : ''}
    ${f.kind === 'edit' && !can().super ? fld('reason', L('reason')) : ''}
    ${f.kind === 'edit' ? howTo(esc(L('how_edit'))) : ''}
    <div style="display:flex;gap:8px"><button class="big" id="fx">${L('cancel')}</button><button class="btn-main big" id="fs">${L('save')}</button></div></div>`;
}
function openForm(kind, c) {
  const v = c ? { designNo: c.d, name: c.name || '', category: c.cat || '', fabric: c.fab || '', notes: c.notes || '', price: c.cur ?? '' } : { designNo: state.q.trim().toUpperCase(), name: '', category: '', fabric: '', notes: '', price: '' };
  if (kind === 'restore') Object.assign(v, { name: '', category: '', fabric: '', notes: '', price: '' });
  state.form = { kind, id: c && c.id, design: c && c.d, d: v, photo: '', thumb: '', reason: '' };
  draw(); scrollTo(0, 0);
}
async function takePhoto(camera) {
  const f = state.form; const src = await pickPhoto(camera); if (!src) return;
  const cut = await cropPhoto(src); if (!cut) return;
  const design = designKey(f.d.designNo || f.design || '');
  const { hash } = await thumbAndHash(cut);
  const stamped = await stampDesign(cut, design, '');
  const { thumb } = await thumbAndHash(stamped);
  if (state.form !== f) return;
  f.photo = stamped; f.thumb = thumb; f.same = []; draw();
  try { const r = await rpc('ruh_pl_samephoto', { p_design: design, p_hash: hash }); if (Array.isArray(r) && state.form === f) { f.same = r; draw(); } } catch { /* the check is extra */ }
}
function answer(r) {
  if (!r) return false;
  toast(r.msg || L('saved'), r.ok === false);
  return r.ok !== false;
}
async function submitForm(btn) {
  const f = state.form;
  try {
    if (f.kind === 'archive') {
      const r = await save('ruh_pl_archive', { p: { id: f.id, reason: f.reason, test: TEST() } }, btn);
      if (answer(r)) { state.form = null; state.open = ''; await load(); }
      return;
    }
    const d = { designNo: f.d.designNo ?? f.design, name: f.d.name, category: f.d.category, fabric: f.d.fabric, notes: f.d.notes, price: f.d.price };
    const p = { d, photo: f.photo, thumb: f.thumb };
    if (f.kind === 'add') {
      const r = await save('ruh_pl_add', { p: { ...p, test: TEST() } }, btn);
      if (r && r.code === 'exists' && r.id) { answer(r); state.form = null; await load(); return openCard('', r.id); }
      if (r && r.code === 'archived' && r.id) {   // live 27 Nov: nothing typed is lost — it goes with "Bring back"
        toast(r.msg); state.form = { ...f, kind: 'restore', id: r.id, design: d.designNo }; draw(); return;
      }
      if (answer(r)) { state.form = null; await load(); openCard(designKey(d.designNo), r.id); }
      return;
    }
    if (f.kind === 'restore') {
      const r = await save('ruh_pl_restore', { p: { id: f.id, ...p, test: TEST() } }, btn);
      if (answer(r)) { state.form = null; await load(); openCard(f.design, r.id || f.id); }
      return;
    }
    const r = await save('ruh_pl_edit', { p: { id: f.id, ...p, reason: f.d.reason || '', test: TEST() } }, btn);
    if (answer(r)) { state.form = null; await load(); }
  } catch (e) { toast(String(e.message || e), true); }
}

// ---------- Upload tab ----------
function upView() {
  const d = state.d, u = state.up || {}, p = u.preview, lu = d.upload;
  if (p) {
    const older = lu && u.ex.asOn && p.lastAsOn && u.ex.asOn < String(p.lastAsOn).slice(0, 10);
    const t = (k, v) => `<div class="card" style="padding:8px;text-align:center"><div class="label">${k}</div><b style="font-size:18px">${fmtNum(v)}</b></div>`;
    return `<div class="card" style="display:grid;gap:8px"><b>${esc(u.file)}</b>${u.ex.asOn ? `<div>${L('asOn')} ${fmtDate(u.ex.asOn)}</div>` : ''}
      ${older ? `<div class="msg">${L('older')} (${fmtDate(p.lastAsOn)})</div>` : ''}${p.first ? `<div class="msg">${L('first')}</div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${t(L('skus'), p.total)}${t(L('newSku'), p.added)}${t(L('changed'), p.changed)}
        ${t(L('same'), p.same)}${t(L('notIn'), p.missing)}${t(L('newDes'), p.newDesigns)}${t(L('ignored'), u.ex.ignored)}</div>
      ${(p.sample || []).length ? `<details><summary>${L('changes')} ${fmtNum(p.sample.length)}</summary>${p.sample.map(([sku, o, n]) =>
        `<div>${esc(sku)} · ${o == null ? L('newSku') : fmtNum(o) + ' → '}<b>${fmtNum(n)}</b></div>`).join('')}</details>` : ''}
      <div style="display:flex;gap:8px"><button class="big" id="ux">${L('cancel')}</button><button class="btn-main big" id="us">${L('save')}</button></div></div>`;
  }
  const ups = state.ups;
  if (!ups) loadUploads();
  return `<div class="card" style="display:grid;gap:8px">${lu ? `<div>${L('asOn')} <b>${fmtDate(lu.asOn)}</b> · ${esc(who(lu.by || ''))}${lu.test ? ' · ' + L('test') : ''}</div>` : ''}
    ${u.busy ? `<p>${L('reading')}</p>` : `<label class="btn-main big" style="display:flex;align-items:center;justify-content:center;text-align:center">${L('pick')}<input id="uf" type="file" accept=".xls,.xlsx,.csv" style="display:none"></label>`}
    ${howTo(esc(L('how_up')))}</div>
    <h3>${L('uploads')}</h3>${(ups || []).map((x) => `<button class="card" data-up="${esc(x.id)}" style="text-align:left;padding:8px;display:grid;gap:2px">
      <span><b>${fmtDate(String(x.asOn || '').slice(0, 10))}</b> · ${esc(x.file || '')}${x.test ? ` <span class="chip">${L('test')}</span>` : ''}</span>
      <span class="label">${fmtNum(x.total)} ${L('skus')} · ${L('newSku')} ${fmtNum(x.added)} · ${L('changed')} ${fmtNum(x.changed)} · ${L('newDes')} ${fmtNum(x.newDesigns)} · ${esc(who(x.by || ''))}</span>
      ${state.upOpen === x.id ? `<span>${state.upCh ? state.upCh.slice(0, 300).map(([sku, ch, o, n]) => `<div>${esc(sku)} · ${o == null ? esc(ch) : fmtNum(o) + ' → '}<b>${fmtNum(n)}</b></div>`).join('') || L('none') : L('loading')}</span>` : ''}</button>`).join('') || (ups ? plEmpty(L('eUps')) : '')}`;
}
async function onFile(file) {
  state.up = { busy: true }; draw();
  try {
    const ex = await readStockFile(file);
    if (!ex || !ex.items.length) throw new Error(L('noXls'));
    const pv = await rpc('ruh_pl_upload', { p: { file: file.name, asOn: ex.asOn, ignored: ex.ignored, items: ex.items, preview: true, test: TEST() } });
    if (!pv || pv.ok === false) throw new Error((pv && pv.msg) || L('noXls'));
    state.up = { file: file.name, ex, preview: pv };
  } catch (e) { state.up = null; toast(String((e && e.message) || L('noXls')), true); }
  draw();
}
async function saveUpload(btn) {
  const u = state.up;
  try {
    const r = await save('ruh_pl_upload', { p: { file: u.file, asOn: u.ex.asOn, ignored: u.ex.ignored, items: u.ex.items, test: TEST() } }, btn);
    if (answer(r)) { state.up = null; state.ups = null; await load(); }
  } catch (e) { toast(String(e.message || e), true); }
}
async function loadUploads() {
  try { const r = await rpc('ruh_pl_uploads', { p_test: TEST() }); state.ups = Array.isArray(r) ? r : []; } catch { state.ups = []; }
  if (!busyForm()) draw();
}

// Waiting tab (requests)
const FIELD = { designNo: 'design', name: 'name', category: 'category', fabric: 'fabric', notes: 'notes', price: 'pr' };
function reqView() {
  if (!state.reqs) { loadReqs(); return `<p>${L('loading')}</p>`; }
  const me = state.d.me, sup = can().super;
  const sts = ['Pending', 'All'];
  return `<div class="langs" style="justify-content:flex-start;gap:16px">${sts.map((s) => sub(state.rst === s, `data-rst="${s}"`, s === 'All' ? L('all') : L('pending'))).join('')}</div>
    ${state.reqs.map((q) => `<div class="card" style="display:grid;gap:6px;padding:10px">
      <div style="display:flex;gap:8px;align-items:center"><b style="flex:1"><button class="chip" data-open="${esc(q.d)}" data-id="${esc(q.card)}">${esc(q.d)}</button> · ${esc(L('t_' + q.type))}</b>
        <span class="chip">${esc(L('st_' + q.status))}</span></div>
      ${Object.keys(q.changes || {}).map((k) => `<div>${esc(L(FIELD[k] || k))}: ${q.before && q.before[k] ? `<s class="label">${esc(k === 'price' ? rs(q.before[k]) : q.before[k])}</s> → ` : ''}<b>${esc(k === 'price' && q.changes[k] ? rs(q.changes[k]) : q.changes[k])}</b></div>`).join('')}
      ${q.img ? `<div><img src="${esc(q.img)}" alt="" style="height:96px;border-radius:6px"> <span class="label">${L('newPhoto')}</span></div>` : ''}
      ${q.reason ? `<div class="label">${esc(q.reason)}</div>` : ''}
      <div class="label">${esc(who(q.by || ''))} · ${fmtDate(String(q.at).slice(0, 10))} ${fmtTime(q.at)}${q.rby ? ` · ${esc(who(q.rby))}${q.note ? ': ' + esc(q.note) : ''}` : ''}</div>
      ${q.status === 'Pending' ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${sup ? `<button class="btn-main big" data-ok="${esc(q.id)}">${L('approve')}</button><button class="big" data-no="${esc(q.id)}">${L('reject')}</button>` : ''}
        ${q.by === me ? `<button class="big" data-wd="${esc(q.id)}">${L('withdraw')}</button>` : ''}</div>` : ''}</div>`)
.join('') || plEmpty(L('eWait'))}`;
}
async function loadReqs() {
  let r; try { r = await rpc('ruh_pl_requests_t', { p_status: state.rst, p_test: TEST() }); } catch { r = null; }
  if (!Array.isArray(r)) try { r = await rpc('ruh_pl_requests', { p_status: state.rst }); } catch { r = []; }
  state.reqs = Array.isArray(r) ? r : [];
  if (!busyForm()) draw();
}
async function decide(id, decision, btn) {
  let note = '';
  if (decision === 'reject') { note = await askText(L('note')); if (note === null) return; }
  try { const r = await save(decision === 'withdraw' ? 'ruh_pl_withdraw' : 'ruh_pl_review', { p: { id, decision, note } }, btn);
    if (answer(r)) { state.reqs = null; await load(); } } catch (e) { toast(String(e.message || e), true); }
}

// More tab (Super Admin: Simil
const LEVELS = ['Super Admin', 'Admin', 'Manager', 'Employee', 'Viewer'];
function moreView() {
  const c = can(), subs = [c.super && ['chk', L('checks')], c.super && ['sim', L('similar')], (c.act || c.super) && ['act', L('activity')], c.super && ['pow', L('powers')]].filter(Boolean);
  if (!subs.some(([k]) => k === state.mt)) state.mt = subs.length ? subs[0][0] : '';
  const v = state.more[state.mt];
  if (state.mt && v === undefined) loadMore(state.mt);
  let body = v === undefined ? `<p>${L('loading')}</p>` : '';
  if (v !== undefined && state.mt === 'sim') body = (v || []).map((x, i) => `<div class="card" style="padding:10px;display:grid;gap:6px"><span class="label">${esc(x.field === 'Fabric' ? L('fabric') : L('category'))}</span>
      ${!TEST() ? '' : `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="big" data-same="${i}" data-keep="a">${L('keep')} “${esc(x.a)}” (${fmtNum(x.an)})</button>
      <button class="big" data-same="${i}" data-keep="b">${L('keep')} “${esc(x.b)}” (${fmtNum(x.bn)})</button><button class="big" data-diff="${i}">${L('diffN')}</button></div>`}</div>`).join('') || plEmpty(L('eSim'));
  if (v !== undefined && state.mt === 'chk') { const bad = (v || []).filter((x) => x.count > 0);
    body = bad.length ? bad.map((x) => `<div class="card" style="padding:10px"><b>${esc(L('c_' + x.check))}</b> · ${fmtNum(x.count)}<div class="label">${esc((x.list || []).join(', '))}</div></div>`).join('') : `<p>${L('allOk')}</p>`; }
  if (v !== undefined && state.mt === 'act') body = `<div class="card">${(v || []).map((x) => `<div style="padding:4px 0;border-bottom:1px solid var(--sand,var(--sand))">
      <span class="label">${fmtDate(String(x.at).slice(0, 10))} ${fmtTime(x.at)}</span> · ${esc(who(x.who || ''))} · ${esc(L('w_' + x.what) || x.what)}
      ${x.d ? ` · <b>${esc(x.d)}</b>` : ''}${x.type ? ' · ' + esc(L('t_' + x.type)) : ''}${x.st ? ' · ' + esc(L('st_' + x.st) || x.st) : ''}${x.file ? ' · ' + esc(x.file) : ''}</div>`).join('') || L('eAct')}</div>`;
  if (v !== undefined && state.mt === 'pow') body = v ? `<div class="label">${L('inML')}</div><div style="overflow-x:auto"><table class="tbl"><tr><th></th>${LEVELS.map((l) => `<th>${esc(l)}</th>`).join('')}</tr>
      ${(v.powers || []).map((x) => `<tr><td>${esc(x.power.replace(/_/g, ' ').toLowerCase().replace(/^./, (m) => m.toUpperCase()))}</td>${LEVELS.map((l) => `<td style="text-align:center">${x.levels[l] ? '✓' : '–'}</td>`).join('')}</tr>`).join('')}</table></div>
      ${v.work ? `<div class="card">${LEVELS.filter((l) => v.work[l]).map((l) => `<div><b>${esc(l)}</b>: ${esc(v.work[l])}</div>`).join('')}</div>` : ''}` : `<p>${L('none')}</p>`;
  return `<div class="langs" style="justify-content:flex-start;gap:16px">${subs.map(([k, n]) => sub(state.mt === k, `data-mt="${k}"`, n)).join('')}</div>${body}`;
}
async function loadMore(k) {
  state.more[k] = null;
  const fn = { chk: 'ruh_pl_checks', sim: 'ruh_pl_similar', act: 'ruh_pl_activity', pow: 'ruh_pl_powers' }[k];
  try { const r = await rpc(fn, k === 'chk' ? { p_test: TEST() } : {}); state.more[k] = k === 'pow' ? (r && r.powers ? r : null) : Array.isArray(r) ? r : []; } catch { state.more[k] = k === 'pow' ? null : []; }
  if (!busyForm()) draw();
}
async function sameName(i, which, btn) {
  const x = state.more.sim[i], keep = which === 'a' ? x.a : x.b, drop = which === 'a' ? x.b : x.a;
  try { const r = await save('ruh_pl_merge', { p: { field: x.field, keep, drop } }, btn); if (answer(r)) { state.more = {}; await load(); } } catch (e) { toast(String(e.message || e), true); }
}
async function diffName(i, btn) {
  const x = state.more.sim[i];
  try { const r = await save('ruh_pl_different', { p: { field: x.field, a: x.a, b: x.b } }, btn); if (answer(r)) { state.more = {}; draw(); } } catch (e) { toast(String(e.message || e), true); }
}

// ---------- drawing ----------
function draw(partial) {   // partial 'q' (A4, typing in search): the search box and what did not change stay as they are
  state.eager = 12;
  const d = state.d;
  setTitle('Price List', state.form ? 'Form' : state.open ? 'Design' : { stock: 'Stock', up: 'Upload', wait: 'Waiting', more: 'More' }[state.tab] || '');
  const me = (() => { try { return (JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}).name || ''; } catch { return ''; } })();
  const head = topBar({ title: L('title'), me, live: !state.off, homeId: 'h' });
  if (!d) { root.innerHTML = `${head}<main class="card" style="margin:16px">${esc(state.msg || L('loading'))}</main>`; root.querySelector('#h').onclick = () => { stop(); onHome(); }; wireMenus(root, draw); return; }
  const c = can(), waitN = d.waiting || 0;
  const tabs = [['list', L('list'), 'rupee']].concat(d.stock ? [['stock', L('stock'), 'box']] : [], c.upload ? [['up', L('upload'), 'inbox']] : [],
    c.ask || c.details || c.all || c.super ? [['wait', L('wait'), 'clock', waitN]] : [], c.super || c.act ? [['more', L('more2'), 'more']] : []);
  if (!tabs.some(([k]) => k === state.tab)) state.tab = 'list';
  const body = state.form ? formView() : state.open ? detailView()
    : `${state.tab === 'stock' ? stockView() : state.tab === 'up' ? upView() : state.tab === 'wait' ? reqView() : state.tab === 'more' ? moreView() : listView()}`;
  const H = `${head}${tabs.length > 1 && !state.form ? navHtml(tabs.map(([key, name, ic, n]) => ({ key, name, ic, n })), state.open || state.form ? '' : state.tab) : ''}<style>${CSS}</style>
    <main class="pl-lk">${state.open && !state.form ? `<i hidden data-route="design/${esc(encodeURIComponent(state.open))}"></i>` : ''}
      ${state.open || state.form ? `<button data-goback id="pb" style="justify-self:start;min-height:36px;padding:0 10px;color:var(--mute)">← ${L('back')}</button>` : ''}
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}${body}</main>`;
  if (!(partial === 'q' && softDraw(root, H, '#q'))) root.innerHTML = H;
  wire();
}
function wire() {
  const $ = (s) => root.querySelector(s), $$ = (s) => root.querySelectorAll(s);
  $('#h').onclick = () => { stop(); onHome(); };
  const logo = root.querySelector('header.top > img'); if (logo) { logo.style.cursor = 'pointer';
    logo.onclick = () => { Object.assign(state, { tab: 'list', q: '', cat: '', instock: false, sf: 'active', tabOn: '', open: '', form: null, up: null }); draw(); scrollTo(0, 0); }; }
  const pb = $('#pb'); if (pb) pb.onclick = () => { if (state.form) state.form = null; else state.open = ''; draw(); };
  wireMenus(root, draw);
  root.onclick = (e) => {
    const m = e.target.closest('[data-key]'); if (!m) return;
    const k = m.dataset.key, c = state.open ? cardOf(state.openId, state.open) : null;
    if (k === 'archive' && c) { state.form = { kind: 'archive', id: c.id, design: c.d, reason: '' }; draw(); }
    if ((k === 'dl' || k === 'share') && c) logEv(k === 'dl' ? 'download' : 'share', c.d);
    if (k === 'dl' && c) { const a = document.createElement('a'); a.href = cardPic(c, 1600); a.download = `RUH${c.d}.jpg`; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
    if (k === 'share' && c) navigator.share({ title: `RUH ${c.d}`, text: [`RUH ${c.d}`, c.name, state.d.prices && c.cur != null ? rs(c.cur) : ''].filter(Boolean).join(' · '), url: cardPic(c, 1600) }).catch(() => { });
    if (k === 'pin' && c) togglePin(c.id);
    if (k === 'dlc' && c) downloadClean(c);
    if (k === 'my-tab') addTab();
    if (k === 'rm-tab') saveTabs(state.tabs.filter((t) => t.id !== state.tabOn));
    if (k === 'export-list') exportList();
    if (k === 'export-stock') exportStock();
  };
  $$('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; state.q = ''; state.open = ''; if (state.tab === 'wait') state.reqs = null; if (state.tab === 'up') state.ups = null; if (state.tab === 'more') state.more = {}; draw(); });
  $$('[data-cat]').forEach((b) => b.onclick = () => { state.cat = b.dataset.cat; state.tabOn = ''; if (!b.dataset.cat) { state.instock = false; state.q = ''; } draw(); });
  $$('[data-mytab]').forEach((b) => b.onclick = () => { const t = state.tabs.find((x) => x.id === b.dataset.mytab); if (!t) return;
    state.tabOn = t.id; state.cat = t.cat || ''; state.q = t.q || ''; state.sf = t.instock ? 'active' : 'all'; draw(); });
  const sf = $('#sf'); if (sf) sf.onchange = () => { state.sf = sf.value; state.tabOn = ''; draw(); };
  const so = $('#sort'); if (so) so.onchange = () => { state.sort = so.value; try { localStorage.setItem('ruh.pl.sort', so.value); } catch { /* this phone only */ } draw(); };
  $$('[data-view]').forEach((b) => b.onclick = () => { state.view = b.dataset.view; try { localStorage.setItem('ruh.pl.view', state.view); } catch { /* this phone only */ } draw(); });
  const hbt = $('[data-health]'); if (hbt) hbt.onclick = () => { state.tab = 'more'; state.mt = 'chk'; state.more = {}; draw(); };
  $$('[data-sfset]').forEach((b) => b.onclick = () => { state.sf = b.dataset.sfset; state.tabOn = ''; draw(); });
  $$('[data-smode]').forEach((b) => b.onclick = () => { state.smode = b.dataset.smode; draw(); });
  $$('[data-open]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); openCard(b.dataset.open, b.dataset.id); });
  const q = $('#q');
  if (q) q.oninput = () => { state.q = q.value; const at = q.selectionStart; draw('q'); const n = root.querySelector('#q'); if (n && n !== q) { n.focus(); n.setSelectionRange(at, at); } };
  const add = $('#add'); if (add) add.onclick = () => openForm('add');
  const ed = $('#edit'); if (ed) ed.onclick = () => openForm('edit', cardOf(state.openId, state.open));
  const br = $('#bring'); if (br) br.onclick = () => openForm('restore', cardOf(state.openId, state.open));
  const bp = $('#bigpic'); if (bp && bp.dataset.hi && bp.dataset.hi !== bp.getAttribute('src')) { const hi = new Image(); hi.onload = () => { if (bp.isConnected) bp.src = hi.src; }; hi.src = bp.dataset.hi; }
  if (bp) bp.onclick = () => lightbox(cardPic(cardOf(state.openId, state.open), 1600));
  // form
  $$('[data-f]').forEach((i) => i.oninput = () => { state.form.d[i.dataset.f] = i.value; });
  $$('[data-ph]').forEach((b) => b.onclick = () => takePhoto(b.dataset.ph === '1'));
  $$('[data-reason]').forEach((b) => b.onclick = () => { state.form.reason = b.dataset.reason; draw(); });
  const fx = $('#fx'); if (fx) fx.onclick = () => { state.form = null; draw(); };
  const fs = $('#fs'); if (fs) fs.onclick = (e) => submitForm(e.currentTarget);
  // upload
  const uf = $('#uf'); if (uf) uf.onchange = () => { const f = uf.files && uf.files[0]; if (f) onFile(f); };
  const ux = $('#ux'); if (ux) ux.onclick = () => { state.up = null; draw(); };
  const us = $('#us'); if (us) us.onclick = (e) => saveUpload(e.currentTarget);
  $$('[data-up]').forEach((b) => b.onclick = async () => { const id = b.dataset.up; if (state.upOpen === id) { state.upOpen = ''; return draw(); }
    state.upOpen = id; state.upCh = null; draw(); try { const r = await rpc('ruh_pl_upload_changes', { p_id: id }); state.upCh = Array.isArray(r) ? r : []; } catch { state.upCh = []; } if (state.upOpen === id) draw(); });
  // more
  $$('[data-mt]').forEach((b) => b.onclick = () => { state.mt = b.dataset.mt; delete state.more[state.mt]; draw(); });
  $$('[data-same]').forEach((b) => b.onclick = (e) => sameName(+b.dataset.same, b.dataset.keep, e.currentTarget));
  $$('[data-diff]').forEach((b) => b.onclick = (e) => diffName(+b.dataset.diff, e.currentTarget));
  // requests
  $$('[data-rst]').forEach((b) => b.onclick = () => { state.rst = b.dataset.rst; state.reqs = null; draw(); });
  $$('[data-ok]').forEach((b) => b.onclick = (e) => decide(b.dataset.ok, 'approve', e.currentTarget));
  $$('[data-no]').forEach((b) => b.onclick = (e) => decide(b.dataset.no, 'reject', e.currentTarget));
  $$('[data-wd]').forEach((b) => b.onclick = (e) => decide(b.dataset.wd, 'withdraw', e.currentTarget));
}
/* Google pins: per person, */
async function togglePin(id) {
  const was = state.pins.slice(); state.pins = was.includes(id) ? was.filter((x) => x !== id) : [id].concat(was); draw();
  try { const r = await save('ruh_pl_pins_set', { p: { ids: state.pins } }); if (r && Array.isArray(r.pins)) state.pins = r.pins; } catch (e) { state.pins = was; draw(); toast(String(e.message || e), true); }
}
async function loadExtras(newVer) {
  if (newVer) try { const t = await rpc('ruh_pl_times_t', { p_test: TEST() }); if (t && typeof t === 'object' && !Array.isArray(t)) state.times = t; } catch { /* sort falls back to design no. */ }
  if (newVer && state.d && state.d.live && !TEST()) rpc('ruh_pl_autocards').catch(() => { });   /* Google ensureCards_: onl */
  if (newVer && state.d && state.d.can && state.d.can.super) try { const r = await rpc('ruh_pl_checks', { p_test: TEST() }); state.health = Array.isArray(r) ? r.filter((x) => x.count > 0).length : 0; } catch { /* checks are extra */ }
  if (!state.pinsRead) try { const p = await rpc('ruh_pl_pins_get'); if (Array.isArray(p)) { state.pins = p.map(String); state.pinsRead = true; } } catch { /* pins are extra */ }
}
async function saveTabs(tabs) {
  try { const r = await save('ruh_pl_tabs_set', { p: { tabs } }); if (r && r.ok !== false) { state.tabs = r.tabs || tabs; if (!state.tabs.some((t) => t.id === state.tabOn)) state.tabOn = ''; draw(); } else answer(r); }
  catch (e) { toast(String(e.message || e), true); }
}
async function addTab() {
  const name = ((await askText(L('tabName'), [state.cat, state.q, state.sf === 'active' ? L('inStock') : ''].filter(Boolean).join(' · '))) || '').trim(); if (!name) return;
  const id = 't' + Date.now().toString(36);
  saveTabs(state.tabs.concat([{ id, name, cat: state.cat, q: state.q, instock: state.sf === 'active' }]).slice(-12)).then(() => { state.tabOn = id; draw(); });
}
async function loadTabs() { try { const r = await rpc('ruh_pl_tabs_get'); if (Array.isArray(r)) { state.tabs = r; if (!busyForm()) draw(); } } catch { /* tabs are extra */ } }
/* Google logEvent */
function logEv(action, d, detail) { rpc('ruh_pl_log', { p: { action, d, detail } }).catch(() => { }); }
function exportList() {
  const d = state.d, live = listCards(d, { q: state.q, cat: state.cat, sf: state.sf, sort: state.sort, pins: state.pins, times: state.times, pipe: state.pipe }), pos = totals(d).pos;
  const rows = [['Design No', 'Name', 'Category', 'Fabric', 'Notes'].concat(d.prices ? ['Price', '3XL-5XL Price', 'Previous Price', 'Price Since'] : [], d.stock ? ['Stock'] : [])];
  live.forEach((c) => rows.push([c.d, c.name, c.cat, c.fab, c.notes].concat(d.prices ? [c.cur ?? '', c.cur != null ? sizePrice(c.cur, '3XL') : '', c.prev ?? '', c.pdate || ''] : [], d.stock ? [pos[c.d] || 0] : [])));
  csvDownload(rows, 'Ruh-PriceList'); logEv('export_list', '', `${rows.length - 1} rows`);
}
function exportStock() {
  const d = state.d, rows = [['Design No', 'Colour', 'Size', 'Size (chart)', 'Closing Qty']];
  if (state.smode === 'zero' || state.smode === 'all') (state.zero || []).forEach(([dn, c, s]) => rows.push([dn, c, s, sizeName(s), 0]));
  if (state.smode !== 'zero') (d.skus || []).filter((r) => (state.smode === 'all' ? true : state.smode === 'neg' ? r[3] < 0 : r[3] > 0)).forEach(([dn, c, s, q]) => rows.push([dn, c, s, sizeName(s), q]));
  csvDownload(rows, 'Ruh-Stock-' + { all: 'All', pos: 'InStock', neg: 'Negative', zero: 'Zero' }[state.smode]); logEv('export_stock', '', state.smode);
}
/* colour photo dots */
/* server photo (sb:): full */
/* clean copy (H4 _clean.jpg) */
async function downloadClean(c) {
  const p = (state.path || {})[c.d]; let u = '';
  if (p) try { u = await signedUrl('photos', p.replace(/\.jpe?g$/i, '') + '_clean.jpg'); } catch { u = ''; }
  if (!u) toast(L('noClean'));
  const a = document.createElement('a'); a.href = u || state.full[c.d] || cardPic(c, 1600); a.download = `RUH${c.d}${u ? '_clean' : ''}.jpg`; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove(); logEv('download', c.d, u ? 'clean' : 'labelled');
}
async function fullPhoto(k) {
  state.full[k] = '';
  try { const path = await rpc('ruh_pl_photo_path', { p_design: k }); if (typeof path === 'string' && path) { state.path = { ...(state.path || {}), [k]: path }; state.full[k] = await signedUrl('photos', path); } } catch { /* the thumb stays */ }
  if (state.full[k] && state.open === k && !state.form) draw();
}
async function colourPhotos(k) {
  try { const r = await rpc('ruh_pl_cphotos_t', { p_test: TEST(), p_design: k }); state.cph[k] = r && !Array.isArray(r) && typeof r === 'object' ? r : {}; } catch { state.cph[k] = {}; }
  if (state.open === k && !state.form && Object.keys(state.cph[k]).length) draw();
}
async function openCard(design, id) {
  const c = cardOf(id, design); state.open = c.d || design; state.openId = c.id || id; state.form = null; draw(); scrollTo(0, 0);
  if (state.d.stock && !state.cph[state.open]) colourPhotos(state.open);
  if (!c.photo && !c.img && /^data:/.test(c.tph || '') && !(state.open in state.full)) fullPhoto(state.open);
  if (!state.d.prices || state.hist[state.open]) return;
  const k = state.open;
  try { const h = await rpc('ruh_pl_history_t', { p_design: k, p_test: TEST() }); if (Array.isArray(h)) state.hist[k] = h; } catch { /* old door below */ }
  if (!state.hist[k]) try { state.hist[k] = await rpc('ruh_pl_history', { p_design: k }); } catch { /* history is extra */ }
  if (state.open === k && !state.form) draw();
}
async function loadZero() {
  try { const r = await rpc('ruh_pl_zero', { p_test: TEST() }); state.zero = Array.isArray(r) ? r : []; } catch { state.zero = []; }
  if (!busyForm()) draw();
}
async function load() {
  if (TEST()) try { await rpc('ruh_pl_ml_carry'); } catch { /* Master Links decisions a */ }
  try {
    let d; try { d = await rpc('ruh_pl_data_t', { p_test: TEST() }); } catch { d = null; }
    if (!d || !d.cards) d = await rpc('ruh_pl_data');
    try { let tp; try { tp = await rpc('ruh_pl_tphotos_t', { p_test: TEST() }); } catch { tp = null; }
      if ((!tp || Array.isArray(tp)) && TEST()) tp = await rpc('ruh_pl_tphotos');   /* old door has TEST photos */ (d.cards || []).forEach((c) => { const k = String(c.d || '').toUpperCase(); if (tp && tp[k]) c.tph = tp[k]; }); } catch { /* Photo Upload photos are extra */ }
    if (Array.isArray(d.skus)) d._allsku = d.skus.map((r) => r[0]);
    if (!(d.can && d.can.super) && Array.isArray(d.skus)) d.skus = d.skus.filter((r) => Number(r[3]) > 0);
    const nv = d.ver !== state.ver; state.d = d; state.ver = d.ver; state.msg = ''; await loadExtras(nv); state.off = false; state.hist = {}; state.zero = null;
    try { LS.set('ruh.pl', JSON.stringify(d)); } catch { /* too big for this phone: */ }
  } catch (e) { state.off = true; state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline'); }
  try { const r = await rpc('ruh_pl_pipe'); if (r && typeof r === 'object' && !Array.isArray(r)) { state.pipe = r; try { LS.set('ruh.pl.pipe', JSON.stringify(r)); } catch { /* this phone only */ } } } catch { /* the tag is extra */ }
  const q = root.querySelector('#q'); if ((q && document.activeElement === q) || busyForm()) return;
  if (!here()) return;   // SPA-01: Home or another app is on screen now
  draw();
}
const here = () => typeof window.__ruhOpen !== 'function' || window.__ruhOpen() === 'pricelist';   // SPA-01: still the app on screen?
async function poll() {
  if (!here()) return stop();
  if (document.hidden || busyForm()) return;
  try { const v = await rpc('ruh_pl_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
}
function stop() { clearInterval(timer); timer = null; }
// address of the open design (shell router, Ankit 13:21): #pricelist/<tab>/design/<design>; refresh / Back open or close it
let routeOn = false;
function onRoute(e) { const r = e.detail || {}; if (r.app !== 'pricelist' || !root) return; const it = r.item || [];
  if (it[0] === 'design' && it[1]) { const d = it[1]; if (state.open === d) return;
    if (state.d) openCard(d); else { let n = 0; const t0 = setInterval(() => { if (state.d || ++n > 40) { clearInterval(t0); if (state.d) openCard(d); } }, 150); } }
  else if (state.open) { state.open = ''; draw(); } }
export function openPriceList(el, goHome) {
  if (!routeOn) { routeOn = true; addEventListener('ruh:route', onRoute); }
  root = el; onHome = goHome;
  if (!el._plImgErr) { el._plImgErr = true; el.addEventListener('error', (e) => { const i = e.target; if (!(i instanceof HTMLImageElement) || !i.dataset.alt) return;
    const [next, ...rest] = i.dataset.alt.split(' ').filter(Boolean); i.dataset.alt = rest.join(' '); if (next) i.src = next; else i.removeAttribute('data-alt'); }, true); }
  state.open = ''; state.q = ''; state.form = null; state.up = null;
  try { state.d = JSON.parse(LS.get('ruh.pl') || 'null'); state.ver = state.d ? state.d.ver : ''; state.pipe = JSON.parse(LS.get('ruh.pl.pipe') || '{}') || {}; } catch { state.d = null; }
  draw(); load(); loadTabs();
  stop(); timer = setInterval(poll, 20000);
}
