// Photo Upload (rulebook "Rulebook – Photo Upload"; server build 30 Nov 2026 night, parallel run = TEST).
// To do (in stock, no Finish Goods photo) · Upload wizard (type → design no. → colour / stage → ONE photo → crop → save)
// · Photos (mine / everyone's, download, share, remove request) · Requests (Admin / Super Admin).
// Real photos stay in the Google folders; photos taken here are TEST and stay on the server.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml, wireDash, icon } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { pickPhoto, cropPhoto, stampDesign, lightbox, thumbAndHash } from '../../shared/photo.js';
import { esc, LS } from '../../shared/core.js';
import { putFile, dataUrlBlob, signedUrl, safeName } from '../../shared/storage.js';

const W = {
  en: { title: 'Photo Upload', todo: 'No photo yet', todoNav: 'No photo', up: 'Upload', photos: 'Photos', req: 'Requests', fg: 'Finish Goods', prod: 'Production',
    design: 'Design no.', colour: 'Colour', all: 'All colours', stage: 'Stage', camera: 'Camera', gallery: 'Gallery', save: 'Save', next: 'Next',
    back: 'Back', mine: 'Mine', everyone: 'Everyone', download: 'Download', share: 'Share', remove: 'Remove', approve: 'Approve', reject: 'Reject',
    up2: 'Send to Super Admin', waiting: 'Waiting', none: 'Nothing here', eFind: 'No design matches. Try another number.', eTodo: 'Every design in stock has a photo.', ePh: 'No photos yet. Tap Upload to add one.', eReq: 'No requests waiting. All done.', eAct: 'No activity yet.', eArch: 'Nothing archived.', pcs: 'pcs', search: 'Search design', same: 'Same photo already on', saveAnyway: 'Save anyway',
    test: 'Test', removeAsk: 'Remove request', step: 'Step', inStock: 'In stock', ai: 'AI Photo', clean: 'Clean', model: 'Model', copy: 'Copy instruction', copied: 'Copied', gemini: 'Open Gemini', aiUp: 'Upload result',
    edit: 'Edit', redo: 'Redo', secret: 'Hidden from sales', needD: 'Type the design no.', noD: 'Design not found', upFail: 'Photo did not upload. Try again.', arch: 'Archive', restore: 'Restore', pairs: 'Same photo on two designs', old: 'Now', neu: 'New',
    noEdit: 'Cannot open this photo. Take a new one.', more: 'More', drv: 'Google Drive copy', drvAsk: 'Google script asks to connect', drvOn: 'Connected', approve2: 'Approve', off: 'Turn off', waitingN: 'Waiting', copiedN: 'Copied', failedN: 'Failed', retry: 'Try again', inDrive: 'Drive ✓', notDrive: 'Not in Drive yet', drvNone: 'No Google script has asked yet.', act: 'Activity', set: 'Settings', lists: 'Lists', powers: 'Roles & powers', people: 'People', g: 'Change these in Google during the parallel run.', yes: 'Yes', no: 'No',
    h1: 'One photo per design and colour. A new photo replaces the old one after approval.',
    today: 'Today', recent: 'Recent', newD: 'New design no. — not in any Ruh app yet', pin: 'Pin', unpin: 'Unpin', pinned: 'Pinned', sNew: 'Newest', sOld: 'Oldest', sAZ: 'A–Z', sZA: 'Z–A',
    showMore: 'Show more', sameD: 'More photos – same design', replFG: 'One photo per colour: this one replaces the current photo.', replPR: 'One photo per design: this one replaces the current photo.',
    apprFirst: 'It goes for approval first.', dark: 'Photo is dark. Take again?', blurry: 'Photo is blurry. Take again?', done: 'Done', nextD: 'Next design', saved: 'Photo saved', sent: 'Sent for approval',
    withdraw: 'Withdraw', why: 'What is wrong?', r1: 'Wrong design no.', r2: 'Wrong colour', r3: 'Blurry or bad photo', r4: 'Same photo twice', r5: 'Other', cancel: 'Cancel', allT: 'All',
    myAi: 'My AI photos', prompts: 'Ready instructions', approved: 'Approved', rejected: 'Rejected', withdrawn: 'Withdrawn', both: 'Both', chk: 'Check: {n} to look at', chkOk: 'All checks passed',
    h2: 'Search the design no. Tap a photo to see it big. ⋯ = download, share, pin, edit or remove.', h3: 'Approve or reject. Your own request: Withdraw.' },
  hi: { title: 'फोटो अपलोड', todo: 'अभी फोटो नहीं', todoNav: 'फोटो नहीं', up: 'अपलोड', photos: 'फोटो', req: 'रिक्वेस्ट', fg: 'फ़िनिश गुड्स', prod: 'प्रोडक्शन',
    design: 'डिज़ाइन नं.', colour: 'रंग', all: 'सभी रंग', stage: 'स्टेज', camera: 'कैमरा', gallery: 'गैलरी', save: 'सेव', next: 'आगे',
    back: 'वापस', mine: 'मेरी', everyone: 'सबकी', download: 'डाउनलोड', share: 'शेयर', remove: 'हटाएँ', approve: 'मंज़ूर', reject: 'मना',
    up2: 'सुपर एडमिन को भेजें', waiting: 'रुका', none: 'कुछ नहीं', eFind: 'कोई डिज़ाइन नहीं मिला। दूसरा नंबर डालें।', eTodo: 'स्टॉक के हर डिज़ाइन की फोटो है।', ePh: 'अभी कोई फोटो नहीं। अपलोड दबाएँ।', eReq: 'कोई रिक्वेस्ट बाकी नहीं। सब पूरा।', eAct: 'अभी कोई काम नहीं।', eArch: 'कुछ आर्काइव नहीं।', pcs: 'पीस', search: 'डिज़ाइन खोजें', same: 'यही फोटो पहले से', saveAnyway: 'फिर भी सेव',
    test: 'टेस्ट', removeAsk: 'हटाने की रिक्वेस्ट', step: 'कदम', inStock: 'स्टॉक में', ai: 'AI फोटो', clean: 'साफ़', model: 'मॉडल', copy: 'निर्देश कॉपी', copied: 'कॉपी हुआ', gemini: 'Gemini खोलें', aiUp: 'नतीजा अपलोड',
    edit: 'बदलें', redo: 'फिर से', secret: 'सेल्स से छुपा', needD: 'डिज़ाइन नंबर लिखें', noD: 'डिज़ाइन नहीं मिला', upFail: 'फोटो अपलोड नहीं हुई। फिर से करें।', arch: 'पुरानी', restore: 'वापस लाएँ', pairs: 'दो डिज़ाइन पर एक फोटो', old: 'अभी', neu: 'नई',
    noEdit: 'यह फोटो नहीं खुली। नई फोटो लें।', more: 'और', drv: 'Google Drive कॉपी', drvAsk: 'Google स्क्रिप्ट जुड़ना चाहती है', drvOn: 'जुड़ा है', approve2: 'मंज़ूर', off: 'बंद करें', waitingN: 'बाकी', copiedN: 'कॉपी हुई', failedN: 'नहीं हुई', retry: 'फिर कोशिश', inDrive: 'Drive ✓', notDrive: 'अभी Drive में नहीं', drvNone: 'अभी कोई Google स्क्रिप्ट नहीं जुड़ी।', act: 'काम का हिसाब', set: 'सेटिंग', lists: 'लिस्ट', powers: 'अधिकार', people: 'लोग', g: 'साथ-साथ चलने के समय ये Google में बदलें।', yes: 'हाँ', no: 'नहीं',
    h1: 'हर डिज़ाइन और रंग की एक फोटो। नई फोटो मंज़ूरी के बाद पुरानी की जगह लेती है।',
    today: 'आज', recent: 'हाल के', newD: 'नया डिज़ाइन नं. — अभी किसी ऐप में नहीं', pin: 'पिन', unpin: 'पिन हटाएँ', pinned: 'पिन किए', sNew: 'नए पहले', sOld: 'पुराने पहले', sAZ: 'A–Z', sZA: 'Z–A',
    showMore: 'और दिखाएँ', sameD: 'और फोटो – यही डिज़ाइन', replFG: 'हर रंग की एक फोटो: यह पुरानी की जगह लेगी।', replPR: 'हर डिज़ाइन की एक फोटो: यह पुरानी की जगह लेगी।',
    apprFirst: 'पहले मंज़ूरी के लिए जाएगी।', dark: 'फोटो अँधेरी है। फिर से खींचें?', blurry: 'फोटो धुंधली है। फिर से खींचें?', done: 'हो गया', nextD: 'अगला डिज़ाइन', saved: 'फोटो सेव हो गई', sent: 'मंज़ूरी के लिए भेजा',
    withdraw: 'वापस लें', why: 'क्या गलत है?', r1: 'गलत डिज़ाइन नं.', r2: 'गलत रंग', r3: 'धुंधली या खराब फोटो', r4: 'एक ही फोटो दो बार', r5: 'और कुछ', cancel: 'रद्द', allT: 'सभी',
    myAi: 'मेरी AI फोटो', prompts: 'तैयार निर्देश', approved: 'मंज़ूर', rejected: 'मना', withdrawn: 'वापस लिया', both: 'दोनों', chk: 'जाँच: {n} बातें देखनी हैं', chkOk: 'सब जाँच ठीक',
    h2: 'डिज़ाइन नं. खोजें। बड़ा देखने के लिए फोटो दबाएँ। ⋯ = डाउनलोड, शेयर, पिन, बदलें या हटाएँ।', h3: 'मंज़ूर या मना करें। अपनी रिक्वेस्ट: वापस लें।' },
  bn: { title: 'ছবি আপলোড', todo: 'এখনও ছবি নেই', todoNav: 'ছবি নেই', up: 'আপলোড', photos: 'ছবি', req: 'অনুরোধ', fg: 'ফিনিশ গুডস', prod: 'প্রোডাকশন',
    design: 'ডিজাইন নং', colour: 'রং', all: 'সব রং', stage: 'ধাপ', camera: 'ক্যামেরা', gallery: 'গ্যালারি', save: 'সেভ', next: 'পরের',
    back: 'ফিরে যান', mine: 'আমার', everyone: 'সবার', download: 'ডাউনলোড', share: 'শেয়ার', remove: 'সরান', approve: 'মঞ্জুর', reject: 'না',
    up2: 'সুপার অ্যাডমিনকে পাঠান', waiting: 'অপেক্ষা', none: 'কিছু নেই', eFind: 'কোনো ডিজাইন মেলেনি। অন্য নম্বর দিন।', eTodo: 'স্টকের সব ডিজাইনের ছবি আছে।', ePh: 'এখনও কোনো ছবি নেই। আপলোড চাপুন।', eReq: 'কোনো রিকোয়েস্ট বাকি নেই। সব শেষ।', eAct: 'এখনও কোনো কাজ নেই।', eArch: 'কিছু আর্কাইভ নেই।', pcs: 'পিস', search: 'ডিজাইন খুঁজুন', same: 'একই ছবি আগে থেকে', saveAnyway: 'তবুও সেভ',
    test: 'টেস্ট', removeAsk: 'সরানোর অনুরোধ', step: 'ধাপ', inStock: 'স্টকে', ai: 'AI ছবি', clean: 'পরিষ্কার', model: 'মডেল', copy: 'নির্দেশ কপি', copied: 'কপি হয়েছে', gemini: 'Gemini খুলুন', aiUp: 'ফল আপলোড',
    edit: 'বদলান', redo: 'আবার', secret: 'সেলস থেকে লুকানো', needD: 'ডিজাইন নম্বর লিখুন', noD: 'ডিজাইন পাওয়া যায়নি', upFail: 'ছবি আপলোড হয়নি। আবার করুন।', arch: 'পুরনো', restore: 'ফেরান', pairs: 'দুই ডিজাইনে একই ছবি', old: 'এখন', neu: 'নতুন',
    noEdit: 'ছবিটা খোলা গেল না। নতুন ছবি তুলুন।', more: 'আরও', drv: 'Google Drive কপি', drvAsk: 'Google স্ক্রিপ্ট যুক্ত হতে চায়', drvOn: 'যুক্ত আছে', approve2: 'মঞ্জুর', off: 'বন্ধ করুন', waitingN: 'বাকি', copiedN: 'কপি হয়েছে', failedN: 'হয়নি', retry: 'আবার চেষ্টা', inDrive: 'Drive ✓', notDrive: 'এখনও Drive-এ নেই', drvNone: 'এখনও কোনো Google স্ক্রিপ্ট যুক্ত হয়নি।', act: 'কাজের হিসাব', set: 'সেটিং', lists: 'তালিকা', powers: 'অধিকার', people: 'লোক', g: 'একসাথে চলার সময় এগুলো Google-এ বদলান।', yes: 'হ্যাঁ', no: 'না',
    h1: 'প্রতি ডিজাইন ও রঙে একটি ছবি। অনুমোদনের পর নতুন ছবি পুরনোটির জায়গা নেয়।',
    today: 'আজ', recent: 'সাম্প্রতিক', newD: 'নতুন ডিজাইন নং — এখনও কোনো অ্যাপে নেই', pin: 'পিন', unpin: 'পিন সরান', pinned: 'পিন করা', sNew: 'নতুন আগে', sOld: 'পুরনো আগে', sAZ: 'A–Z', sZA: 'Z–A',
    showMore: 'আরও দেখান', sameD: 'আরও ছবি – একই ডিজাইন', replFG: 'প্রতি রঙে একটি ছবি: এটি পুরনোটির জায়গা নেবে।', replPR: 'প্রতি ডিজাইনে একটি ছবি: এটি পুরনোটির জায়গা নেবে।',
    apprFirst: 'আগে অনুমোদনের জন্য যাবে।', dark: 'ছবি অন্ধকার। আবার তুলবেন?', blurry: 'ছবি ঝাপসা। আবার তুলবেন?', done: 'হয়ে গেছে', nextD: 'পরের ডিজাইন', saved: 'ছবি সেভ হয়েছে', sent: 'অনুমোদনের জন্য পাঠানো হয়েছে',
    withdraw: 'ফিরিয়ে নিন', why: 'কী ভুল?', r1: 'ভুল ডিজাইন নং', r2: 'ভুল রং', r3: 'ঝাপসা বা খারাপ ছবি', r4: 'একই ছবি দুবার', r5: 'অন্য কিছু', cancel: 'বাতিল', allT: 'সব',
    myAi: 'আমার AI ছবি', prompts: 'তৈরি নির্দেশ', approved: 'মঞ্জুর', rejected: 'বাতিল', withdrawn: 'ফিরিয়ে নেওয়া', both: 'দুটোই', chk: 'পরীক্ষা: {n}টি বিষয় দেখার', chkOk: 'সব পরীক্ষা ঠিক',
    h2: 'ডিজাইন নং খুঁজুন। বড় দেখতে ছবি টিপুন। ⋯ = ডাউনলোড, শেয়ার, পিন, বদলান বা সরান।', h3: 'মঞ্জুর বা বাতিল করুন। নিজের অনুরোধ: ফিরিয়ে নিন।' },
};
const L = pick(W);

// Look (Ruh Look Spec, 1 Dec 2026): screen only. Ruh colours come from ruh.css variables; nothing here changes data or saves.
// One title row with ONE main button (top-right on PC, sticky at the bottom on a phone), full-width search, list rows =
// photo + design no. + one short grey line + one chip, quiet actions in "⋯", empty = one short line + the main button.
const CSS = `.lk{padding:16px;max-width:920px;margin:0 auto;display:grid;gap:14px;align-content:start}
.lk-head{display:flex;align-items:center;gap:12px;min-height:44px}
.lk-head h1{font-size:20px;font-weight:600;flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.lk-head h1 small{font-size:13px;font-weight:400;color:var(--mute)}
.lk-cta,.lk-btn,.lk-pair button,.lk-pill{display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
.lk-wide{width:100%}
@media(max-width:899px){.lk-cta{position:fixed;left:12px;right:12px;bottom:calc(72px + env(safe-area-inset-bottom));z-index:5;min-height:50px;font-size:15px}
 body:has(.rp-float) .lk-cta{left:112px}main.lk:has(.lk-cta){padding-bottom:150px!important}
 body .lk-cta.lk-mid{left:50%;right:auto;transform:translateX(-50%);bottom:calc(30px + env(safe-area-inset-bottom));z-index:8;width:48px;height:48px;min-height:48px;padding:0;border-radius:50%;box-shadow:0 6px 16px rgba(107,30,46,.3)}.lk-cta.lk-mid span{display:none}main.lk:has(.lk-mid){padding-bottom:110px!important}
 .rh-nav .lk-gap{display:grid;align-content:end;justify-items:center;flex:1;min-width:60px;padding:0 0 9px;font-size:10px;line-height:1.1;white-space:nowrap;font-weight:600;color:var(--maroon);cursor:pointer}}
.lk-gap{display:none}
.lk-search{position:relative;display:block}.lk-search svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--mute);pointer-events:none}
.lk-search input{padding-left:42px;text-align:left}
.lk-list{display:grid;gap:8px}
.lk-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;grid-template-areas:"p t e m";align-items:center;column-gap:12px;row-gap:6px;background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:10px 12px 10px 10px;min-height:68px;width:100%;text-align:left;color:var(--ink);font-weight:400;min-width:0}
.lk-row:not(:has(.lk-pics)){grid-template-areas:"t e m";grid-template-columns:minmax(0,1fr) auto auto;padding-left:16px}
button.lk-row:hover{background:var(--card);box-shadow:var(--shadow),0 0 0 1px var(--sand)}
.lk-pics{grid-area:p;display:flex;align-items:center;gap:6px}.lk-tx{grid-area:t}.lk-end{grid-area:e;display:flex;align-items:center;gap:8px;justify-content:flex-end}.lk-row>.rmenu{grid-area:m}
.lk-pic{width:44px;height:56px;border-radius:8px;object-fit:cover;background:var(--gold-soft);flex:none;display:grid;place-items:center;color:var(--gold);cursor:pointer}
.lk-old{opacity:.55}.lk-to{color:var(--mute);flex:none}
.lk-tx{min-width:0;display:grid;gap:2px}
.lk-t{font-size:15px;font-weight:600;overflow-wrap:anywhere}
.lk-s{font-size:13px;color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
@media(max-width:600px){.lk-row:has(.lk-end .st){grid-template-areas:"p t m" "p e m";grid-template-columns:auto minmax(0,1fr) auto}
 .lk-row:not(:has(.lk-pics)):has(.lk-end .st){grid-template-areas:"t m" "e m";grid-template-columns:minmax(0,1fr) auto}
 .lk-row:has(.lk-end .st) .lk-end{justify-content:flex-start}}
.lk-pill,.lk-end>button.lk-act{min-height:36px;padding:0 14px;border-radius:999px;background:var(--gold-soft);color:var(--maroon);font-size:13px;font-weight:500}
.lk-empty{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:28px 16px;display:grid;gap:14px;justify-items:center;text-align:center;color:var(--mute)}
.lk-seg{display:inline-flex;gap:2px;background:var(--gold-soft);padding:3px;border-radius:999px;justify-self:start;max-width:100%;overflow-x:auto}
.lk-seg button{min-height:34px;padding:0 16px;border-radius:999px;color:var(--ink);font-size:13px;white-space:nowrap}
.lk-seg button.on{background:var(--card);color:var(--maroon);box-shadow:var(--shadow)}
.lk-card{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:18px;display:grid;gap:14px;min-width:0}
.lk-card h3{font-size:15px;font-weight:600}
.lk-skel{height:68px;border-radius:12px;background:linear-gradient(90deg,var(--card),var(--gold-soft),var(--card));background-size:200% 100%;animation:lk-sk 1.2s infinite linear}

.lk-card .lk-row{box-shadow:0 0 0 1px var(--line)}

.rh-nav button span{white-space:nowrap}
@keyframes lk-sk{to{background-position:-200% 0}}
.lk-back{justify-self:start;padding:0 10px;min-height:36px;color:var(--mute)}
.lk-steps{display:flex;gap:6px}.lk-steps i{height:4px;flex:1;border-radius:2px;background:var(--sand)}.lk-steps i.on{background:var(--maroon)}
.lk-choice{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.lk-choice button{min-height:128px;border-radius:12px;background:var(--card);box-shadow:0 0 0 1px var(--sand);display:grid;justify-items:center;align-content:center;gap:10px;color:var(--ink);font-size:15px;font-weight:600;padding:12px}
.lk-choice button svg{color:var(--maroon)}
.lk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}.lk-gcell{display:grid;gap:4px;justify-items:center;padding:6px;border-radius:12px;background:var(--card);box-shadow:0 0 0 1px var(--sand);color:var(--ink);font-size:14px;font-weight:600}
.lk-gcell img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:8px;background:var(--gold-soft)}
.lk-chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
.lk-chips button{min-height:48px;border-radius:12px;background:var(--gold-soft);color:var(--ink);font-size:15px;padding:0 10px}
.lk-chips button.on{background:var(--maroon);color:var(--on-brand)}
.lk-prev{max-width:100%;max-height:50vh;border-radius:12px;justify-self:center;display:block}
.lk-tags{display:flex;gap:6px;flex-wrap:wrap}
.lk-field{display:grid;gap:6px;font-size:13px;color:var(--mute)}.lk-field input{text-align:left;font-size:16px;color:var(--ink)}
.lk-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.lk-pair button,.lk-pair a{min-height:48px;background:var(--card);box-shadow:0 0 0 1px var(--sand);color:var(--ink);border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;font-size:14px}
.lk-pair button.btn-main{background:var(--maroon);color:var(--on-brand);box-shadow:none}
.lk-warn{color:var(--red);background:rgba(168,50,42,.08);border-radius:10px;padding:10px 12px;font-size:13px}
.lk-kv{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px;min-width:0}
.lk-kv:last-child{border-bottom:0}.lk-kv>span:first-child{color:var(--mute)}.lk-kv>span:last-child{text-align:right;overflow-wrap:anywhere}
.lk-tbl{width:100%;border-collapse:collapse;font-size:13px}.lk-tbl th,.lk-tbl td{padding:8px 6px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap}
.lk-tbl th{color:var(--mute);font-weight:500}.lk-tbl td:first-child,.lk-tbl th:first-child{text-align:left;white-space:normal}
@media(max-width:480px){.lk-row .lk-pill span{display:none}.lk-pill{padding:0 10px}}`;
/** one list row: picture, design no. + one grey line, one chip, one quiet action, "⋯" */
const row = (o) => `<${o.btn ? `button ${o.btn}` : 'div'} class="lk-row">${o.pic ? `<span class="lk-pics">${o.pic}</span>` : ''}<span class="lk-tx"><span class="lk-t">${o.t}</span>${o.s ? `<span class="lk-s">${o.s}</span>` : ''}</span>${o.chip || o.act ? `<span class="lk-end">${o.chip || ''}${o.act || ''}</span>` : ''}${o.menu || ''}</${o.btn ? 'button' : 'div'}>`;
const head = (title, n, cta = '') => `<div class="lk-head"><h1>${esc(title)}${n ? `<small>${esc(fmtNum(n))}</small>` : ''}</h1>${cta}</div>`;
const empty = (txt, btn = '') => `<div class="lk-empty"><span>${esc(txt)}</span>${btn}</div>`;
const search = (id, val, ph, num) => `<label class="lk-search">${icon('search', 18)}<input id="${id}" type="search"${num ? ' inputmode="numeric"' : ''} placeholder="${esc(ph)}" value="${esc(val || '')}"></label>`;
const seg = (list) => `<div class="lk-seg">${list.map(([attr, txt, on]) => `<button class="${on ? 'on' : ''}" ${attr}>${esc(txt)}</button>`).join('')}</div>`;
const skel = `<div class="lk-list">${'<div class="lk-skel"></div>'.repeat(4)}</div>`;

export function openPhotos(root, goHome, me) {
  const S = { d: LS.json('ruh.photo'), tab: 'todo', who: 'mine', q: '', w: null };
  // REAL saves (switch on at the server): the stamped photo goes to Storage 'photos/<design>/<design>_<FG|PR|AI>_..jpg' first
  const body = async (o, w) => {
    if (!w.path) { const code = o.kind === 'Production' ? 'PR' : /^AI/.test(o.kind) ? 'AI' : 'FG', d = String(o.design).toUpperCase();
      const t = new Date(), ts = `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, '0')}${String(t.getDate()).padStart(2, '0')}-${String(t.getHours()).padStart(2, '0')}${String(t.getMinutes()).padStart(2, '0')}${String(t.getSeconds()).padStart(2, '0')}`;
      const up = await putFile('photos', `${d}/${safeName(`${d}_${code}${o.colour ? '_' + o.colour : ''}_${ts}.jpg`)}`, dataUrlBlob(o.photo));
      if (!up.ok) throw new Error(up.msg || 'Upload failed'); w.path = up.path;
      // the unlabelled copy next to it (Google "_Originals (no label)"): Edit re-crops from it; a failed copy never stops the save
      w.cpath = ''; if (o.clean) { try { const cu = await putFile('photos', up.path.replace(/\.jpg$/i, '_clean.jpg'), dataUrlBlob(o.clean)); if (cu && cu.ok) w.cpath = cu.path; } catch { /* label copy is enough */ } } }
    const { photo, clean, ...rest } = o; return { ...rest, path: w.path, clean_path: w.cpath || '' }; };
  // one save: upload first when real saves are on; if the server says "upload first" (switch turned on since this screen loaded),
  // upload and send the same save again once. An upload error is shown with its reason.
  const send = async (o, w, b) => {
    let real = !!D().me.real;
    for (let i = 0; i < 2; i++) {
      let p = (({ clean, ...x }) => x)(o);   // TEST rows keep only the labelled photo (database space)
      if (real) { try { p = await body(o, w); } catch (e) { toast(`${L('upFail')} (${String((e && e.message) || e)})`, true); return null; } }
      const r = await save('ruh_photo_save', { p }, b);
      if (r && r.upload && !real) { real = true; if (S.d && S.d.me) S.d.me.real = true; continue; }
      if (r && r.nopath && real) { real = false; if (S.d && S.d.me) S.d.me.real = false; continue; }
      return r;
    }
    return null; };
  const D = () => S.d || { me: {}, todo: [], photos: [], requests: [], colours: {}, stages: [], secret: [] };
  const isSecret = (d) => (D().secret || []).includes(String(d));
  const small = (u) => /googleusercontent\.com\/d\/[^=/?]+$/.test(u || '') ? u + '=w240' : u;
  const img = (x) => x.thumb || x.url ? `<img class="lk-pic ph-th" src="${esc(x.thumb || small(x.url))}" alt="" loading="lazy" data-view="${esc(x.id)}">` : `<span class="lk-pic">${icon('camera', 20)}</span>`;
  const kindName = (k) => (k === 'Production' ? L('prod') : k === 'PO' ? 'PO' : /^AI/.test(k || '') ? L('ai') : L('fg'));
  // Google parity (1 Dec 2026): today's count, the design's photo while typing, suggestions + recent designs, pins, sort,
  // dark / blurry check after the crop, a reason for a removal, a "done" step with Next design
  const istDay = (v) => { const t = new Date(v); return isNaN(+t) ? '' : new Date(t.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10); };
  const todayN = () => { const t = istDay(Date.now()), mine = { 'Finish Goods': 0, Production: 0 }, who = {};
    D().photos.forEach((x) => { if (!x.at || istDay(x.at) !== t || !/^(Finish Goods|Production)$/.test(x.kind)) return; if (x.mine) mine[x.kind]++; who[x.by || '–'] = (who[x.by || '–'] || 0) + 1; });
    return { mine, who }; };
  const live1 = (d, k, c) => D().photos.find((x) => String(x.d) === String(d) && x.status === 'Active' && (!k || x.kind === k) && (c === undefined || (x.c || '') === c));
  const refPic = (d) => live1(d, 'Finish Goods') || live1(d, 'Production');
  const known = () => { const k = new Set(); D().photos.forEach((x) => k.add(String(x.d))); D().todo.forEach((x) => k.add(String(x.d))); Object.keys(D().colours || {}).forEach((x) => k.add(x)); return k; };
  const recent = () => LS.json('ruh.photo.recent') || [];
  const remember = (d) => LS.put('ruh.photo.recent', [d, ...recent().filter((x) => x !== d)].slice(0, 8));
  const pins = () => LS.json('ruh.photo.pins') || [];
  const clean = (v) => String(v || '').trim().toUpperCase().replace(/^RUH[\s\-_.]*/, '');
  const quality = (url) => new Promise((ok) => { const i = new Image(); i.onerror = () => ok('');
    i.onload = () => { try { if (i.naturalWidth < 120) return ok('');   // not a camera photo (icon / test image)
      const w = 160, h = Math.max(1, Math.round(i.naturalHeight * 160 / i.naturalWidth)), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.drawImage(i, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data, y = new Float32Array(w * h); let sum = 0;
      for (let k = 0; k < w * h; k++) { y[k] = px[k * 4] * 0.299 + px[k * 4 + 1] * 0.587 + px[k * 4 + 2] * 0.114; sum += y[k]; }
      if (sum / (w * h) < 55) return ok('dark');
      let m = 0, v = 0, n = 0; for (let r = 1; r < h - 1; r++) for (let q = 1; q < w - 1; q++) { const k = r * w + q, l = 4 * y[k] - y[k - 1] - y[k + 1] - y[k - w] - y[k + w]; m += l; v += l * l; n++; }
      m /= n; ok(v / n - m * m < 40 ? 'blurry' : ''); } catch { ok(''); } };
    i.src = url; });
  /** pick → crop → dark / blurry check ("Take again?" yes = pick again) */
  const shoot = async (camera) => { for (;;) { const raw = await pickPhoto(camera); if (!raw) return ''; const cut = await cropPhoto(raw); if (!cut) return '';
    const q = await quality(cut); if (q && await sure(L(q))) continue; return cut; } };
  const pickOne = (title, items) => new Promise((res) => { const el = document.createElement('div'); el.className = 'rh-sheet';
    el.innerHTML = `<div class="card"><p>${esc(title)}</p><div class="lk-chips">${items.map((t, i) => `<button data-i="${i}">${esc(t)}</button>`).join('')}</div><button class="big lk-wide" data-x>${esc(L('cancel'))}</button></div>`;
    document.body.appendChild(el);
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) { if (e.target === el) { el.remove(); res(null); } return; } el.remove(); res(b.hasAttribute('data-x') ? null : items[+b.dataset.i]); }; });
  const fname = (x) => `Ruh_DNo_${x.d}_${x.kind === 'Production' ? 'ProductionImages' : 'FinishGoodsImages'}${x.c ? '_' + x.c : ''}_${istDay(x.at || Date.now())}.jpg`;
  const upBtn = (cls) => D().me.can_up ? `<button class="btn-main ${cls}" data-new>${icon('plus', 18)}<span>${esc(L('up'))}</span></button>` : '';

  const todoHtml = () => {
    const t = D().todo, q = S.q.trim().toUpperCase();
    const list = t.filter((x) => !q || String(x.d).includes(q)).slice(0, 80);
    const ck = S.chk && S.chk.issues && S.chk.issues.length ? S.chk.issues : null;
    return `${ck ? `<details class="lk-warn"><summary>⚠ ${esc(L('chk').replace('{n}', ck.length))}</summary>${ck.map((i) => `<div><b>${esc(i.check)}</b> · ${fmtNum(i.count)}${i.details ? `<div class="muted">${esc(i.details)}</div>` : ''}</div>`).join('')}</details>` : ''}
      ${head(L('todo'), t.length, t.length ? upBtn('lk-cta lk-mid') : '')}
      ${t.length ? search('pq', S.q, L('search'), true) : ''}
      <div class="lk-list" data-plist>${list.map((x) => row({ btn: D().me.can_up ? `data-snap="${esc(x.d)}"` : '', pic: `<span class="lk-pic">${icon('camera', 20)}</span>`, t: esc(x.d),
        s: dots(`${esc(L('inStock'))} ${fmtNum(x.qty)} ${esc(Number(x.qty) === 1 && (document.documentElement.lang || 'en') === 'en' ? 'pc' : L('pcs'))}`, esc((x.cols || []).join(', ')), x.last ? esc(fmtDate(x.last)) : ''),
        act: D().me.can_up ? `<span class="lk-pill">${icon('camera', 16)}<span>${esc(L('up'))}</span></span>` : '' })).join('')
        || (t.length ? empty(L('eFind')) : empty(L('eTodo')))}</div>${howTo(esc(L('h1')))}`;
  };
  // one chip per row (the one that needs action first); the rest goes in the grey line
  const chipOf = (x) => x.status === 'Redo' ? ['redo', 'red'] : x.status === 'Waiting' ? ['waiting', 'amber'] : isSecret(x.d) ? ['secret', ''] : x.test ? ['test', 'amber'] : null;
  const photosHtml = () => {
    const all = D().photos.filter((x) => S.who === 'everyone' || x.mine), pn = pins(), ty = S.ty || 'all', so = LS.json('ruh.photo.sort') || 'new';
    const n = { all: all.length, fg: all.filter((x) => x.kind === 'Finish Goods').length, prod: all.filter((x) => x.kind === 'Production').length, pin: all.filter((x) => pn.includes(String(x.id))).length };
    const q = S.q.trim().toUpperCase().replace(/^RUH/, '');
    const hit = all.filter((x) => (ty === 'all' || (ty === 'fg' ? x.kind === 'Finish Goods' : ty === 'prod' ? x.kind === 'Production' : pn.includes(String(x.id))))
      && (!q || `${x.d} ${x.c || ''} ${x.by || ''}`.toUpperCase().includes(q)));
    const by = { new: (a, b) => String(b.at || '').localeCompare(String(a.at || '')), old: (a, b) => String(a.at || '').localeCompare(String(b.at || '')),
      az: (a, b) => String(a.d).localeCompare(String(b.d), undefined, { numeric: true }), za: (a, b) => String(b.d).localeCompare(String(a.d), undefined, { numeric: true }) }[so] || (() => 0);
    hit.sort((a, b) => (pn.includes(String(b.id)) - pn.includes(String(a.id))) || by(a, b));
    const list = hit.slice(0, S.lim || 80);
    return `${head(L('photos'), all.length, all.length ? upBtn('lk-cta lk-mid') : '')}
      ${seg(['mine', 'everyone'].map((k) => [`data-who="${k}"`, L(k), S.who === k]))}
      ${all.length ? search('pq', S.q, L('search'), true) : ''}
      ${all.length ? `<div class="lk-tags">${seg([['all', 'allT'], ['fg', 'fg'], ['prod', 'prod'], n.pin ? ['pin', 'pinned'] : null].filter(Boolean).map(([k, w]) => [`data-ty="${k}"`, `${k === 'pin' ? '★ ' : ''}${L(w)} ${fmtNum(n[k])}`, ty === k]))}
        <select id="psort" aria-label="Sort">${[['new', 'sNew'], ['old', 'sOld'], ['az', 'sAZ'], ['za', 'sZA']].map(([k, w]) => `<option value="${k}"${so === k ? ' selected' : ''}>${esc(L(w))}</option>`).join('')}</select></div>` : ''}
      <div class="lk-list" data-plist>${list.map((x) => { const c = chipOf(x);
        return row({ pic: img(x), t: `${pn.includes(String(x.id)) ? '★ ' : ''}${esc(x.d)}`, chip: c ? statusChip(L(c[0]), c[1]) : '',
          s: dots(esc(kindName(x.kind)), esc(x.c || x.stage || ''), esc(x.by || ''), x.at ? esc(fmtDate(x.at)) : '', x.status === 'Redo' ? esc(x.note || '') : '',
            c && c[0] !== 'secret' && isSecret(x.d) ? esc(L('secret')) : '', c && c[0] !== 'test' && x.test ? esc(L('test')) : '',
            x.drive === true ? esc(L('inDrive')) : x.drive === false ? esc(L('notDrive')) : ''),
          menu: menu('p' + x.id, [{ label: L('download'), attr: `data-dl="${esc(x.id)}"` }, { label: L('share'), attr: `data-share="${esc(x.id)}"` },
            { label: pn.includes(String(x.id)) ? L('unpin') : L('pin'), attr: `data-pin="${esc(x.id)}"` },
            x.status === 'Active' && D().me.can_up && /^(Finish Goods|Production)$/.test(x.kind) ? { label: L('sameD'), attr: `data-samed="${esc(x.id)}"` } : null,
            x.status === 'Active' && D().me.can_up && /^(Finish Goods|Production)$/.test(x.kind) ? { label: L('edit'), attr: `data-edit="${esc(x.id)}"` } : null,
            !x.po && (x.test || D().me.real) && x.status === 'Active' && D().me.can_up ? { label: D().me.sa ? L('remove') : L('removeAsk'), attr: `data-rm="${esc(x.id)}"`, bad: true } : null]) }); }).join('')
        || (all.length ? empty(L('eFind')) : empty(L('ePh'), upBtn('lk-btn')))}</div>
      ${hit.length > list.length ? `<button class="lk-back" data-lim>${esc(L('showMore'))} (${fmtNum(hit.length - list.length)})</button>` : ''}${howTo(esc(L('h2')))}`;
  };
  const was = (r) => r.old ? `<img class="lk-pic lk-old ph-th" src="${esc(r.old)}" alt="${esc(L('old'))}" title="${esc(L('old'))}" loading="lazy"><span class="lk-to">→</span>` : '';
  // Google: Pending / Approved / Rejected / All — decided ones come from ruh_photo_history (read only)
  const REQSEG = [['Waiting', 'waiting'], ['Approved', 'approved'], ['Rejected', 'rejected'], ['All', 'allT']];
  const histHtml = () => `<div class="lk-list">${(S.hist || []).map((r) => row({ pic: img(r), t: esc(r.d),
    chip: statusChip(L(({ Approved: 'approved', Rejected: 'rejected', Redo: 'redo', Withdrawn: 'withdrawn' })[r.status] || 'waiting'), r.status === 'Approved' ? 'green' : r.status === 'Withdrawn' ? '' : 'red'),
    s: dots(esc(kindName(r.kind)), esc(r.c || L('all')), esc(r.by || ''), r.dec_by ? esc(r.dec_by) : '', r.at ? esc(fmtDate(r.at)) : '', esc(r.note || '')) })).join('') || empty(L('none'))}</div>`;
  const reqHtml = () => `${head(L('req'), D().requests.length)}${seg(REQSEG.map(([k, w]) => [`data-rs="${k}"`, L(w), (S.rs || 'Waiting') === k]))}${(S.rs || 'Waiting') !== 'Waiting' ? histHtml() : `<div class="lk-list">${D().requests.map((r) => row({ pic: was(r) + img(r), t: esc(r.d),
    chip: statusChip(r.remove ? L('remove') : L('waiting'), r.remove ? 'red' : 'amber'),
    s: dots(esc(kindName(r.kind)), esc(r.c || L('all')), esc(r.by || ''), esc(r.level || ''), esc(r.reason || ''), isSecret(r.d) ? esc(L('secret')) : ''),
    act: r.can ? `<button class="lk-act" data-ok="${esc(r.id)}">${esc(L('approve'))}</button>` : r.mine ? `<button class="lk-act" data-wd-req="${esc(r.id)}">${esc(L('withdraw'))}</button>` : '',
    menu: r.can ? menu('r' + r.id, [!r.remove ? { label: L('redo'), attr: `data-redo="${esc(r.id)}"` } : null, { label: L('reject'), attr: `data-no="${esc(r.id)}"`, bad: true }, !D().me.sa ? { label: L('up2'), attr: `data-up="${esc(r.id)}"` } : null]) : '' })).join('')
    || empty(L('eReq'))}</div>`}${howTo(esc(L('h3')))}`;
  const doneHtml = () => { const w = S.w;
    return `${head(L('done'))}<section class="lk-card"><div class="lk-empty"><b>✓ ${esc(w.msg)}</b><div class="lk-tags">${[kindName(w.kind), w.d, w.c].filter(Boolean).map((t) => statusChip(t)).join('')}</div></div>
      <button class="btn-main big lk-wide" data-nextd>${icon('plus', 18)}<span>${esc(L('nextD'))}</span></button><button class="big lk-wide" data-back>${esc(L('done'))}</button></section>`; };
  // the wizard: 1 type → 2 design no. → 3 colour / stage → 4 photo → 5 crop (shared) → save
  const wizHtml = () => {
    const w = S.w, cols = (D().colours[w.d] || []).filter(Boolean);
    if (w.done) return doneHtml();
    const stages = D().stages || [];
    if (w.kind === 'Finish Goods' && w.d && w.c === undefined && cols.length <= 1) w.c = cols[0] || '';
    if (w.kind === 'Production' && w.d && w.c === undefined) w.c = '';   // Ankit 10:47 "like Google": Production photos have no stage
    if (w.kind === 'Production' && w.d && w.c === undefined && !stages.length) w.c = '';   // Google: stage list off = one photo per design, no stage
    const step = !w.kind ? 1 : !w.d ? 2 : w.c === undefined ? 3 : 4;
    const mid = w.kind === 'Production' ? stages.length > 0 : w.kind ? cols.length > 1 || (!w.d) : true, tot = mid ? 4 : 3, shown = !mid && step === 4 ? 3 : step;
    const tags = [w.kind ? kindName(w.kind) : '', w.d || '', step === 4 && mid ? (w.c || w.stage || L('all')) : ''].filter(Boolean);
    const tn = step === 1 ? todayN() : null, has = (c) => !!live1(w.d, 'Finish Goods', c);
    const rec = recent();
    return `<button class="lk-back" data-back>← ${esc(L('back'))}</button>
      <div class="lk-head"><h1>${esc(L('up'))}<small>${esc(L('step'))} ${shown}/${tot}</small></h1></div>
      <div class="lk-steps">${Array.from({ length: tot }, (_, i) => `<i class="${i < shown ? 'on' : ''}"></i>`).join('')}</div>
      <section class="lk-card">${tags.length ? `<div class="lk-tags">${tags.map((t) => statusChip(t)).join('')}</div>` : ''}
      ${step === 1 ? `<div class="lk-choice">${D().me.up_fg !== false ? `<button data-kind="Finish Goods">${icon('box', 30)}<span>${esc(L('fg'))}</span><small class="muted">${esc(L('today'))}: ${fmtNum(tn.mine['Finish Goods'])}</small></button>` : ''}${D().me.up_pr !== false ? `<button data-kind="Production">${icon('scissors', 30)}<span>${esc(L('prod'))}</span><small class="muted">${esc(L('today'))}: ${fmtNum(tn.mine.Production)}</small></button>` : ''}</div>
        ${D().me.admin && Object.keys(tn.who).length ? `<div class="muted">${esc(L('today'))}: ${Object.keys(tn.who).map((k) => `${esc(k)} ${fmtNum(tn.who[k])}`).join(' · ')}</div>` : ''}` : ''}
      ${step === 2 ? `<label class="lk-field">${esc(L('design'))}<input id="wd" data-nocalc inputmode="numeric" maxlength="10" autofocus value="${esc(w.dv || '')}"></label>
        <div class="lk-tags">${['A', 'B', 'C', 'D', 'E', 'R'].map((c) => `<button class="lk-pill" data-key="${c}">${c}</button>`).join('')}</div>
        <div data-sug></div>
        ${rec.length ? `<div class="lk-field">${esc(L('recent'))}<div class="lk-tags">${rec.map((d) => `<button class="lk-pill" data-pickd="${esc(d)}">${esc(d)}</button>`).join('')}</div></div>` : ''}
        <button class="btn-main big lk-wide" data-wd>${esc(L('next'))}</button>` : ''}
      ${step === 3 ? (w.kind === 'Production'
        ? `<div class="lk-field">${esc(L('stage'))}</div><div class="lk-chips">${D().stages.map((s) => `<button data-stage="${esc(s)}">${esc(s)}</button>`).join('')}</div>`
        : `<div class="lk-field">${esc(L('colour'))}</div><div class="lk-chips"><button data-col="">${esc(L('all'))}${has('') ? ' ✓' : ''}</button>${cols.map((c) => `<button data-col="${esc(c)}">${esc(c)}${has(c) ? ' ✓' : ''}</button>`).join('')}</div>`) : ''}
      ${step === 4 ? `${(w.kind === 'Production' ? live1(w.d, 'Production') : live1(w.d, 'Finish Goods', w.c || '')) ? `<div class="muted">${esc(L(w.kind === 'Production' ? 'replPR' : 'replFG'))}${D().me.sa ? '' : ' ' + esc(L('apprFirst'))}</div>` : ''}
        ${w.photo ? `<img class="lk-prev" src="${esc(w.photo)}" alt="">` : ''}
        <div class="lk-pair"><button class="${w.photo ? '' : 'btn-main'}" data-cam="1">${icon('camera', 18)}<span>${esc(L('camera'))}</span></button><button data-cam="0">${icon('file', 18)}<span>${esc(L('gallery'))}</span></button></div>
        ${w.same ? `<div class="lk-warn bad">${esc(L('same'))} ${esc(w.same)}</div>` : ''}${w.nod ? `<div class="lk-warn bad">${esc(L('noD'))}: ${esc(w.nod)}</div>` : ''}
        ${w.photo ? `<button class="btn-main big lk-cta" data-wsave>${esc(w.same || w.nod ? L('saveAnyway') : L('save'))}</button>` : ''}` : ''}</section>`;
  };

  const live = (k, d, c) => { const t = (D().prompts || {})[k === 'AI Clean' ? 'AI Prompt Clean' : 'AI Prompt Model']; return t ? `${t} (Ruh design ${d}${c ? ', colour ' + c : ''})` : PROMPT0[k](d, c); };
  const PROMPT0 = { 'AI Clean': (d, c) => `Make a clean catalogue photo of this Indian ethnic outfit (Ruh design ${d}${c ? ', colour ' + c : ''}): plain light background, soft even light, full garment visible, keep the exact colours, embroidery and print, no text, no logo, portrait 4:5.`,
    'AI Model': (d, c) => `Show this Indian ethnic outfit (Ruh design ${d}${c ? ', colour ' + c : ''}) worn by an Indian woman model, full length, plain studio background, natural light, keep the exact colours, embroidery and print, no text, no logo, portrait 4:5.` };
  // Google AI photo: portrait 4:5 on soft off-white, Ruh logo top left, "RUH <design>" and the colour bottom left (made on the phone)
  const aiFrame = (src, d, c) => new Promise((ok) => { const i = new Image(); i.onerror = () => ok(src); i.onload = () => {
    const W2 = 1600, H = 2000, cv = document.createElement('canvas'); cv.width = W2; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = '#F7F4EF'; g.fillRect(0, 0, W2, H); const r = i.naturalWidth / i.naturalHeight;
    const k = Math.abs(r - 0.8) < 0.04 ? Math.max(W2 / i.naturalWidth, H / i.naturalHeight) : Math.min(W2 / i.naturalWidth, H / i.naturalHeight);
    const dw = i.naturalWidth * k, dh = i.naturalHeight * k; g.drawImage(i, (W2 - dw) / 2, (H - dh) / 2, dw, dh);
    const m = W2 * 0.045, txt = () => { g.fillStyle = 'rgba(31,26,23,0.86)'; g.font = `300 ${Math.round(H * 0.03)}px Inter, Arial, sans-serif`; g.fillText('RUH ' + d, m, H - m - H * 0.034);
      if (c) { g.font = `300 ${Math.round(H * 0.022)}px Inter, Arial, sans-serif`; g.fillText(c, m, H - m); } ok(cv.toDataURL('image/jpeg', 0.88)); };
    const lg = new Image(); lg.onload = () => { const lh = H * 0.07, lw = lg.naturalWidth * lh / lg.naturalHeight; g.globalAlpha = 0.92; g.drawImage(lg, m, m, lw, lh); g.globalAlpha = 1; txt(); };
    lg.onerror = txt; lg.src = './ruh-logo.png'; }; i.src = src; });
  // Google: pick the design from its photo (designs that already have a Finish Goods / Production photo, newest first; typing filters)
  const aiGrid = (q) => { const seen = new Set(), out = [];
    D().photos.forEach((x) => { const d = String(x.d); if (x.status !== 'Active' || !/^(Finish Goods|Production)$/.test(x.kind) || seen.has(d) || (q && !d.startsWith(q))) return; seen.add(d); out.push(x); });
    return out.slice(0, 60).map((x) => `<button class="lk-gcell" data-aipick="${esc(x.d)}">${x.thumb || x.url ? `<img src="${esc(x.thumb || small(x.url))}" alt="" loading="lazy">` : icon('camera', 20)}<span>${esc(x.d)}</span></button>`).join(''); };
  const aiHtml = () => { const a = S.ai || (S.ai = { kind: 'AI Clean', d: '', c: '' }); const cols = (D().colours[a.d] || []).filter(Boolean);
    return `${head(L('ai'))}<section class="lk-card">${seg(['AI Clean', 'AI Model', 'Both'].map((k) => [`data-aik="${k}"`, k === 'Both' ? L('both') : L(k === 'AI Clean' ? 'clean' : 'model'), (a.both ? 'Both' : a.kind) === k]))}${a.both ? `<div class="muted">${esc(L(a.kind === 'AI Clean' ? 'clean' : 'model'))} · ${a.kind === 'AI Clean' ? 1 : 2}/2</div>` : ''}
      <label class="lk-field">${esc(L('design'))}<input id="aid" data-nocalc inputmode="numeric" maxlength="10" value="${esc(a.d)}"></label>
      ${!a.d ? `<div class="lk-grid" data-aigrid>${aiGrid('')}</div>` : ''}
      ${a.d && (a.kind === 'AI Clean' || a.both) && cols.length ? `<div class="lk-chips">${cols.map((c) => `<button class="${a.c === c ? 'on' : ''}" data-aic="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      ${a.d ? `<div class="lk-pair"><button data-aicopy>${icon('file', 18)}<span>${esc(L('copy'))}</span></button><a href="https://gemini.google.com/app" target="_blank" rel="noopener">${icon('give', 18)}<span>${esc(L('gemini'))}</span></a></div>
        ${a.photo ? `<img class="lk-prev" src="${esc(a.photo)}" alt="">` : ''}
        <button class="big lk-wide${a.photo ? '' : ' btn-main'}" data-aiup>${esc(L('aiUp'))}</button>${a.photo ? `<button class="btn-main big lk-cta" data-aisave>${esc(L('save'))}</button>` : ''}` : ''}</section>
      ${(() => { const mine = [...D().requests.filter((r) => r.ai && r.mine).map((r) => ({ ...r, st: 'Waiting' })), ...D().photos.filter((x) => x.mine && x.status === 'Redo' && /^AI/.test(x.kind || '')).map((x) => ({ ...x, st: 'Redo' }))];
        return mine.length ? `<section class="lk-card"><h3>${esc(L('myAi'))}</h3><div class="lk-list">${mine.map((x) => row({ pic: img(x), t: esc(x.d), chip: statusChip(L(x.st === 'Redo' ? 'redo' : 'waiting'), x.st === 'Redo' ? 'red' : 'amber'),
          s: dots(esc(kindName(x.kind)), esc(x.c || ''), esc(x.note || '')) })).join('')}</div></section>` : ''; })()}
      ${D().me.sa ? `<details class="lk-card"><summary>${esc(L('prompts'))}</summary>${[['clean', 'AI Prompt Clean'], ['model', 'AI Prompt Model']].map(([k, key]) => `<label class="lk-field">${esc(L(k))}<textarea id="aip-${k}" rows="5">${esc((D().prompts || {})[key] || '')}</textarea></label><button class="lk-pill" data-aip="${k}">${esc(L('save'))}</button>`).join('')}</details>` : ''}`; };
  const editHtml = () => { const w = S.w, cols = (D().colours[w.d] || []).filter(Boolean);
    return `<button class="lk-back" data-back>← ${esc(L('back'))}</button>${head(L('edit'))}<section class="lk-card">
      ${seg([['Finish Goods', 'fg', 'up_fg'], ['Production', 'prod', 'up_pr']].filter((k) => D().me[k[2]] !== false).map((k) => [`data-ek="${k[0]}"`, L(k[1]), w.kind === k[0]]))}
      <label class="lk-field">${esc(L('design'))}<input id="ed" data-nocalc inputmode="numeric" maxlength="10" value="${esc(w.d)}"></label>
      ${w.kind === 'Finish Goods' ? `<div class="lk-chips"><button class="${!w.c ? 'on' : ''}" data-ec="">${esc(L('all'))}</button>${cols.map((c) => `<button class="${w.c === c ? 'on' : ''}" data-ec="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      <img class="lk-prev" src="${esc(w.photo)}" alt="">
      ${w.same ? `<div class="lk-warn bad">${esc(L('same'))} ${esc(w.same)}</div>` : ''}${w.nod ? `<div class="lk-warn bad">${esc(L('noD'))}: ${esc(w.nod)}</div>` : ''}
      <button class="btn-main big lk-cta" data-esave>${esc(w.same || w.nod ? L('saveAnyway') : L('save'))}</button></section>`; };
  const kv = (k, v) => `<div class="lk-kv"><span>${k}</span><span>${v}</span></div>`;
  const moreHtml = () => { const m = S.more || 'act', d = D(), a = S.adm || {};
    const sub = head(L('more')) + seg([d.me.act ? 'act' : null, d.me.sa ? 'arch' : null, d.me.sa ? 'set' : null].filter(Boolean).map((k) => [`data-more="${k}"`, L(k), m === k]));
    if (m === 'arch') return sub + archHtml();
    if (m === 'set') { const lv = ['Super Admin', 'Admin', 'Manager', 'Employee', 'Viewer'], lists = {};
      (a.lists || []).forEach((x) => { (lists[x.list] = lists[x.list] || []).push(x); });
      const dv = S.drv || {};
      const drvCard = `<section class="lk-card"><h3>${esc(L('drv'))}</h3>
        <div class="lk-tags">${statusChip(`${L('waitingN')} ${fmtNum(dv.waiting || 0)}`, dv.waiting ? 'amber' : '')}${statusChip(`${L('copiedN')} ${fmtNum(dv.copied || 0)}`, 'green')}${dv.failed ? statusChip(`${L('failedN')} ${fmtNum(dv.failed)}`, 'red') : ''}</div>
        ${dv.last_err ? `<div class="lk-warn bad">${esc(dv.last_err)}</div>` : ''}
        ${(dv.keys || []).map((k) => row({ t: esc(k.status === 'Active' ? L('drvOn') : L('drvAsk')), chip: statusChip(k.status, k.status === 'Active' ? 'green' : 'amber'),
          s: dots(esc(k.script || ''), k.at ? esc(fmtDate(k.at)) : '', k.seen ? esc(fmtDate(k.seen)) : ''),
          act: k.status === 'Pending' ? `<button class="lk-act" data-dk-ok="${esc(k.id)}">${esc(L('approve2'))}</button>` : k.status === 'Active' ? `<button class="lk-act" data-dk-off="${esc(k.id)}">${esc(L('off'))}</button>` : '' })).join('') || `<div class="muted">${esc(L('drvNone'))}</div>`}
        ${dv.failed ? `<button class="lk-back" data-dk-retry>${esc(L('retry'))}</button>` : ''}</section>`;
      return sub + drvCard + `<div class="muted">${esc(L('g'))}</div>
        <section class="lk-card"><h3>${esc(L('set'))}</h3><div>${(a.settings || []).map((x) => kv(esc(x.k), esc(String(x.v == null ? '—' : x.v).slice(0, 160)))).join('')}</div></section>
        <section class="lk-card"><h3>${esc(L('lists'))}</h3>${Object.keys(lists).map((k) => `<div class="lk-field">${esc(k)}<div class="lk-tags">${lists[k].map((x) => statusChip(x.v, x.on ? 'green' : '')).join('')}</div></div>`).join('')}</section>
        <section class="lk-card"><h3>${esc(L('powers'))}</h3><div class="scroll-x"><table class="lk-tbl"><tr><th></th>${lv.map((l) => `<th>${esc(l)}</th>`).join('')}</tr>
          ${(a.powers || []).filter((x) => x.p !== 'WORK').map((x) => `<tr><td>${esc(x.p.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()))}</td>${lv.map((l) => `<td>${/^y/i.test((x.by || {})[l] || '') ? '✓' : '·'}</td>`).join('')}</tr>`).join('')}</table></div></section>
        <section class="lk-card"><h3>${esc(L('people'))}</h3><div>${(a.people || []).map((x) => kv(`<b>${esc(x.u)}</b>`, esc(x.l))).join('')}</div></section>`; }
    return sub + `<label class="lk-search">${icon('search', 18)}<input id="actq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.actq || '')}"></label>
      <div class="lk-list">${(S.act || []).map((x) => row({ t: esc(x.what || ''), chip: x.test ? statusChip(L('test'), 'amber') : '',
        s: dots(esc(x.who || ''), esc(x.detail || ''), x.at ? esc(fmtDate(x.at)) : '') })).join('') || empty(L('eAct'))}</div>`; };
  const loadMore = async () => { const m = S.more || (D().me.act ? 'act' : 'arch'); S.more = m;
    try { if (m === 'arch') return loadArch(); if (m === 'set') { const [a, dv] = await Promise.all([rpc('ruh_photo_admin', {}), rpc('ruh_photo_drive', { p: {} }).catch(() => null)]); S.adm = a; S.drv = dv; } else S.act = await rpc('ruh_photo_activity', { p_q: S.actq || '' }); }
    catch (e) { toast(String(e.message || e), true); } if (S.tab === 'more' && !S.w) draw(); };
  const archHtml = () => { const a = S.arch || {};
    return `${search('aq', a.q, L('search'), true)}
      <div class="lk-list">${(a.rows || []).map((x) => row({ pic: img(x), t: esc(x.d), chip: statusChip(x.why || L('arch'), ''),
        s: dots(esc(kindName(x.kind)), esc(x.c || L('all')), esc(x.by || ''), x.when ? esc(fmtDate(x.when)) : ''),
        act: /^AI /.test(x.kind) ? '' : `<button class="lk-act" data-restore="${esc(x.id)}">${esc(L('restore'))}</button>` })).join('') || empty(L('eArch'))}</div>
      ${(a.pairs || []).length ? `<section class="lk-card"><h3>${esc(L('pairs'))}</h3><div class="lk-list">${a.pairs.map((x) => row({ pic: `<img class="lk-pic" src="${esc(x.ua)}" alt=""><span class="lk-to">=</span><img class="lk-pic" src="${esc(x.ub)}" alt="">`, t: `${esc(x.a)} = ${esc(x.b)}` })).join('')}</div></section>` : ''}`; };
  const loadArch = async () => { const q = (S.arch && S.arch.q) || '';
    try { const [rows, pairs] = await Promise.all([rpc('ruh_photo_archived', { p_q: q }), S.arch && S.arch.pairs ? S.arch.pairs : rpc('ruh_photo_pairs', {})]);
      S.arch = { q, rows, pairs }; } catch (e) { toast(String(e.message || e), true); } if (S.tab === 'more' && !S.w) draw(); };
  const draw = () => {
    const d = D();
    const mainH = !S.d ? skel : S.w ? (S.w.isEdit ? editHtml() : wizHtml()) : S.tab === 'photos' ? photosHtml() : S.tab === 'req' ? reqHtml() : S.tab === 'ai' ? aiHtml() : S.tab === 'more' ? moreHtml() : todoHtml();
    const midGap = (h) => { if (!mainH.includes('lk-mid')) return h; let at = -1; for (let i = 0; i < 3; i++) at = h.indexOf('<button data-tab=', at + 1); return at > 0 ? h.slice(0, at) + `<span class="lk-gap" data-upgap aria-hidden="true">${esc(L('up'))}</span>` + h.slice(at) : h; };
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'pho' }) +
      midGap(navHtml([{ key: 'todo', name: L('todoNav'), ic: 'camera', n: d.todo.length }, { key: 'photos', name: L('photos'), ic: 'file' },
        d.me.admin || d.requests.length ? { key: 'req', name: L('req'), ic: 'check', n: d.requests.filter((r) => r.can).length } : null,
        d.me.ai ? { key: 'ai', name: L('ai'), ic: 'camera' } : null, d.me.sa || d.me.act ? { key: 'more', name: L('more'), ic: 'list' } : null].filter(Boolean), S.tab)) +
      `<style>${CSS}</style><main class="rh-enter ag lk">${mainH}</main>`;
    { const g = root.querySelector('[data-upgap]'); if (g) g.onclick = () => { const b = root.querySelector('.lk-mid[data-new]'); if (b) b.click(); }; }
    setTitle('Photo Upload', S.w ? 'Upload' : S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    const after = async (r) => { if (r && r.ok) { toast(r.msg || L('save')); await load(); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#pho', () => goHome());
    on('[data-rs]', async (b) => { S.rs = b.dataset.rs; S.hist = null; draw(); if (S.rs !== 'Waiting') { try { S.hist = await rpc('ruh_photo_history', { p_status: S.rs, p_real: viewReal() }); } catch (e) { toast(String(e.message || e), true); S.hist = []; } if (S.tab === 'req' && !S.w) draw(); } });
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.w = null; S.q = ''; draw(); if (S.tab === 'more') loadMore(); });
    on('[data-dk-ok]', async (b) => { if (await sure()) { const r = await save('ruh_photo_drive', { p: { do: 'approve', id: b.dataset.dkOk } }, b); if (r && r.ok) { S.drv = r; draw(); } } });
    on('[data-dk-off]', async (b) => { if (await sure()) { const r = await save('ruh_photo_drive', { p: { do: 'off', id: b.dataset.dkOff } }, b); if (r && r.ok) { S.drv = r; draw(); } } });
    on('[data-dk-retry]', async (b) => { const r = await save('ruh_photo_drive', { p: { do: 'retry' } }, b); if (r && r.ok) { S.drv = r; draw(); } });
    on('[data-more]', (b) => { S.more = b.dataset.more; draw(); loadMore(); });
    const actq = root.querySelector('#actq'); if (actq) actq.onchange = () => { S.actq = actq.value.trim(); loadMore(); };
    on('[data-who]', (b) => { S.who = b.dataset.who; draw(); });
    on('[data-new]', () => { S.w = {}; draw(); });
    on('[data-snap]', (b) => { S.w = { kind: 'Finish Goods', d: b.dataset.snap, todo: true }; draw(); });
    on('[data-nextd]', () => { const w = S.w; if (w.todo) { S.w = null; S.tab = 'todo'; } else S.w = { kind: w.kind }; draw(); });
    on('[data-pickd]', (b) => { S.w.d = b.dataset.pickd; draw(); });
    // design no. box: the design's photo, matching design numbers and "new design" while typing; letter keys for 2204A etc.
    const wd = root.querySelector('#wd'), sug = root.querySelector('[data-sug]');
    const hint = () => { if (!wd || !sug) return; const v = clean(wd.value); S.w.dv = v; const k = known(), ref = v && refPic(v);
      const m = v ? [...k].filter((x) => x !== v && x.startsWith(v)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).slice(0, 8) : [];
      sug.innerHTML = `${ref ? row({ pic: img(ref), t: esc(v), s: esc(kindName(ref.kind)) }) : ''}${m.length ? `<div class="lk-tags">${m.map((d) => `<button class="lk-pill" data-pickd="${esc(d)}">${esc(d)}</button>`).join('')}</div>` : ''}
        ${v.length >= 3 && k.size && !k.has(v) ? `<div class="lk-warn">${esc(L('newD'))}</div>` : ''}`;
      sug.querySelectorAll('[data-pickd]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); S.w.d = b.dataset.pickd; draw(); }); };
    if (wd) { wd.oninput = hint; wd.onkeydown = (e) => { if (e.key === 'Enter') { const n = root.querySelector('[data-wd]'); if (n) n.click(); } }; hint(); }
    on('[data-key]', (b) => { if (!wd) return; wd.value = clean(wd.value) + b.dataset.key; hint(); wd.focus(); });
    on('[data-back]', () => { S.w = null; draw(); });
    on('[data-kind]', (b) => { S.w.kind = b.dataset.kind; draw(); });
    on('[data-wd]', () => { const v = clean((root.querySelector('#wd') || {}).value); if (!/^R?\d{2,6}[A-Z]{0,2}$/.test(v)) { toast(L('needD'), true); return; } S.w.d = v; draw(); });
    on('[data-col]', (b) => { S.w.c = b.dataset.col; draw(); });
    on('[data-stage]', (b) => { S.w.c = ''; S.w.stage = b.dataset.stage; draw(); });
    on('[data-cam]', async (b) => {
      const cut = await shoot(b.dataset.cam === '1'); if (!cut) return;
      const th = await thumbAndHash(cut);
      S.w.raw = cut; S.w.photo = await stampDesign(cut, S.w.d, S.w.c); S.w.thumb = th.thumb; S.w.hash = th.hash; S.w.same = ''; S.w.path = ''; draw();
    });
    const warned = (w, r) => { if (r && ((r.same && !w.same) || (r.nodesign && !w.nod))) { if (r.same) w.same = r.same; if (r.nodesign) w.nod = r.nodesign; draw();
      const sb = root.querySelector('[data-wsave],[data-esave]'); if (sb) { sb.disabled = true; setTimeout(() => { sb.disabled = false; }, 700); } return true; } return false; };
    const held = (w) => w.busy;
    on('[data-wsave]', async (b) => {
      const w = S.w; if (held(w)) return; w.busy = true;
      const r = await send({ kind: w.kind, design: w.d, colour: w.c || '', stage: w.stage || '', photo: w.photo, clean: w.raw, thumb: w.thumb, hash: w.hash, force: !!w.same, force_new: !!w.nod }, w, b).finally(() => { w.busy = false; }); if (!r) return;
      if (warned(w, r)) return;
      if (r.ok) { remember(w.d); S.w = { done: true, kind: w.kind, d: w.d, c: w.c || w.stage || '', todo: w.todo, msg: r.waiting ? L('sent') : L('saved') }; draw(); load(); }
      else await after(r);
    });
    on('[data-ok]', async (b) => { await after(await save('ruh_photo_decide', { p: { id: b.dataset.ok, do: 'approve' } }, b)); draw(); });
    on('[data-no]', async (b) => { if (await sure()) { await after(await save('ruh_photo_decide', { p: { id: b.dataset.no, do: 'reject' } }, b)); draw(); } });
    on('[data-redo]', async (b) => { const note = (window.prompt(L('why')) || '').trim(); if (note.length < 3) return;   // Google: Redo needs a note
      await after(await save('ruh_photo_decide', { p: { id: b.dataset.redo, do: 'redo', note } }, b)); draw(); });
    on('[data-wd-req]', async (b) => { if (await sure()) { await after(await save('ruh_photo_decide', { p: { id: b.dataset.wdReq, do: 'withdraw' } }, b)); draw(); } });
    on('[data-ty]', (b) => { S.ty = b.dataset.ty; S.lim = 80; draw(); });
    on('[data-lim]', () => { S.lim = (S.lim || 80) + 120; draw(); });
    on('[data-pin]', (b) => { const id = b.dataset.pin, l = pins(), n = l.includes(id) ? l.filter((x) => x !== id) : [id, ...l].slice(0, 200);
      LS.put('ruh.photo.pins', n); draw(); save('ruh_photo_pins', { p: { ids: n } }).catch(() => {}); });   // Google: pins belong to the person (every phone)
    on('[data-samed]', (b) => { const x = D().photos.find((p) => String(p.id) === b.dataset.samed); if (x) { S.w = { kind: x.kind, d: x.d, c: x.c || '', stage: x.stage || '' }; draw(); } });
    const ps = root.querySelector('#psort'); if (ps) ps.onchange = () => { LS.put('ruh.photo.sort', ps.value); draw(); };
    on('[data-restore]', async (b) => { if (await sure()) { if (await after(await save('ruh_photo_restore', { p: { id: b.dataset.restore } }, b))) loadArch(); } });
    const aq = root.querySelector('#aq'); if (aq) aq.onchange = () => { S.arch = { ...(S.arch || {}), q: aq.value.trim() }; loadArch(); };
    // Edit = re-crop the saved photo; it replaces the old one after approval (Super Admin: at once)
    on('[data-edit]', async (b) => { const x = D().photos.find((p) => String(p.id) === b.dataset.edit); if (!x) return;
      const cu = x.path ? await signedUrl('photos', x.path.replace(/\.jpg$/i, '_clean.jpg')).catch(() => '') : '';   // Google: re-crop from the unlabelled copy
      let f = cu ? { src: cu } : await full(x.id);
      let src = ''; try { let res = await fetch(f.src, { mode: 'cors' }); if (!res.ok && cu) { f = await full(x.id); res = await fetch(f.src, { mode: 'cors' }); } const blob = await res.blob(); src = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(blob); }); } catch { src = ''; }
      if (!src) { toast(L('noEdit'), true); return; }
      const cut = await cropPhoto(src); if (!cut) return; const th = await thumbAndHash(cut);
      S.w = { isEdit: true, from: x, kind: x.kind, d: x.d, c: x.c || '', stage: x.stage || '', raw: cut, thumb: th.thumb, hash: th.hash, photo: await stampDesign(cut, x.d, x.c) }; draw(); });
    const restamp = async () => { S.w.path = ''; S.w.photo = await stampDesign(S.w.raw, S.w.d, S.w.kind === 'Finish Goods' ? S.w.c : ''); S.w.same = ''; draw(); };
    on('[data-ek]', (b) => { S.w.kind = b.dataset.ek; if (S.w.kind !== 'Finish Goods') S.w.c = ''; restamp(); });
    on('[data-ec]', (b) => { S.w.c = b.dataset.ec; restamp(); });
    const ed = root.querySelector('#ed'); if (ed) ed.onchange = () => { const v = ed.value.trim().toUpperCase().replace(/^RUH[\s\-_.]*/, ''); if (v) { S.w.d = v; S.w.c = ''; S.w.nod = ''; restamp(); } };
    on('[data-esave]', async (b) => { const w = S.w, x = w.from; if (held(w)) return;
      if (!D().me.sa && !w.reason) { w.reason = await pickOne(L('why'), REASONS.map((k) => L(k))); if (!w.reason) return; }
      w.busy = true;
      const r = await send({ reason: w.reason || '', clean: w.raw, kind: w.kind, design: w.d, colour: w.kind === 'Finish Goods' ? w.c : '', stage: w.stage, photo: w.photo, thumb: w.thumb, hash: w.hash,
        force: !!w.same, force_new: !!w.nod, edit: x.test ? x.id : '', edit_real: x.test ? '' : x.id }, w, b).finally(() => { w.busy = false; }); if (!r) return;
      if (warned(w, r)) return;
      if (await after(r)) { S.w = null; draw(); } });
    on('[data-up]', async (b) => { await after(await save('ruh_photo_decide', { p: { id: b.dataset.up, do: 'up' } }, b)); draw(); });
    const REASONS = ['r1', 'r2', 'r3', 'r4', 'r5'];
    on('[data-rm]', async (b) => { const why = await pickOne(L('why'), REASONS.map((k) => L(k))); if (!why) return;   // Google: a reason is a must
      await after(await save('ruh_photo_save', { p: { remove: b.dataset.rm, reason: why } }, b)); draw(); });
    on('[data-aip]', async (b) => { const k = b.dataset.aip, t = (root.querySelector('#aip-' + k) || {}).value || '';
      const r = await save('ruh_photo_prompt', { p: { kind: k, text: t } }, b); if (r && r.ok) { toast(L('save')); await load(); } else toast((r && r.msg) || 'Error', true); });
    on('[data-aik]', (b) => { const k = b.dataset.aik; S.ai.both = k === 'Both'; S.ai.kind = k === 'Both' ? 'AI Clean' : k; S.ai.photo = ''; draw(); });
    const aiPick = (d) => { S.ai.d = d; S.ai.c = ''; draw(); };
    const wireGrid = () => root.querySelectorAll('[data-aipick]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); aiPick(b.dataset.aipick); });
    wireGrid();
    const aid = root.querySelector('#aid'); if (aid) aid.oninput = () => { const g = root.querySelector('[data-aigrid]'); if (g) { g.innerHTML = aiGrid(clean(aid.value)); wireGrid(); } };
    if (aid) aid.onchange = () => { S.ai.d = aid.value.trim().toUpperCase().replace(/^RUH[\s\-_.]*/, ''); S.ai.c = ''; draw(); };
    on('[data-aic]', (b) => { S.ai.c = b.dataset.aic; draw(); });
    on('[data-aicopy]', async () => { try { await navigator.clipboard.writeText(live(S.ai.kind, S.ai.d, S.ai.c)); toast(L('copied')); } catch { toast(live(S.ai.kind, S.ai.d, S.ai.c)); } });
    on('[data-aiup]', async () => { const raw = await pickPhoto(false); if (!raw) return; const cut = await cropPhoto(raw); if (!cut) return;   // "Full" = Google (whole outfit), then the 4:5 frame
      const fr = await aiFrame(cut, S.ai.d, S.ai.kind === 'AI Clean' ? S.ai.c : ''); const th = await thumbAndHash(fr); S.ai.photo = fr; S.ai.thumb = th.thumb; S.ai.hash = th.hash; S.ai.path = ''; draw(); });
    on('[data-aisave]', async (b) => { const a = S.ai;
      if (a.busy) return; a.busy = true;
      const r = await send({ kind: a.kind, design: a.d, colour: a.kind === 'AI Clean' ? a.c : '', photo: a.photo, thumb: a.thumb, hash: a.hash, force: true }, a, b).finally(() => { a.busy = false; }); if (!r) return;
      if (await after(r)) { if (a.both && a.kind === 'AI Clean') { S.ai = { ...a, kind: 'AI Model', photo: '', path: '', busy: false }; draw(); } else { S.ai = null; S.tab = 'photos'; draw(); } } });
    const full = async (id) => { const x = D().photos.find((p) => String(p.id) === id) || D().requests.find((p) => String(p.id) === id) || {};
      if (x.url) return { src: x.url, name: fname(x) };
      if (x.path) return { src: (await signedUrl('photos', x.path)) || x.thumb, name: fname(x) };
      const g = await rpc('ruh_photo_get', { p_id: id }); return { src: g && g.photo, name: fname(x) }; };
    on('[data-view]', async (b) => { const f = await full(b.dataset.view); lightbox(f.src); });
    const logIt = (k, id) => { const x = D().photos.find((p) => String(p.id) === id) || {}; save('ruh_photo_log', { p: { do: k, id, kind: x.kind || '', d: x.d || '', c: x.c || '' } }).catch(() => {}); };
    on('[data-dl]', async (b) => { logIt('download', b.dataset.dl); const f = await full(b.dataset.dl); const a = document.createElement('a'); a.href = f.src; a.download = f.name; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); });
    on('[data-share]', async (b) => { logIt('share', b.dataset.share); const f = await full(b.dataset.share);
      try { const blob = await (await fetch(f.src)).blob(); const file = new File([blob], f.name, { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Ruh ' + f.name }); else window.open(f.src, '_blank', 'noopener');
      } catch { window.open(f.src, '_blank', 'noopener'); } });
    const pq = root.querySelector('#pq');
    if (pq) pq.oninput = () => { S.q = pq.value; const tmp = document.createElement('div'); tmp.innerHTML = S.tab === 'photos' ? photosHtml() : todoHtml();
      root.querySelector('[data-plist]').replaceWith(tmp.querySelector('[data-plist]')); };
    wireDash(root, (go) => { S.tab = go === 'req' ? 'req' : 'todo'; draw(); });
  };
  const load = async () => {
    // smart refresh: send the last stamp (only when the server gave one); "same" = nothing changed, keep the screen as it is
    try { const r = await (S.d && S.d.v && S.d.real === viewReal() ? rpc('ruh_photo_home_v', { p_real: viewReal(), p_v: S.d.v }) : rpc('ruh_photo_home', { p_real: viewReal() }));
      if (r && r.same) return; S.d = { ...r, real: viewReal() }; LS.put('ruh.photo', S.d); } catch (e) { if (!S.d) toast(String(e.message || e), true); }
    if (!S.w && !root.querySelector('details.rmenu[open]') && !document.querySelector('.rh-sheet') && (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) draw();
  };
  rpc('ruh_photo_pins', {}).then((r) => { if (r && Array.isArray(r.ids)) { LS.put('ruh.photo.pins', r.ids); if (S.tab === 'photos' && !S.w) draw(); } }).catch(() => {});
  draw(); load().then(async () => { if (D().me.sa) { try { S.chk = await rpc('ruh_photo_checks', {}); if (!S.w && S.tab === 'todo') draw(); } catch { /* checks are extra */ } } });
  const timer = setInterval(() => { if (!root.querySelector('#pho')) return clearInterval(timer); if (!S.w) load(); }, 20000);
}
