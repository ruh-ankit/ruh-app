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
    h1: 'One photo per design and colour. A new photo replaces the old one after approval.' },
  hi: { title: 'फोटो अपलोड', todo: 'अभी फोटो नहीं', todoNav: 'फोटो नहीं', up: 'अपलोड', photos: 'फोटो', req: 'रिक्वेस्ट', fg: 'फ़िनिश गुड्स', prod: 'प्रोडक्शन',
    design: 'डिज़ाइन नं.', colour: 'रंग', all: 'सभी रंग', stage: 'स्टेज', camera: 'कैमरा', gallery: 'गैलरी', save: 'सेव', next: 'आगे',
    back: 'वापस', mine: 'मेरी', everyone: 'सबकी', download: 'डाउनलोड', share: 'शेयर', remove: 'हटाएँ', approve: 'मंज़ूर', reject: 'मना',
    up2: 'सुपर एडमिन को भेजें', waiting: 'रुका', none: 'कुछ नहीं', eFind: 'कोई डिज़ाइन नहीं मिला। दूसरा नंबर डालें।', eTodo: 'स्टॉक के हर डिज़ाइन की फोटो है।', ePh: 'अभी कोई फोटो नहीं। अपलोड दबाएँ।', eReq: 'कोई रिक्वेस्ट बाकी नहीं। सब पूरा।', eAct: 'अभी कोई काम नहीं।', eArch: 'कुछ आर्काइव नहीं।', pcs: 'पीस', search: 'डिज़ाइन खोजें', same: 'यही फोटो पहले से', saveAnyway: 'फिर भी सेव',
    test: 'टेस्ट', removeAsk: 'हटाने की रिक्वेस्ट', step: 'कदम', inStock: 'स्टॉक में', ai: 'AI फोटो', clean: 'साफ़', model: 'मॉडल', copy: 'निर्देश कॉपी', copied: 'कॉपी हुआ', gemini: 'Gemini खोलें', aiUp: 'नतीजा अपलोड',
    edit: 'बदलें', redo: 'फिर से', secret: 'सेल्स से छुपा', needD: 'डिज़ाइन नंबर लिखें', noD: 'डिज़ाइन नहीं मिला', upFail: 'फोटो अपलोड नहीं हुई। फिर से करें।', arch: 'पुरानी', restore: 'वापस लाएँ', pairs: 'दो डिज़ाइन पर एक फोटो', old: 'अभी', neu: 'नई',
    noEdit: 'यह फोटो नहीं खुली। नई फोटो लें।', more: 'और', drv: 'Google Drive कॉपी', drvAsk: 'Google स्क्रिप्ट जुड़ना चाहती है', drvOn: 'जुड़ा है', approve2: 'मंज़ूर', off: 'बंद करें', waitingN: 'बाकी', copiedN: 'कॉपी हुई', failedN: 'नहीं हुई', retry: 'फिर कोशिश', inDrive: 'Drive ✓', notDrive: 'अभी Drive में नहीं', drvNone: 'अभी कोई Google स्क्रिप्ट नहीं जुड़ी।', act: 'काम का हिसाब', set: 'सेटिंग', lists: 'लिस्ट', powers: 'अधिकार', people: 'लोग', g: 'साथ-साथ चलने के समय ये Google में बदलें।', yes: 'हाँ', no: 'नहीं',
    h1: 'हर डिज़ाइन और रंग की एक फोटो। नई फोटो मंज़ूरी के बाद पुरानी की जगह लेती है।' },
  bn: { title: 'ছবি আপলোড', todo: 'এখনও ছবি নেই', todoNav: 'ছবি নেই', up: 'আপলোড', photos: 'ছবি', req: 'অনুরোধ', fg: 'ফিনিশ গুডস', prod: 'প্রোডাকশন',
    design: 'ডিজাইন নং', colour: 'রং', all: 'সব রং', stage: 'ধাপ', camera: 'ক্যামেরা', gallery: 'গ্যালারি', save: 'সেভ', next: 'পরের',
    back: 'ফিরে যান', mine: 'আমার', everyone: 'সবার', download: 'ডাউনলোড', share: 'শেয়ার', remove: 'সরান', approve: 'মঞ্জুর', reject: 'না',
    up2: 'সুপার অ্যাডমিনকে পাঠান', waiting: 'অপেক্ষা', none: 'কিছু নেই', eFind: 'কোনো ডিজাইন মেলেনি। অন্য নম্বর দিন।', eTodo: 'স্টকের সব ডিজাইনের ছবি আছে।', ePh: 'এখনও কোনো ছবি নেই। আপলোড চাপুন।', eReq: 'কোনো রিকোয়েস্ট বাকি নেই। সব শেষ।', eAct: 'এখনও কোনো কাজ নেই।', eArch: 'কিছু আর্কাইভ নেই।', pcs: 'পিস', search: 'ডিজাইন খুঁজুন', same: 'একই ছবি আগে থেকে', saveAnyway: 'তবুও সেভ',
    test: 'টেস্ট', removeAsk: 'সরানোর অনুরোধ', step: 'ধাপ', inStock: 'স্টকে', ai: 'AI ছবি', clean: 'পরিষ্কার', model: 'মডেল', copy: 'নির্দেশ কপি', copied: 'কপি হয়েছে', gemini: 'Gemini খুলুন', aiUp: 'ফল আপলোড',
    edit: 'বদলান', redo: 'আবার', secret: 'সেলস থেকে লুকানো', needD: 'ডিজাইন নম্বর লিখুন', noD: 'ডিজাইন পাওয়া যায়নি', upFail: 'ছবি আপলোড হয়নি। আবার করুন।', arch: 'পুরনো', restore: 'ফেরান', pairs: 'দুই ডিজাইনে একই ছবি', old: 'এখন', neu: 'নতুন',
    noEdit: 'ছবিটা খোলা গেল না। নতুন ছবি তুলুন।', more: 'আরও', drv: 'Google Drive কপি', drvAsk: 'Google স্ক্রিপ্ট যুক্ত হতে চায়', drvOn: 'যুক্ত আছে', approve2: 'মঞ্জুর', off: 'বন্ধ করুন', waitingN: 'বাকি', copiedN: 'কপি হয়েছে', failedN: 'হয়নি', retry: 'আবার চেষ্টা', inDrive: 'Drive ✓', notDrive: 'এখনও Drive-এ নেই', drvNone: 'এখনও কোনো Google স্ক্রিপ্ট যুক্ত হয়নি।', act: 'কাজের হিসাব', set: 'সেটিং', lists: 'তালিকা', powers: 'অধিকার', people: 'লোক', g: 'একসাথে চলার সময় এগুলো Google-এ বদলান।', yes: 'হ্যাঁ', no: 'না',
    h1: 'প্রতি ডিজাইন ও রঙে একটি ছবি। অনুমোদনের পর নতুন ছবি পুরনোটির জায়গা নেয়।' },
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
 body:has(.rp-float) .lk-cta{left:112px}main.lk:has(.lk-cta){padding-bottom:150px!important}}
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
.lk-chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
.lk-chips button{min-height:48px;border-radius:12px;background:var(--gold-soft);color:var(--ink);font-size:15px;padding:0 10px}
.lk-chips button.on{background:var(--maroon);color:#fff}
.lk-prev{max-width:100%;max-height:50vh;border-radius:12px;justify-self:center;display:block}
.lk-tags{display:flex;gap:6px;flex-wrap:wrap}
.lk-field{display:grid;gap:6px;font-size:13px;color:var(--mute)}.lk-field input{text-align:left;font-size:16px;color:var(--ink)}
.lk-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.lk-pair button,.lk-pair a{min-height:48px;background:var(--card);box-shadow:0 0 0 1px var(--sand);color:var(--ink);border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;font-size:14px}
.lk-pair button.btn-main{background:var(--maroon);color:#fff;box-shadow:none}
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
      if (!up.ok) throw new Error(up.msg || 'Upload failed'); w.path = up.path; }
    const { photo, ...rest } = o; return { ...rest, path: w.path }; };
  // one save: upload first when real saves are on; if the server says "upload first" (switch turned on since this screen loaded),
  // upload and send the same save again once. An upload error is shown with its reason.
  const send = async (o, w, b) => {
    let real = !!D().me.real;
    for (let i = 0; i < 2; i++) {
      let p = o;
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
  const upBtn = (cls) => D().me.can_up ? `<button class="btn-main ${cls}" data-new>${icon('plus', 18)}<span>${esc(L('up'))}</span></button>` : '';

  const todoHtml = () => {
    const t = D().todo, q = S.q.trim().toUpperCase();
    const list = t.filter((x) => !q || String(x.d).includes(q)).slice(0, 80);
    return `${head(L('todo'), t.length, t.length ? upBtn('lk-cta') : '')}
      ${t.length ? search('pq', S.q, L('search'), true) : ''}
      <div class="lk-list" data-plist>${list.map((x) => row({ btn: D().me.can_up ? `data-snap="${esc(x.d)}"` : '', pic: `<span class="lk-pic">${icon('camera', 20)}</span>`, t: esc(x.d),
        s: dots(`${esc(L('inStock'))} ${fmtNum(x.qty)} ${esc(Number(x.qty) === 1 && (document.documentElement.lang || 'en') === 'en' ? 'pc' : L('pcs'))}`, esc((x.cols || []).join(', ')), x.last ? esc(fmtDate(x.last)) : ''),
        act: D().me.can_up ? `<span class="lk-pill">${icon('camera', 16)}<span>${esc(L('up'))}</span></span>` : '' })).join('')
        || (t.length ? empty(L('eFind')) : empty(L('eTodo')))}</div>${howTo(esc(L('h1')))}`;
  };
  // one chip per row (the one that needs action first); the rest goes in the grey line
  const chipOf = (x) => x.status === 'Redo' ? ['redo', 'red'] : x.status === 'Waiting' ? ['waiting', 'amber'] : isSecret(x.d) ? ['secret', ''] : x.test ? ['test', 'amber'] : null;
  const photosHtml = () => {
    const all = D().photos.filter((x) => S.who === 'everyone' || x.mine);
    const list = all.filter((x) => !S.q || String(x.d).toUpperCase().includes(S.q.trim().toUpperCase())).slice(0, 80);
    return `${head(L('photos'), all.length, all.length ? upBtn('lk-cta') : '')}
      ${seg(['mine', 'everyone'].map((k) => [`data-who="${k}"`, L(k), S.who === k]))}
      ${all.length ? search('pq', S.q, L('search'), true) : ''}
      <div class="lk-list" data-plist>${list.map((x) => { const c = chipOf(x);
        return row({ pic: img(x), t: esc(x.d), chip: c ? statusChip(L(c[0]), c[1]) : '',
          s: dots(esc(kindName(x.kind)), esc(x.c || x.stage || ''), esc(x.by || ''), x.at ? esc(fmtDate(x.at)) : '', x.status === 'Redo' ? esc(x.note || '') : '',
            c && c[0] !== 'secret' && isSecret(x.d) ? esc(L('secret')) : '', c && c[0] !== 'test' && x.test ? esc(L('test')) : '',
            x.drive === true ? esc(L('inDrive')) : x.drive === false ? esc(L('notDrive')) : ''),
          menu: menu('p' + x.id, [{ label: L('download'), attr: `data-dl="${esc(x.id)}"` }, { label: L('share'), attr: `data-share="${esc(x.id)}"` },
            x.status === 'Active' && D().me.can_up && /^(Finish Goods|Production)$/.test(x.kind) ? { label: L('edit'), attr: `data-edit="${esc(x.id)}"` } : null,
            !x.po && (x.test || D().me.real) && x.status === 'Active' && D().me.can_up ? { label: D().me.sa ? L('remove') : L('removeAsk'), attr: `data-rm="${esc(x.id)}"`, bad: true } : null]) }); }).join('')
        || (all.length ? empty(L('eFind')) : empty(L('ePh'), upBtn('lk-btn')))}</div>`;
  };
  const was = (r) => r.old ? `<img class="lk-pic lk-old ph-th" src="${esc(r.old)}" alt="${esc(L('old'))}" title="${esc(L('old'))}" loading="lazy"><span class="lk-to">→</span>` : '';
  const reqHtml = () => `${head(L('req'), D().requests.length)}<div class="lk-list">${D().requests.map((r) => row({ pic: was(r) + img(r), t: esc(r.d),
    chip: statusChip(r.remove ? L('remove') : L('waiting'), r.remove ? 'red' : 'amber'),
    s: dots(esc(kindName(r.kind)), esc(r.c || L('all')), esc(r.by || ''), esc(r.level || ''), esc(r.reason || ''), isSecret(r.d) ? esc(L('secret')) : ''),
    act: r.can ? `<button class="lk-act" data-ok="${esc(r.id)}">${esc(L('approve'))}</button>` : '',
    menu: r.can ? menu('r' + r.id, [!r.remove ? { label: L('redo'), attr: `data-redo="${esc(r.id)}"` } : null, { label: L('reject'), attr: `data-no="${esc(r.id)}"`, bad: true }, !D().me.sa ? { label: L('up2'), attr: `data-up="${esc(r.id)}"` } : null]) : '' })).join('')
    || empty(L('eReq'))}</div>`;
  // the wizard: 1 type → 2 design no. → 3 colour / stage → 4 photo → 5 crop (shared) → save
  const wizHtml = () => {
    const w = S.w, cols = (D().colours[w.d] || []).filter(Boolean);
    if (w.kind === 'Finish Goods' && w.d && w.c === undefined && cols.length <= 1) w.c = cols[0] || '';
    const step = !w.kind ? 1 : !w.d ? 2 : w.c === undefined ? 3 : 4;
    const tags = [w.kind ? kindName(w.kind) : '', w.d || '', step === 4 ? (w.c || w.stage || L('all')) : ''].filter(Boolean);
    return `<button class="lk-back" data-back>← ${esc(L('back'))}</button>
      <div class="lk-head"><h1>${esc(L('up'))}<small>${esc(L('step'))} ${step}/4</small></h1></div>
      <div class="lk-steps">${[1, 2, 3, 4].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>
      <section class="lk-card">${tags.length ? `<div class="lk-tags">${tags.map((t) => statusChip(t)).join('')}</div>` : ''}
      ${step === 1 ? `<div class="lk-choice">${D().me.up_fg !== false ? `<button data-kind="Finish Goods">${icon('box', 30)}<span>${esc(L('fg'))}</span></button>` : ''}${D().me.up_pr !== false ? `<button data-kind="Production">${icon('scissors', 30)}<span>${esc(L('prod'))}</span></button>` : ''}</div>` : ''}
      ${step === 2 ? `<label class="lk-field">${esc(L('design'))}<input id="wd" inputmode="numeric" maxlength="10" autofocus></label><button class="btn-main big lk-wide" data-wd>${esc(L('next'))}</button>` : ''}
      ${step === 3 ? (w.kind === 'Production'
        ? `<div class="lk-field">${esc(L('stage'))}</div><div class="lk-chips">${D().stages.map((s) => `<button data-stage="${esc(s)}">${esc(s)}</button>`).join('')}</div>`
        : `<div class="lk-field">${esc(L('colour'))}</div><div class="lk-chips"><button data-col="">${esc(L('all'))}</button>${cols.map((c) => `<button data-col="${esc(c)}">${esc(c)}</button>`).join('')}</div>`) : ''}
      ${step === 4 ? `${w.photo ? `<img class="lk-prev" src="${esc(w.photo)}" alt="">` : ''}
        <div class="lk-pair"><button class="${w.photo ? '' : 'btn-main'}" data-cam="1">${icon('camera', 18)}<span>${esc(L('camera'))}</span></button><button data-cam="0">${icon('file', 18)}<span>${esc(L('gallery'))}</span></button></div>
        ${w.same ? `<div class="lk-warn bad">${esc(L('same'))} ${esc(w.same)}</div>` : ''}${w.nod ? `<div class="lk-warn bad">${esc(L('noD'))}: ${esc(w.nod)}</div>` : ''}
        ${w.photo ? `<button class="btn-main big lk-cta" data-wsave>${esc(w.same || w.nod ? L('saveAnyway') : L('save'))}</button>` : ''}` : ''}</section>`;
  };

  const live = (k, d, c) => { const t = (D().prompts || {})[k === 'AI Clean' ? 'AI Prompt Clean' : 'AI Prompt Model']; return t ? `${t} (Ruh design ${d}${c ? ', colour ' + c : ''})` : PROMPT0[k](d, c); };
  const PROMPT0 = { 'AI Clean': (d, c) => `Make a clean catalogue photo of this Indian ethnic outfit (Ruh design ${d}${c ? ', colour ' + c : ''}): plain light background, soft even light, full garment visible, keep the exact colours, embroidery and print, no text, no logo, portrait 4:5.`,
    'AI Model': (d, c) => `Show this Indian ethnic outfit (Ruh design ${d}${c ? ', colour ' + c : ''}) worn by an Indian woman model, full length, plain studio background, natural light, keep the exact colours, embroidery and print, no text, no logo, portrait 4:5.` };
  const aiHtml = () => { const a = S.ai || (S.ai = { kind: 'AI Clean', d: '', c: '' }); const cols = (D().colours[a.d] || []).filter(Boolean);
    return `${head(L('ai'))}<section class="lk-card">${seg(['AI Clean', 'AI Model'].map((k) => [`data-aik="${k}"`, L(k === 'AI Clean' ? 'clean' : 'model'), a.kind === k]))}
      <label class="lk-field">${esc(L('design'))}<input id="aid" inputmode="numeric" maxlength="10" value="${esc(a.d)}"></label>
      ${a.d && a.kind === 'AI Clean' && cols.length ? `<div class="lk-chips">${cols.map((c) => `<button class="${a.c === c ? 'on' : ''}" data-aic="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      ${a.d ? `<div class="lk-pair"><button data-aicopy>${icon('file', 18)}<span>${esc(L('copy'))}</span></button><a href="https://gemini.google.com/app" target="_blank" rel="noopener">${icon('give', 18)}<span>${esc(L('gemini'))}</span></a></div>
        ${a.photo ? `<img class="lk-prev" src="${esc(a.photo)}" alt="">` : ''}
        <button class="big lk-wide${a.photo ? '' : ' btn-main'}" data-aiup>${esc(L('aiUp'))}</button>${a.photo ? `<button class="btn-main big lk-cta" data-aisave>${esc(L('save'))}</button>` : ''}` : ''}</section>`; };
  const editHtml = () => { const w = S.w, cols = (D().colours[w.d] || []).filter(Boolean);
    return `<button class="lk-back" data-back>← ${esc(L('back'))}</button>${head(L('edit'))}<section class="lk-card">
      ${seg([['Finish Goods', 'fg', 'up_fg'], ['Production', 'prod', 'up_pr']].filter((k) => D().me[k[2]] !== false).map((k) => [`data-ek="${k[0]}"`, L(k[1]), w.kind === k[0]]))}
      <label class="lk-field">${esc(L('design'))}<input id="ed" inputmode="numeric" maxlength="10" value="${esc(w.d)}"></label>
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
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'pho' }) +
      navHtml([{ key: 'todo', name: L('todoNav'), ic: 'camera', n: d.todo.length }, { key: 'photos', name: L('photos'), ic: 'file' },
        d.me.admin || d.requests.length ? { key: 'req', name: L('req'), ic: 'check', n: d.requests.filter((r) => r.can).length } : null,
        d.me.ai ? { key: 'ai', name: L('ai'), ic: 'camera' } : null, d.me.sa || d.me.act ? { key: 'more', name: L('more'), ic: 'list' } : null].filter(Boolean), S.tab) +
      `<style>${CSS}</style><main class="rh-enter ag lk">${!S.d ? skel : S.w ? (S.w.isEdit ? editHtml() : wizHtml()) : S.tab === 'photos' ? photosHtml() : S.tab === 'req' ? reqHtml() : S.tab === 'ai' ? aiHtml() : S.tab === 'more' ? moreHtml() : todoHtml()}</main>`;
    setTitle('Photo Upload', S.w ? 'Upload' : S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); });
    const after = async (r) => { if (r && r.ok) { toast(r.msg || L('save')); await load(); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#pho', () => goHome());
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; S.w = null; S.q = ''; draw(); if (S.tab === 'more') loadMore(); });
    on('[data-dk-ok]', async (b) => { if (await sure()) { const r = await save('ruh_photo_drive', { p: { do: 'approve', id: b.dataset.dkOk } }, b); if (r && r.ok) { S.drv = r; draw(); } } });
    on('[data-dk-off]', async (b) => { if (await sure()) { const r = await save('ruh_photo_drive', { p: { do: 'off', id: b.dataset.dkOff } }, b); if (r && r.ok) { S.drv = r; draw(); } } });
    on('[data-dk-retry]', async (b) => { const r = await save('ruh_photo_drive', { p: { do: 'retry' } }, b); if (r && r.ok) { S.drv = r; draw(); } });
    on('[data-more]', (b) => { S.more = b.dataset.more; draw(); loadMore(); });
    const actq = root.querySelector('#actq'); if (actq) actq.onchange = () => { S.actq = actq.value.trim(); loadMore(); };
    on('[data-who]', (b) => { S.who = b.dataset.who; draw(); });
    on('[data-new]', () => { S.w = {}; draw(); });
    on('[data-snap]', (b) => { S.w = { kind: 'Finish Goods', d: b.dataset.snap }; draw(); });
    on('[data-back]', () => { S.w = null; draw(); });
    on('[data-kind]', (b) => { S.w.kind = b.dataset.kind; draw(); });
    on('[data-wd]', () => { const v = String((root.querySelector('#wd') || {}).value || '').trim().toUpperCase().replace(/^RUH[\s\-_.]*/, ''); if (!v) { toast(L('needD'), true); return; } S.w.d = v; draw(); });
    on('[data-col]', (b) => { S.w.c = b.dataset.col; draw(); });
    on('[data-stage]', (b) => { S.w.c = ''; S.w.stage = b.dataset.stage; draw(); });
    on('[data-cam]', async (b) => {
      const raw = await pickPhoto(b.dataset.cam === '1'); if (!raw) return;
      const cut = await cropPhoto(raw); if (!cut) return;
      const th = await thumbAndHash(cut);
      S.w.photo = await stampDesign(cut, S.w.d, S.w.c); S.w.thumb = th.thumb; S.w.hash = th.hash; S.w.same = ''; S.w.path = ''; draw();
    });
    const warned = (w, r) => { if (r && ((r.same && !w.same) || (r.nodesign && !w.nod))) { if (r.same) w.same = r.same; if (r.nodesign) w.nod = r.nodesign; draw();
      const sb = root.querySelector('[data-wsave],[data-esave]'); if (sb) { sb.disabled = true; setTimeout(() => { sb.disabled = false; }, 700); } return true; } return false; };
    const held = (w) => w.busy;
    on('[data-wsave]', async (b) => {
      const w = S.w; if (held(w)) return; w.busy = true;
      const r = await send({ kind: w.kind, design: w.d, colour: w.c || '', stage: w.stage || '', photo: w.photo, thumb: w.thumb, hash: w.hash, force: !!w.same, force_new: !!w.nod }, w, b).finally(() => { w.busy = false; }); if (!r) return;
      if (warned(w, r)) return;
      if (await after(r)) { S.w = null; S.tab = 'photos'; S.who = 'mine'; draw(); }
    });
    on('[data-ok]', async (b) => { await after(await save('ruh_photo_decide', { p: { id: b.dataset.ok, do: 'approve' } }, b)); draw(); });
    on('[data-no]', async (b) => { if (await sure()) { await after(await save('ruh_photo_decide', { p: { id: b.dataset.no, do: 'reject' } }, b)); draw(); } });
    on('[data-redo]', async (b) => { await after(await save('ruh_photo_decide', { p: { id: b.dataset.redo, do: 'redo' } }, b)); draw(); });
    on('[data-restore]', async (b) => { if (await sure()) { if (await after(await save('ruh_photo_restore', { p: { id: b.dataset.restore } }, b))) loadArch(); } });
    const aq = root.querySelector('#aq'); if (aq) aq.onchange = () => { S.arch = { ...(S.arch || {}), q: aq.value.trim() }; loadArch(); };
    // Edit = re-crop the saved photo; it replaces the old one after approval (Super Admin: at once)
    on('[data-edit]', async (b) => { const x = D().photos.find((p) => String(p.id) === b.dataset.edit); if (!x) return; const f = await full(x.id);
      let src = ''; try { const blob = await (await fetch(f.src, { mode: 'cors' })).blob(); src = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(blob); }); } catch { src = ''; }
      if (!src) { toast(L('noEdit'), true); return; }
      const cut = await cropPhoto(src); if (!cut) return; const th = await thumbAndHash(cut);
      S.w = { isEdit: true, from: x, kind: x.kind, d: x.d, c: x.c || '', stage: x.stage || '', raw: cut, thumb: th.thumb, hash: th.hash, photo: await stampDesign(cut, x.d, x.c) }; draw(); });
    const restamp = async () => { S.w.path = ''; S.w.photo = await stampDesign(S.w.raw, S.w.d, S.w.kind === 'Finish Goods' ? S.w.c : ''); S.w.same = ''; draw(); };
    on('[data-ek]', (b) => { S.w.kind = b.dataset.ek; if (S.w.kind !== 'Finish Goods') S.w.c = ''; restamp(); });
    on('[data-ec]', (b) => { S.w.c = b.dataset.ec; restamp(); });
    const ed = root.querySelector('#ed'); if (ed) ed.onchange = () => { const v = ed.value.trim().toUpperCase().replace(/^RUH[\s\-_.]*/, ''); if (v) { S.w.d = v; S.w.c = ''; S.w.nod = ''; restamp(); } };
    on('[data-esave]', async (b) => { const w = S.w, x = w.from; if (held(w)) return; w.busy = true;
      const r = await send({ kind: w.kind, design: w.d, colour: w.kind === 'Finish Goods' ? w.c : '', stage: w.stage, photo: w.photo, thumb: w.thumb, hash: w.hash,
        force: !!w.same, force_new: !!w.nod, edit: x.test ? x.id : '', edit_real: x.test ? '' : x.id }, w, b).finally(() => { w.busy = false; }); if (!r) return;
      if (warned(w, r)) return;
      if (await after(r)) { S.w = null; draw(); } });
    on('[data-up]', async (b) => { await after(await save('ruh_photo_decide', { p: { id: b.dataset.up, do: 'up' } }, b)); draw(); });
    on('[data-rm]', async (b) => { if (await sure()) { await after(await save('ruh_photo_save', { p: { remove: b.dataset.rm } }, b)); draw(); } });
    on('[data-aik]', (b) => { S.ai.kind = b.dataset.aik; S.ai.photo = ''; draw(); });
    const aid = root.querySelector('#aid'); if (aid) aid.onchange = () => { S.ai.d = aid.value.trim().toUpperCase().replace(/^RUH[\s\-_.]*/, ''); S.ai.c = ''; draw(); };
    on('[data-aic]', (b) => { S.ai.c = b.dataset.aic; draw(); });
    on('[data-aicopy]', async () => { try { await navigator.clipboard.writeText(live(S.ai.kind, S.ai.d, S.ai.c)); toast(L('copied')); } catch { toast(live(S.ai.kind, S.ai.d, S.ai.c)); } });
    on('[data-aiup]', async () => { const raw = await pickPhoto(false); if (!raw) return; const cut = await cropPhoto(raw); if (!cut) return;
      const th = await thumbAndHash(cut); S.ai.photo = await stampDesign(cut, S.ai.d, S.ai.c); S.ai.thumb = th.thumb; S.ai.hash = th.hash; S.ai.path = ''; draw(); });
    on('[data-aisave]', async (b) => { const a = S.ai;
      if (a.busy) return; a.busy = true;
      const r = await send({ kind: a.kind, design: a.d, colour: a.kind === 'AI Clean' ? a.c : '', photo: a.photo, thumb: a.thumb, hash: a.hash, force: true }, a, b).finally(() => { a.busy = false; }); if (!r) return;
      if (await after(r)) { S.ai = null; S.tab = 'photos'; draw(); } });
    const full = async (id) => { const x = D().photos.find((p) => String(p.id) === id) || D().requests.find((p) => String(p.id) === id) || {};
      if (x.url) return { src: x.url, name: `${x.d}${x.c ? '_' + x.c : ''}.jpg` };
      if (x.path) return { src: (await signedUrl('photos', x.path)) || x.thumb, name: x.path.split('/').pop() };
      const g = await rpc('ruh_photo_get', { p_id: id }); return { src: g && g.photo, name: `${x.d}_${x.kind === 'Production' ? 'PR' : 'FG'}${x.c ? '_' + x.c : ''}.jpg` }; };
    on('[data-view]', async (b) => { const f = await full(b.dataset.view); lightbox(f.src); });
    on('[data-dl]', async (b) => { const f = await full(b.dataset.dl); const a = document.createElement('a'); a.href = f.src; a.download = f.name; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); });
    on('[data-share]', async (b) => { const f = await full(b.dataset.share);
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
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#pho')) return clearInterval(timer); if (!S.w) load(); }, 20000);
}
