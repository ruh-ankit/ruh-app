// Photo Upload (rulebook "Rulebook – Photo Upload"; server build 30 Nov 2026 night, parallel run = TEST).
// To do (in stock, no Finish Goods photo) · Upload wizard (type → design no. → colour / stage → ONE photo → crop → save)
// · Photos (mine / everyone's, download, share, remove request) · Requests (Admin / Super Admin).
// Real photos stay in the Google folders; photos taken here are TEST and stay on the server.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml, card, grid, rows, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { pickPhoto, cropPhoto, stampDesign, lightbox, thumbAndHash } from '../../shared/photo.js';
import { esc, LS } from '../../shared/core.js';
import { putFile, dataUrlBlob, signedUrl, safeName } from '../../shared/storage.js';

const W = {
  en: { title: 'Photo Upload', todo: 'No photo yet', up: 'Upload', photos: 'Photos', req: 'Requests', fg: 'Finish Goods', prod: 'Production',
    design: 'Design no.', colour: 'Colour', all: 'All colours', stage: 'Stage', camera: 'Camera', gallery: 'Gallery', save: 'Save', next: 'Next',
    back: 'Back', mine: 'Mine', everyone: 'Everyone', download: 'Download', share: 'Share', remove: 'Remove', approve: 'Approve', reject: 'Reject',
    up2: 'Send to Super Admin', waiting: 'Waiting', none: 'Nothing here', pcs: 'pcs', search: 'Search design', same: 'Same photo already on', saveAnyway: 'Save anyway',
    test: 'TEST', removeAsk: 'Remove request', step: 'Step', inStock: 'In stock', ai: 'AI Photo', clean: 'Clean', model: 'Model', copy: 'Copy instruction', copied: 'Copied', gemini: 'Open Gemini', aiUp: 'Upload result',
    edit: 'Edit', redo: 'Redo', secret: 'Hidden from sales', needD: 'Type the design no.', noD: 'Design not found', upFail: 'Photo did not upload. Try again.', arch: 'Archive', restore: 'Restore', pairs: 'Same photo on two designs', old: 'Now', neu: 'New',
    noEdit: 'Cannot open this photo. Take a new one.', more: 'More', drv: 'Google Drive copy', drvAsk: 'Google script asks to connect', drvOn: 'Connected', approve2: 'Approve', off: 'Turn off', waitingN: 'Waiting', copiedN: 'Copied', failedN: 'Failed', retry: 'Try again', inDrive: 'Drive ✓', notDrive: 'Not in Drive yet', drvNone: 'No Google script has asked yet.', act: 'Activity', set: 'Settings', lists: 'Lists', powers: 'Roles & powers', people: 'People', g: 'Change these in Google during the parallel run.', yes: 'Yes', no: 'No',
    h1: 'One photo per design and colour. A new photo replaces the old one after approval.' },
  hi: { title: 'फोटो अपलोड', todo: 'अभी फोटो नहीं', up: 'अपलोड', photos: 'फोटो', req: 'रिक्वेस्ट', fg: 'फ़िनिश गुड्स', prod: 'प्रोडक्शन',
    design: 'डिज़ाइन नं.', colour: 'रंग', all: 'सभी रंग', stage: 'स्टेज', camera: 'कैमरा', gallery: 'गैलरी', save: 'सेव', next: 'आगे',
    back: 'वापस', mine: 'मेरी', everyone: 'सबकी', download: 'डाउनलोड', share: 'शेयर', remove: 'हटाएँ', approve: 'मंज़ूर', reject: 'मना',
    up2: 'सुपर एडमिन को भेजें', waiting: 'रुका', none: 'कुछ नहीं', pcs: 'पीस', search: 'डिज़ाइन खोजें', same: 'यही फोटो पहले से', saveAnyway: 'फिर भी सेव',
    test: 'TEST', removeAsk: 'हटाने की रिक्वेस्ट', step: 'कदम', inStock: 'स्टॉक में', ai: 'AI फोटो', clean: 'साफ़', model: 'मॉडल', copy: 'निर्देश कॉपी', copied: 'कॉपी हुआ', gemini: 'Gemini खोलें', aiUp: 'नतीजा अपलोड',
    edit: 'बदलें', redo: 'फिर से', secret: 'सेल्स से छुपा', needD: 'डिज़ाइन नंबर लिखें', noD: 'डिज़ाइन नहीं मिला', upFail: 'फोटो अपलोड नहीं हुई। फिर से करें।', arch: 'पुरानी', restore: 'वापस लाएँ', pairs: 'दो डिज़ाइन पर एक फोटो', old: 'अभी', neu: 'नई',
    noEdit: 'यह फोटो नहीं खुली। नई फोटो लें।', more: 'और', drv: 'Google Drive कॉपी', drvAsk: 'Google स्क्रिप्ट जुड़ना चाहती है', drvOn: 'जुड़ा है', approve2: 'मंज़ूर', off: 'बंद करें', waitingN: 'बाकी', copiedN: 'कॉपी हुई', failedN: 'नहीं हुई', retry: 'फिर कोशिश', inDrive: 'Drive ✓', notDrive: 'अभी Drive में नहीं', drvNone: 'अभी कोई Google स्क्रिप्ट नहीं जुड़ी।', act: 'काम का हिसाब', set: 'सेटिंग', lists: 'लिस्ट', powers: 'अधिकार', people: 'लोग', g: 'साथ-साथ चलने के समय ये Google में बदलें।', yes: 'हाँ', no: 'नहीं',
    h1: 'हर डिज़ाइन और रंग की एक फोटो। नई फोटो मंज़ूरी के बाद पुरानी की जगह लेती है।' },
  bn: { title: 'ছবি আপলোড', todo: 'এখনও ছবি নেই', up: 'আপলোড', photos: 'ছবি', req: 'অনুরোধ', fg: 'ফিনিশ গুডস', prod: 'প্রোডাকশন',
    design: 'ডিজাইন নং', colour: 'রং', all: 'সব রং', stage: 'ধাপ', camera: 'ক্যামেরা', gallery: 'গ্যালারি', save: 'সেভ', next: 'পরের',
    back: 'ফিরে যান', mine: 'আমার', everyone: 'সবার', download: 'ডাউনলোড', share: 'শেয়ার', remove: 'সরান', approve: 'মঞ্জুর', reject: 'না',
    up2: 'সুপার অ্যাডমিনকে পাঠান', waiting: 'অপেক্ষা', none: 'কিছু নেই', pcs: 'পিস', search: 'ডিজাইন খুঁজুন', same: 'একই ছবি আগে থেকে', saveAnyway: 'তবুও সেভ',
    test: 'TEST', removeAsk: 'সরানোর অনুরোধ', step: 'ধাপ', inStock: 'স্টকে', ai: 'AI ছবি', clean: 'পরিষ্কার', model: 'মডেল', copy: 'নির্দেশ কপি', copied: 'কপি হয়েছে', gemini: 'Gemini খুলুন', aiUp: 'ফল আপলোড',
    edit: 'বদলান', redo: 'আবার', secret: 'সেলস থেকে লুকানো', needD: 'ডিজাইন নম্বর লিখুন', noD: 'ডিজাইন পাওয়া যায়নি', upFail: 'ছবি আপলোড হয়নি। আবার করুন।', arch: 'পুরনো', restore: 'ফেরান', pairs: 'দুই ডিজাইনে একই ছবি', old: 'এখন', neu: 'নতুন',
    noEdit: 'ছবিটা খোলা গেল না। নতুন ছবি তুলুন।', more: 'আরও', drv: 'Google Drive কপি', drvAsk: 'Google স্ক্রিপ্ট যুক্ত হতে চায়', drvOn: 'যুক্ত আছে', approve2: 'মঞ্জুর', off: 'বন্ধ করুন', waitingN: 'বাকি', copiedN: 'কপি হয়েছে', failedN: 'হয়নি', retry: 'আবার চেষ্টা', inDrive: 'Drive ✓', notDrive: 'এখনও Drive-এ নেই', drvNone: 'এখনও কোনো Google স্ক্রিপ্ট যুক্ত হয়নি।', act: 'কাজের হিসাব', set: 'সেটিং', lists: 'তালিকা', powers: 'অধিকার', people: 'লোক', g: 'একসাথে চলার সময় এগুলো Google-এ বদলান।', yes: 'হ্যাঁ', no: 'না',
    h1: 'প্রতি ডিজাইন ও রঙে একটি ছবি। অনুমোদনের পর নতুন ছবি পুরনোটির জায়গা নেয়।' },
};
const L = pick(W);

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
  const secretChip = (d) => isSecret(d) ? statusChip(L('secret'), '') : '';
  const small = (u) => /googleusercontent\.com\/d\/[^=/?]+$/.test(u || '') ? u + '=w240' : u;
  const img = (x) => x.thumb || x.url ? `<img class="ph-th" src="${esc(x.thumb || small(x.url))}" alt="" loading="lazy" data-view="${esc(x.id)}" style="width:64px;height:80px;object-fit:cover;border-radius:8px">` : '';

  const todoHtml = () => {
    const t = D().todo, q = S.q.trim().toUpperCase();
    const list = t.filter((x) => !q || String(x.d).includes(q)).slice(0, 80);
    return `${D().me.can_up ? `<button class="btn-main big" data-new>${esc(L('up'))}</button>` : ''}
      ${grid([card('todo', 'camera', L('todo'), rows([{ n: t.length, label: L('todo'), go: 'todo', tone: t.length ? 'rose' : '' }, { n: D().requests.length, label: L('req'), go: 'req' }]))])}
      <input id="pq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      <div data-plist>${list.map((x) => listCard({ title: `<b>${esc(x.d)}</b>`, sub: dots(`${esc(L('inStock'))} ${fmtNum(x.qty)} ${esc(L('pcs'))}`, (x.cols || []).join(', '), x.last ? esc(fmtDate(x.last)) : ''),
        main: D().me.can_up ? `<button class="btn-main" data-snap="${esc(x.d)}">${esc(L('up'))}</button>` : '' })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>${howTo(esc(L('h1')))}`;
  };
  const photosHtml = () => {
    const list = D().photos.filter((x) => S.who === 'everyone' || x.mine).filter((x) => !S.q || String(x.d).toUpperCase().includes(S.q.trim().toUpperCase())).slice(0, 80);
    return `<div class="rp-row">${['mine', 'everyone'].map((k) => `<button class="chip${S.who === k ? ' on' : ''}" data-who="${k}">${esc(L(k))}</button>`).join('')}</div>
      <input id="pq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      <div data-plist>${list.map((x) => listCard({ title: `${img(x)} <b>${esc(x.d)}</b>`, status: secretChip(x.d) + (x.test ? statusChip(L('test'), 'amber') : '') + (x.status === 'Waiting' ? statusChip(L('waiting'), 'amber') : '') + (x.status === 'Redo' ? statusChip(L('redo'), 'red') : '') + (x.drive === true ? statusChip(L('inDrive'), 'green') : x.drive === false ? statusChip(L('notDrive'), 'amber') : ''),
        sub: dots(esc(x.kind === 'Production' ? L('prod') : x.kind === 'PO' ? 'PO' : L('fg')), esc(x.c || x.stage || ''), esc(x.by || ''), x.at ? esc(fmtDate(String(x.at).slice(0, 10))) : '', x.status === 'Redo' ? esc(x.note || '') : ''),
        menu: menu('p' + x.id, [{ label: L('download'), attr: `data-dl="${esc(x.id)}"` }, { label: L('share'), attr: `data-share="${esc(x.id)}"` },
          x.status === 'Active' && D().me.can_up && /^(Finish Goods|Production)$/.test(x.kind) ? { label: L('edit'), attr: `data-edit="${esc(x.id)}"` } : null,
          !x.po && (x.test || D().me.real) && x.status === 'Active' && D().me.can_up ? { label: D().me.sa ? L('remove') : L('removeAsk'), attr: `data-rm="${esc(x.id)}"`, bad: true } : null]) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}</div>`;
  };
  const was = (r) => r.old ? `<img class="ph-th" src="${esc(r.old)}" alt="${esc(L('old'))}" title="${esc(L('old'))}" loading="lazy" style="width:64px;height:80px;object-fit:cover;border-radius:8px;opacity:.6"> → ` : '';
  const reqHtml = () => D().requests.map((r) => listCard({ title: `${was(r)}${img(r)} <b>${esc(r.d)}</b>`, status: secretChip(r.d) + statusChip(r.remove ? L('remove') : L('waiting'), r.remove ? 'red' : 'amber'),
    sub: dots(esc(r.kind === 'Production' ? L('prod') : L('fg')), esc(r.c || L('all')), esc(r.by || ''), esc(r.level || ''), esc(r.reason || '')),
    main: r.can ? `<button class="btn-main" data-ok="${esc(r.id)}">${esc(L('approve'))}</button>` : '',
    menu: r.can ? menu('r' + r.id, [!r.remove ? { label: L('redo'), attr: `data-redo="${esc(r.id)}"` } : null, { label: L('reject'), attr: `data-no="${esc(r.id)}"`, bad: true }, !D().me.sa ? { label: L('up2'), attr: `data-up="${esc(r.id)}"` } : null]) : '' })).join('')
    || `<div class="card muted">${esc(L('none'))}</div>`;
  // the wizard: 1 type → 2 design no. → 3 colour / stage → 4 photo → 5 crop (shared) → save
  const wizHtml = () => {
    const w = S.w, cols = (D().colours[w.d] || []).filter(Boolean);
    if (w.kind === 'Finish Goods' && w.d && w.c === undefined && cols.length <= 1) w.c = cols[0] || '';
    const step = !w.kind ? 1 : !w.d ? 2 : w.c === undefined ? 3 : 4;
    return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('up'))} · ${esc(L('step'))} ${step}/4</h3>
      ${step === 1 ? `<div class="row2">${D().me.up_fg !== false ? `<button class="btn-main big" data-kind="Finish Goods">${esc(L('fg'))}</button>` : ''}${D().me.up_pr !== false ? `<button class="big" data-kind="Production">${esc(L('prod'))}</button>` : ''}</div>` : ''}
      ${step === 2 ? `<label>${esc(L('design'))}<input id="wd" inputmode="numeric" maxlength="10" autofocus></label><button class="btn-main big" data-wd>${esc(L('next'))}</button>` : ''}
      ${step === 3 ? (w.kind === 'Production'
        ? `<label>${esc(L('stage'))}</label><div class="row2">${D().stages.map((s) => `<button class="chip" style="min-height:48px;font-size:15px" data-stage="${esc(s)}">${esc(s)}</button>`).join('')}</div>`
        : `<label>${esc(L('colour'))}</label><div class="row2"><button class="chip" style="min-height:48px;font-size:15px" data-col="">${esc(L('all'))}</button>${cols.map((c) => `<button class="chip" style="min-height:48px;font-size:15px" data-col="${esc(c)}">${esc(c)}</button>`).join('')}</div>`) : ''}
      ${step === 4 ? `<div class="muted">${esc(dots(w.kind === 'Production' ? L('prod') : L('fg'), w.d, w.c || w.stage || L('all')))}</div>
        ${w.photo ? `<img src="${esc(w.photo)}" alt="" style="max-width:100%;max-height:50vh;border-radius:12px">` : ''}
        <div class="row2"><button class="big${w.photo ? ' chip' : ' btn-main'}" style="min-height:48px;font-size:15px" data-cam="1">${esc(L('camera'))}</button><button class="big chip" style="min-height:48px;font-size:15px" data-cam="0">${esc(L('gallery'))}</button></div>
        ${w.same ? `<div class="bad">${esc(L('same'))} ${esc(w.same)}</div>` : ''}${w.nod ? `<div class="bad">${esc(L('noD'))}: ${esc(w.nod)}</div>` : ''}
        ${w.photo ? `<button class="btn-main big" style="width:100%" data-wsave>${esc(w.same || w.nod ? L('saveAnyway') : L('save'))}</button>` : ''}` : ''}</section>`;
  };

  const live = (k, d, c) => { const t = (D().prompts || {})[k === 'AI Clean' ? 'AI Prompt Clean' : 'AI Prompt Model']; return t ? `${t} (Ruh design ${d}${c ? ', colour ' + c : ''})` : PROMPT0[k](d, c); };
  const PROMPT0 = { 'AI Clean': (d, c) => `Make a clean catalogue photo of this Indian ethnic outfit (Ruh design ${d}${c ? ', colour ' + c : ''}): plain light background, soft even light, full garment visible, keep the exact colours, embroidery and print, no text, no logo, portrait 4:5.`,
    'AI Model': (d, c) => `Show this Indian ethnic outfit (Ruh design ${d}${c ? ', colour ' + c : ''}) worn by an Indian woman model, full length, plain studio background, natural light, keep the exact colours, embroidery and print, no text, no logo, portrait 4:5.` };
  const aiHtml = () => { const a = S.ai || (S.ai = { kind: 'AI Clean', d: '', c: '' }); const cols = (D().colours[a.d] || []).filter(Boolean);
    return `<section class="card"><h3>${esc(L('ai'))}</h3><div class="rp-row">${['AI Clean', 'AI Model'].map((k) => `<button class="chip${a.kind === k ? ' on' : ''}" data-aik="${k}">${esc(L(k === 'AI Clean' ? 'clean' : 'model'))}</button>`).join('')}</div>
      <label>${esc(L('design'))}<input id="aid" inputmode="numeric" maxlength="10" value="${esc(a.d)}"></label>
      ${a.d && a.kind === 'AI Clean' ? `<div class="rp-row">${cols.map((c) => `<button class="chip${a.c === c ? ' on' : ''}" data-aic="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      ${a.d ? `<div class="rp-row"><button data-aicopy>${esc(L('copy'))}</button><a class="btn" href="https://gemini.google.com/app" target="_blank" rel="noopener">${esc(L('gemini'))}</a></div>
        ${a.photo ? `<img src="${esc(a.photo)}" alt="" style="max-width:100%;max-height:50vh;border-radius:12px">` : ''}
        <button class="big${a.photo ? '' : ' btn-main'}" data-aiup>${esc(L('aiUp'))}</button>${a.photo ? `<button class="btn-main big" data-aisave>${esc(L('save'))}</button>` : ''}` : ''}</section>`; };
  const editHtml = () => { const w = S.w, cols = (D().colours[w.d] || []).filter(Boolean);
    return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('edit'))}</h3>
      <div class="rp-row">${[['Finish Goods', 'fg', 'up_fg'], ['Production', 'prod', 'up_pr']].filter((k) => D().me[k[2]] !== false).map((k) => `<button class="chip${w.kind === k[0] ? ' on' : ''}" data-ek="${k[0]}">${esc(L(k[1]))}</button>`).join('')}</div>
      <label>${esc(L('design'))}<input id="ed" inputmode="numeric" maxlength="10" value="${esc(w.d)}"></label>
      ${w.kind === 'Finish Goods' ? `<div class="rp-row"><button class="chip${!w.c ? ' on' : ''}" data-ec="">${esc(L('all'))}</button>${cols.map((c) => `<button class="chip${w.c === c ? ' on' : ''}" data-ec="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      <img src="${esc(w.photo)}" alt="" style="max-width:100%;max-height:50vh;border-radius:12px">
      ${w.same ? `<div class="bad">${esc(L('same'))} ${esc(w.same)}</div>` : ''}${w.nod ? `<div class="bad">${esc(L('noD'))}: ${esc(w.nod)}</div>` : ''}
      <button class="btn-main big" data-esave>${esc(w.same || w.nod ? L('saveAnyway') : L('save'))}</button></section>`; };
  const moreHtml = () => { const m = S.more || 'act', d = D(), a = S.adm || {};
    const sub = `<div class="rp-row">${[d.me.act ? 'act' : null, d.me.sa ? 'arch' : null, d.me.sa ? 'set' : null].filter(Boolean).map((k) => `<button class="chip${m === k ? ' on' : ''}" data-more="${k}">${esc(L(k))}</button>`).join('')}</div>`;
    if (m === 'arch') return sub + archHtml();
    if (m === 'set') { const lv = ['Super Admin', 'Admin', 'Manager', 'Employee', 'Viewer'], lists = {};
      (a.lists || []).forEach((x) => { (lists[x.list] = lists[x.list] || []).push(x); });
      const dv = S.drv || {};
      const drvCard = `<section class="card"><h3>${esc(L('drv'))}</h3>
        <div class="rp-row">${statusChip(`${L('waitingN')} ${fmtNum(dv.waiting || 0)}`, dv.waiting ? 'amber' : '')}${statusChip(`${L('copiedN')} ${fmtNum(dv.copied || 0)}`, 'green')}${dv.failed ? statusChip(`${L('failedN')} ${fmtNum(dv.failed)}`, 'red') : ''}</div>
        ${dv.last_err ? `<div class="muted">${esc(dv.last_err)}</div>` : ''}
        ${(dv.keys || []).map((k) => listCard({ title: `<b>${esc(k.status === 'Active' ? L('drvOn') : L('drvAsk'))}</b>`, status: statusChip(k.status, k.status === 'Active' ? 'green' : 'amber'),
          sub: dots(esc(k.script || ''), k.at ? esc(fmtDate(String(k.at).slice(0, 10))) : '', k.seen ? esc(fmtDate(String(k.seen).slice(0, 10))) : ''),
          main: k.status === 'Pending' ? `<button class="btn-main" data-dk-ok="${esc(k.id)}">${esc(L('approve2'))}</button>` : k.status === 'Active' ? `<button data-dk-off="${esc(k.id)}">${esc(L('off'))}</button>` : '' })).join('') || `<div class="muted">${esc(L('drvNone'))}</div>`}
        ${dv.failed ? `<button data-dk-retry>${esc(L('retry'))}</button>` : ''}</section>`;
      return sub + drvCard + `<div class="muted">${esc(L('g'))}</div>
        <section class="card"><h3>${esc(L('set'))}</h3>${(a.settings || []).map((x) => `<div class="line"><span class="label">${esc(x.k)}</span> ${esc(String(x.v == null ? '—' : x.v).slice(0, 160))}</div>`).join('')}</section>
        <section class="card"><h3>${esc(L('lists'))}</h3>${Object.keys(lists).map((k) => `<div><span class="label">${esc(k)}</span><div class="rp-row">${lists[k].map((x) => statusChip(x.v, x.on ? 'green' : '')).join('')}</div></div>`).join('')}</section>
        <section class="card"><h3>${esc(L('powers'))}</h3><div style="overflow-x:auto"><table><tr><th></th>${lv.map((l) => `<th>${esc(l)}</th>`).join('')}</tr>
          ${(a.powers || []).filter((x) => x.p !== 'WORK').map((x) => `<tr><td>${esc(x.p.replace(/_/g, ' '))}</td>${lv.map((l) => `<td>${/^y/i.test((x.by || {})[l] || '') ? '✓' : '·'}</td>`).join('')}</tr>`).join('')}</table></div></section>
        <section class="card"><h3>${esc(L('people'))}</h3>${(a.people || []).map((x) => `<div class="line"><b>${esc(x.u)}</b> · ${esc(x.l)}</div>`).join('')}</section>`; }
    return sub + `<input id="actq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.actq || '')}">
      ${(S.act || []).map((x) => listCard({ title: `<b>${esc(x.what || '')}</b>`, status: x.test ? statusChip(L('test'), 'amber') : '',
        sub: dots(esc(x.who || ''), esc(x.detail || ''), x.at ? esc(fmtDate(String(x.at).slice(0, 10))) : '') })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}`; };
  const loadMore = async () => { const m = S.more || (D().me.act ? 'act' : 'arch'); S.more = m;
    try { if (m === 'arch') return loadArch(); if (m === 'set') { const [a, dv] = await Promise.all([rpc('ruh_photo_admin', {}), rpc('ruh_photo_drive', { p: {} }).catch(() => null)]); S.adm = a; S.drv = dv; } else S.act = await rpc('ruh_photo_activity', { p_q: S.actq || '' }); }
    catch (e) { toast(String(e.message || e), true); } if (S.tab === 'more' && !S.w) draw(); };
  const archHtml = () => { const a = S.arch || {};
    return `<input id="aq" type="search" inputmode="numeric" placeholder="${esc(L('search'))}" value="${esc(a.q || '')}">
      ${(a.rows || []).map((x) => listCard({ title: `${img(x)} <b>${esc(x.d)}</b>`, status: statusChip(x.why || L('arch'), ''),
        sub: dots(esc(x.kind === 'Production' ? L('prod') : L('fg')), esc(x.c || L('all')), esc(x.by || ''), x.when ? esc(fmtDate(String(x.when).slice(0, 10))) : ''),
        main: /^AI /.test(x.kind) ? '' : `<button class="btn-main" data-restore="${esc(x.id)}">${esc(L('restore'))}</button>` })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}
      ${(a.pairs || []).length ? `<section class="card"><h3>${esc(L('pairs'))}</h3>${a.pairs.map((x) => `<div class="rp-row"><img src="${esc(x.ua)}" alt="" style="width:56px;height:70px;object-fit:cover;border-radius:8px"> <b>${esc(x.a)}</b> = <img src="${esc(x.ub)}" alt="" style="width:56px;height:70px;object-fit:cover;border-radius:8px"> <b>${esc(x.b)}</b></div>`).join('')}</section>` : ''}`; };
  const loadArch = async () => { const q = (S.arch && S.arch.q) || '';
    try { const [rows, pairs] = await Promise.all([rpc('ruh_photo_archived', { p_q: q }), S.arch && S.arch.pairs ? S.arch.pairs : rpc('ruh_photo_pairs', {})]);
      S.arch = { q, rows, pairs }; } catch (e) { toast(String(e.message || e), true); } if (S.tab === 'more' && !S.w) draw(); };
  const draw = () => {
    const d = D();
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'pho' }) +
      navHtml([{ key: 'todo', name: L('todo'), ic: 'camera', n: d.todo.length }, { key: 'photos', name: L('photos'), ic: 'file' },
        d.me.admin || d.requests.length ? { key: 'req', name: L('req'), ic: 'check', n: d.requests.filter((r) => r.can).length } : null,
        d.me.ai ? { key: 'ai', name: L('ai'), ic: 'camera' } : null, d.me.sa || d.me.act ? { key: 'more', name: L('more'), ic: 'list' } : null].filter(Boolean), S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>' : S.w ? (S.w.isEdit ? editHtml() : wizHtml()) : S.tab === 'photos' ? photosHtml() : S.tab === 'req' ? reqHtml() : S.tab === 'ai' ? aiHtml() : S.tab === 'more' ? moreHtml() : todoHtml()}</main>`;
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
