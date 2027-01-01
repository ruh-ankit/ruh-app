// Tasks voice hub (Ankit 18 Dec 2026): speak tasks → check the list → one tap sends each task to its person.
//   Speak tasks  : mic (phone speech-to-text) or typing → a list (AI split when the Gemini key is set, else hub_parse.js)
//   Check + send : tick, person, "for" (the person it is really for, e.g. Naina via Nupur), day, urgent, payment / booking / outside send
//   Given by me  : waiting for owner OK · stuck · open by person · done this week — facts only
//   Stuck        : the doer says what is stuck; it shows red to the giver until cleared or done
// Saves: ruh_task_bulk / ruh_task_hold / ruh_task_stuck (through the shared save door). Reads: ruh_task_hub + the task list.
import { rpc, fn } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { statusChip, dots, howTo } from '../../shared/clean.js';
import { icon } from '../../shared/dash.js';
import { fmtDate, fmtNum } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { esc } from '../../shared/core.js';
import { parseTasks, matchName, dueOf, gateOf } from './hub_parse.js';

const W = {
  en: { speak: 'Speak tasks', given: 'Given by me', hubT: 'Speak your tasks', micGo: 'Tap and speak', micOn: 'Listening… tap to stop', micLang: 'I will speak in',
    noMic: 'Type here, or use the keyboard mic', mkList: 'Make the list', chk: 'Check and send', send: 'Send', forW: 'For', pickP: 'Pick the person',
    pay: 'Payment', book: 'Booking', out: 'Outside send', needOk: 'Waits for owner OK', waitOk: 'Waiting for OK', ok: 'OK', no: 'No', stuck: 'Stuck',
    notStuck: 'Not stuck now', stuckWhy: 'Write what is stuck', doneWk: 'Done this week', sentN: 'sent', heldN: 'wait for OK', more: 'Speak more',
    nothing: 'Say or write a task first', whyNo: 'Reason', add: 'Task', noneGiven: 'Nothing given yet', noP: 'No person', decided: 'Decided', notSent: 'not sent',
    hHub: 'Say one task, stop a moment, then the next. Start with the name: “Nupur ko bolo …”. For someone with no login say “Naina via Nupur …”. Nothing is sent until you check the list.',
    hChk: 'Fix any word, person or day. Untick a task to leave it out. Payment, booking and outside-send tasks made by staff wait for an owner’s OK.' },
  hi: { speak: 'काम बोलें', given: 'मैंने दिए', hubT: 'अपने काम बोलें', micGo: 'छुएँ और बोलें', micOn: 'सुन रहा है… रोकने को छुएँ', micLang: 'मैं बोलूँगा',
    noMic: 'यहाँ लिखें, या कीबोर्ड का माइक लें', mkList: 'सूची बनाएँ', chk: 'देखें और भेजें', send: 'भेजें', forW: 'किसके लिए', pickP: 'व्यक्ति चुनें',
    pay: 'पेमेंट', book: 'बुकिंग', out: 'बाहर भेजना', needOk: 'ओनर की OK तक रुकेगा', waitOk: 'OK का इंतज़ार', ok: 'OK', no: 'नहीं', stuck: 'अटका',
    notStuck: 'अब नहीं अटका', stuckWhy: 'क्या अटका है लिखें', doneWk: 'इस हफ़्ते पूरे', sentN: 'भेजे', heldN: 'OK के लिए रुके', more: 'और बोलें',
    nothing: 'पहले काम बोलें या लिखें', whyNo: 'कारण', add: 'काम', noneGiven: 'अभी कुछ नहीं दिया', noP: 'कोई व्यक्ति नहीं', decided: 'तय हुए', notSent: 'नहीं भेजे',
    hHub: 'एक काम बोलें, ज़रा रुकें, फिर अगला। पहले नाम लें: “नूपुर को बोलो …”। जिनका लॉगिन नहीं: “नैना via नूपुर …”। सूची देखने तक कुछ नहीं जाता।',
    hChk: 'शब्द, व्यक्ति या दिन ठीक करें। जो काम नहीं भेजना, उसका टिक हटाएँ। स्टाफ़ के पेमेंट, बुकिंग और बाहर भेजने वाले काम ओनर की OK तक रुकते हैं।' },
  bn: { speak: 'কাজ বলুন', given: 'আমি দিয়েছি', hubT: 'আপনার কাজ বলুন', micGo: 'ছুঁয়ে বলুন', micOn: 'শুনছে… থামাতে ছুঁয়ে দিন', micLang: 'আমি বলব',
    noMic: 'এখানে লিখুন, বা কিবোর্ডের মাইক নিন', mkList: 'তালিকা বানান', chk: 'দেখে পাঠান', send: 'পাঠান', forW: 'কার জন্য', pickP: 'ব্যক্তি বাছুন',
    pay: 'পেমেন্ট', book: 'বুকিং', out: 'বাইরে পাঠানো', needOk: 'ওনারের OK পর্যন্ত থাকবে', waitOk: 'OK-র অপেক্ষা', ok: 'OK', no: 'না', stuck: 'আটকে',
    notStuck: 'এখন আটকে নেই', stuckWhy: 'কী আটকে আছে লিখুন', doneWk: 'এই সপ্তাহে শেষ', sentN: 'পাঠানো', heldN: 'OK-র জন্য আটকে', more: 'আরও বলুন',
    nothing: 'আগে কাজ বলুন বা লিখুন', whyNo: 'কারণ', add: 'কাজ', noneGiven: 'এখনও কিছু দেননি', noP: 'কোনো ব্যক্তি নেই', decided: 'ঠিক হয়েছে', notSent: 'পাঠানো হয়নি',
    hHub: 'একটা কাজ বলুন, একটু থামুন, তারপর পরেরটা। আগে নাম বলুন: “নূপুরকে বলো …”। যার লগইন নেই: “নয়না via নূপুর …”। তালিকা দেখার আগে কিছু যায় না।',
    hChk: 'শব্দ, ব্যক্তি বা দিন ঠিক করুন। যে কাজ পাঠাবেন না তার টিক তুলুন। স্টাফের পেমেন্ট, বুকিং ও বাইরে পাঠানোর কাজ ওনারের OK পর্যন্ত থাকে।' },
};
const L = pick(W);
const GW = { pay: 'pay', book: 'book', send: 'out' };
const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
const LG = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' };
const CSS = `.hb-mic{display:block;width:100%;min-height:76px;border-radius:16px;background:var(--tint);color:var(--maroon);font-size:24px;text-align:center;line-height:1.3}
.hb-mic span{display:block;font-size:13px;font-weight:500}.hb-mic.on{background:var(--maroon);color:var(--on-brand);animation:hbmic 1s ease-in-out infinite}
@keyframes hbmic{0%,100%{opacity:1}50%{opacity:.6}}
.hb-it.off{opacity:.5}.hb-it .hb-need{box-shadow:inset 0 0 0 1.5px var(--red)}.hb-top{display:flex;align-items:center;gap:10px}.hb-top input{flex:1;min-width:0}
.hb-why{display:block;margin:-6px 4px 0;color:var(--red);font-size:13px;overflow-wrap:anywhere}.hb-act{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.hb-stuck{box-shadow:inset 0 0 0 1.5px var(--red-soft)!important}`;
let rec = null, want = false;
const stopRec = () => { want = false; try { if (rec) rec.stop(); } catch { /* already stopped */ } rec = null; };

export function hub(c) {
  const { S, D } = c;
  if (typeof document !== 'undefined' && !document.getElementById('hb-css')) { const s = document.createElement('style'); s.id = 'hb-css'; s.textContent = CSS; document.head.appendChild(s); }
  const H = () => (S.hub = S.hub || { text: '', lg: lang(), items: null, keep: [], on: false });
  const me = () => String(D().me.username || '').toLowerCase();
  const own = () => !!D().me.owner;
  const low = (v) => String(v || '').toLowerCase();
  const holds = () => (S.hubd && S.hubd.holds) || [];
  const waiting = () => holds().filter((h) => h.status === 'Waiting');
  const given = () => D().tasks.filter((t) => low(t.by) === me() && low(t.to) !== me());
  const stuckList = () => D().tasks.filter((t) => t.stuck && t.status !== 'Done');
  const gateName = (g) => (GW[g] ? L(GW[g]) : '');
  const back = () => `<button class="lk-back" data-back>‹ ${esc(c.L('back'))}</button>`;

  // ---- pieces shown inside the normal task screens ----
  const stuckChip = () => statusChip(L('stuck'), 'red');
  const dayBar = () => { if (c.viewer()) return ''; const n = waiting().length + stuckList().filter((t) => low(t.by) === me() || own()).length;
    return `<div class="lk-wrap"><button class="chip on" data-hub>\u{1F3A4} ${esc(L('speak'))}</button><button class="chip" data-roll>${esc(L('given'))}${n ? ` · <b class="bad">${fmtNum(n)}</b>` : ''}</button></div>`; };
  const openBits = (t, can) => `${t.via || t.gate ? `<div class="lk-wrap">${t.via ? statusChip(`${L('forW')}: ${t.via}`) : ''}${t.gate ? statusChip(gateName(t.gate), 'amber') : ''}</div>` : ''}
    ${t.stuck && t.status !== 'Done' ? `<section class="card hb-stuck"><div class="lk-row" style="border:0;padding:0;align-items:flex-start">${c.tile('alert', 'red')}<span><b style="font-weight:500">${esc(L('stuck'))}</b><br>${esc(t.stuck.msg || '')}<br><small>${esc(dots(c.person(t.stuck.by), t.stuck.at ? fmtDate(String(t.stuck.at).slice(0, 10)) : ''))}</small></span></div>
      ${can ? `<div class="hb-act"><button class="lk-q" data-unstuck>${esc(L('notStuck'))}</button></div>` : ''}</section>` : ''}`;
  const stuckBtn = (t) => (t.stuck || t.status === 'Done' ? '' : `<button class="chip" data-stuck>${esc(L('stuck'))}</button>`);

  // ---- 1. speak ----
  const capHtml = () => { const h = H();
    return `${back()}<section class="card">${c.hd('edit', L('hubT'))}
      ${SR ? `<div><div class="label">${esc(L('micLang'))}</div><div class="lk-seg scroll-x">${[['en', 'English'], ['hi', 'हिंदी'], ['bn', 'বাংলা']].map(([k, n]) => `<button class="chip${h.lg === k ? ' on' : ''}" data-hlg="${k}" aria-pressed="${h.lg === k}">${n}</button>`).join('')}</div></div>
      <button type="button" class="hb-mic" data-hmic aria-pressed="false">\u{1F3A4}<span>${esc(L('micGo'))}</span></button>` : `<p class="muted" style="margin:0">${esc(L('noMic'))}</p>`}
      <textarea id="hbx" rows="6" maxlength="4000">${esc(h.text)}</textarea>
      ${howTo(esc(L('hHub')))}<div class="lk-foot"><button class="btn-main big" data-hmk>${esc(L('mkList'))}</button></div></section>`; };

  // ---- 2. check and send ----
  const itHtml = (it, i) => `<section class="card hb-it${it.off ? ' off' : ''}">
      <div class="hb-top"><button type="button" class="lk-box${it.off ? '' : ' on'}" data-hbt="${i}" aria-pressed="${!it.off}" aria-label="${esc(L('send'))}">${it.off ? '' : icon('check', 14)}</button>
        <input data-hbf="title" data-i="${i}" maxlength="120" value="${esc(it.title)}" aria-label="${esc(c.L('what'))}"></div>
      <div class="frow"><label>${esc(c.L('who'))}<select data-hbf="to" data-i="${i}"${it.to ? '' : ' class="hb-need"'}><option value="">${esc(L('pickP'))}</option>${c.ppl(it.to, !D().me.sa)}</select></label>
        <label>${esc(c.L('due'))}<input type="date" data-hbf="due" data-i="${i}" value="${esc(it.due || '')}" min="${esc(D().today || '')}"></label></div>
      ${it.via || it.showVia ? `<label>${esc(L('forW'))}<input data-hbf="via" data-i="${i}" maxlength="60" value="${esc(it.via || '')}"></label>` : ''}
      <div class="lk-wrap"><button type="button" class="chip${it.pri === 'Urgent' ? ' on' : ''}" data-hbu="${i}" aria-pressed="${it.pri === 'Urgent'}">${esc(c.L('urgent'))}</button>
        ${it.gate ? `<button type="button" class="chip on" data-hbg="${esc(it.gate)}" data-i="${i}" aria-pressed="true">${esc(gateName(it.gate))}</button>` : ''}
        ${it.via || it.showVia ? '' : `<button type="button" class="chip" data-hbv="${i}">+ ${esc(L('forW'))}</button>`}</div>
      ${it.gate && !own() ? `<small class="muted">${esc(L('needOk'))}</small>` : ''}${it.err ? `<small class="bad">${esc(it.err)}</small>` : ''}</section>`;
  const live = () => (H().items || []).filter((x) => !x.off && String(x.title || '').trim());
  const chkHtml = () => { const h = H(), its = h.items || [];
    return `${back()}${c.head(L('chk'), '', '')}${its.map(itHtml).join('')}
      <div class="lk-wrap"><button class="chip" data-hbadd>+ ${esc(L('add'))}</button><button class="chip" data-hbmore>\u{1F3A4} ${esc(L('more'))}</button></div>
      ${howTo(esc(L('hChk')))}<div class="lk-foot"><button class="btn-main big" data-hbsend>${esc(L('send'))} · <span data-hbn>${fmtNum(live().length)}</span></button></div>`; };

  // ---- 3. given by me ----
  const holdRow = (h) => { const st = h.status === 'Waiting' ? '' : statusChip(h.status === 'Approved' ? c.L('approved') : h.status === 'Rejected' ? c.L('rejected') : c.L('withdraw'), h.status === 'Approved' ? 'green' : h.status === 'Rejected' ? 'red' : '');
    return `<section class="card"><div class="lk-row" style="border:0;padding:0;align-items:flex-start">${c.tile('flag', h.status === 'Rejected' ? 'red' : h.status === 'Approved' ? 'green' : '')}
      <span><b style="font-weight:500">${esc(h.title)}</b><br><small>${esc(dots(c.person(h.to) + (h.via ? ' → ' + h.via : ''), gateName(h.gate), h.due ? fmtDate(h.due) : '', low(h.by) !== me() ? c.person(h.by) : '', h.test ? c.L('test') : ''))}</small>
      ${h.note ? `<br><small>“${esc(h.note)}”</small>` : ''}</span>${st}</div>
      ${h.status !== 'Waiting' ? '' : `<div class="hb-act">${own() ? `<button class="lk-q" data-hno="${esc(h.id)}">${esc(L('no'))}</button><button class="lk-q" data-hok="${esc(h.id)}">${esc(L('ok'))}</button>` : `<button class="lk-q" data-hwd="${esc(h.id)}">${esc(c.L('withdraw'))}</button>`}</div>`}</section>`; };
  const rollHtml = () => { const g = given(), wait = waiting(), dec = holds().filter((h) => h.status !== 'Waiting'), stuck = stuckList().filter((t) => low(t.by) === me() || own());
    const open = g.filter((t) => t.status !== 'Done' && !stuck.includes(t)), wk = D().today ? new Date(Date.parse(D().today) - 7 * 864e5).toISOString().slice(0, 10) : '';
    const done = (D().done_recent || []).filter((t) => low(t.by) === me() && low(t.to) !== me()).concat(g).filter((t) => t.status === 'Done' && String(t.done_at || '').slice(0, 10) >= wk);   // Done tasks are in the archive now
    const by = {}; open.forEach((t) => { const k = low(t.to); (by[k] = by[k] || []).push(t); });
    const sec = (txt, n, red) => `<div class="lk-sec"${red ? ' style="color:var(--red)"' : ''}>${esc(txt)} · ${fmtNum(n)}</div>`;
    const any = wait.length || stuck.length || open.length || done.length || dec.length;
    return `${back()}${c.head(L('given'), '', c.viewer() ? '' : `<button class="btn-main" data-hub>\u{1F3A4} ${esc(L('speak'))}</button>`)}
      ${wait.length ? sec(L('waitOk'), wait.length, true) + wait.map(holdRow).join('') : ''}
      ${stuck.length ? sec(L('stuck'), stuck.length, true) + stuck.map((t) => c.taskRow(t) + `<small class="hb-why">“${esc(t.stuck.msg || '')}”</small>`).join('') : ''}
      ${Object.keys(by).sort((a, b) => by[b].length - by[a].length).map((k) => sec(k ? c.person(k) : L('noP'), by[k].length) + by[k].map(c.taskRow).join('')).join('')}
      ${done.length ? `<details class="card" data-k="hbdone"><summary><b>${esc(L('doneWk'))} · ${fmtNum(done.length)}</b></summary>${done.map(c.taskRow).join('')}</details>` : ''}
      ${dec.length ? `<details class="card" data-k="hbdec"><summary><b>${esc(L('decided'))} · ${fmtNum(dec.length)}</b></summary>${dec.map(holdRow).join('')}</details>` : ''}
      ${any ? '' : c.empty(L('noneGiven'))}`; };
  const html = () => (S.form === 'hub' ? capHtml() : S.form === 'hubc' ? chkHtml() : rollHtml());

  // ---- words → list: the server's AI split when it is set up, else the built-in splitter ----
  async function splitRaw(text) {
    const d = D(), names = d.people.map((p) => p.n);
    if (!S.noAi) { let r = null; try { r = await fn('tidy-task', 'split', { text, people: names, lang: lang(), today: d.today }); } catch { r = null; }
      if (r && r.ok && Array.isArray(r.items) && r.items.length) return r.items.slice(0, 30).map((x) => { const said = String(x.said || x.title || '');
        const to = x.person ? matchName(x.person, d.people) : d.me.username, forU = x.for ? matchName(x.for, d.people) : '';
        return { title: String(x.title || '').slice(0, 120), to: to || '', via: x.for ? ((d.people.find((p) => p.u === forU) || {}).n || String(x.for)).slice(0, 60) : '',
          due: /^\d{4}-\d\d-\d\d$/.test(x.due || '') && x.due >= d.today ? x.due : dueOf(said, d.today), pri: x.urgent ? 'Urgent' : 'Normal',
          gate: GW[x.gate] ? x.gate : gateOf(said), said: said.slice(0, 300), pick: !to }; });
      if (r && r.msg === 'nokey') S.noAi = true; }
    return parseTasks(text, d.people, d.today, d.me.username);
  }
  const split = async (t) => (await splitRaw(t)).map((x) => ({ ...x, auto: x.gate || '' }));   // auto = what the list found by itself
  const load = async () => { if (!S.d || c.viewer()) return; const was = JSON.stringify(S.hubd || null);
    try { S.hubd = await rpc('ruh_task_hub', { p_real: viewReal() }); } catch { S.hubd = S.hubd || { holds: [] }; }
    if (JSON.stringify(S.hubd) !== was && (S.form === 'roll' || (!S.form && !S.open && S.tab === 'day')) && (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) c.draw(); };
  const fresh = async () => { await c.load(); c.draw(); };   // c.load() also re-reads the waiting list

  function wire(on, val) {
    const root = c.root, h = H();
    on('[data-hub]', () => { stopRec(); h.items = null; h.keep = []; S.form = 'hub'; S.open = ''; c.draw(); });
    on('[data-roll]', () => { stopRec(); S.form = 'roll'; S.open = ''; c.draw(); load(); });
    if (!/^(hub|hubc|roll)$/.test(S.form || '')) { wireTask(on, val); return; }
    on('[data-back]', () => { stopRec(); if (S.form === 'hubc') { S.form = 'hub'; h.items = null; h.keep = []; } else { S.form = ''; S.open = ''; } c.draw(); });
    on('[data-open]', (b) => { S.fromRoll = S.form === 'roll'; S.form = ''; S.open = b.dataset.open; c.draw(); });
    const ta = root.querySelector('#hbx'); if (ta) ta.oninput = () => { h.text = ta.value; };
    on('[data-hlg]', (b) => { stopRec(); if (ta) h.text = ta.value; h.lg = b.dataset.hlg; c.draw(); });
    on('[data-hmic]', (b) => { if (!SR || !ta) return;
      const show = (on2) => { b.classList.toggle('on', on2); b.setAttribute('aria-pressed', String(on2)); const sp = b.querySelector('span'); if (sp) sp.textContent = L(on2 ? 'micOn' : 'micGo'); };
      if (want) { stopRec(); show(false); return; }
      let base = ta.value ? ta.value.replace(/\s*$/, '') + '\n' : '';
      const go = () => { try { rec = new SR(); } catch { return show(false); }
        rec.lang = LG[h.lg] || 'en-IN'; rec.interimResults = true; rec.continuous = false;
        rec.onresult = (e) => { let fin = '', mid = ''; for (let i = 0; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript.trim() + '\n'; else mid += r[0].transcript; }
          ta.value = (base + fin + mid).slice(0, 4000); h.text = ta.value; ta.scrollTop = ta.scrollHeight; };
        rec.onerror = (e) => { if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture')) want = false; };
        rec.onend = () => { if (want && ta.isConnected) { base = ta.value ? ta.value.replace(/\s*$/, '') + '\n' : ''; go(); } else { want = false; show(false); } };   // a pause ends one task; keep listening for the next
        try { rec.start(); } catch { want = false; show(false); } };
      want = true; show(true); go(); });
    on('[data-hmk]', async (b) => { stopRec(); const text = (ta ? ta.value : h.text || '').trim(); h.text = text;
      if (!text && !h.keep.length) return toast(L('nothing'), true);
      b.disabled = true; const made = text ? await split(text) : []; b.disabled = false;
      if (!made.length && !h.keep.length) return toast(L('nothing'), true);
      h.items = h.keep.concat(made).slice(0, 30); h.keep = []; h.text = ''; S.form = 'hubc'; c.draw(); });
    // the list: typing changes the item in place (no redraw); chips redraw
    root.querySelectorAll('[data-hbf]').forEach((el) => { const f = () => { const it = (h.items || [])[+el.dataset.i]; if (!it) return; it[el.dataset.hbf] = el.value;
      if (el.dataset.hbf === 'to') el.classList.toggle('hb-need', !el.value);
      const n = root.querySelector('[data-hbn]'); if (n) n.textContent = fmtNum(live().length); }; el.oninput = f; el.onchange = f; });
    on('[data-hbt]', (b) => { const it = h.items[+b.dataset.hbt]; it.off = !it.off; c.draw(); });
    on('[data-hbu]', (b) => { const it = h.items[+b.dataset.hbu]; it.pri = it.pri === 'Urgent' ? 'Normal' : 'Urgent'; c.draw(); });
    on('[data-hbg]', (b) => { const it = h.items[+b.dataset.i], g = b.dataset.hbg;
      if (it.gate === g && it.auto === g && !own()) return;   // staff cannot switch off a payment / booking / send the list itself found
      it.gate = it.gate === g ? '' : g; c.draw(); });
    on('[data-hbv]', (b) => { h.items[+b.dataset.hbv].showVia = true; c.draw(); const el = root.querySelector(`[data-hbf="via"][data-i="${b.dataset.hbv}"]`); if (el) el.focus(); });
    on('[data-hbadd]', () => { h.items.push({ title: '', to: D().me.username, via: '', due: D().today, pri: 'Normal', gate: '', said: '' }); c.draw();
      const all = root.querySelectorAll('[data-hbf="title"]'); if (all.length) all[all.length - 1].focus(); });
    on('[data-hbmore]', () => { h.keep = h.items || []; h.items = null; h.text = ''; S.form = 'hub'; c.draw(); });
    on('[data-hbsend]', async (b) => { const list = live();
      if (!list.length) return toast(L('nothing'), true);
      if (list.some((x) => !x.to)) return toast(L('pickP'), true);
      const r = await save('ruh_task_bulk', { p: { items: list.map((x) => ({ title: String(x.title).trim(), to: x.to, via: String(x.via || '').trim(), due: x.due || '', pri: x.pri, gate: x.gate || '', said: x.said || '' })) } }, b);
      if (!r || !r.ok) { const bad = (r && r.bad) || []; bad.forEach((x) => { if (list[x.i - 1]) list[x.i - 1].err = x.msg; }); toast((r && r.msg) || 'Error', true); return c.draw(); }
      const bad = r.bad || [], left = bad.map((x) => (list[x.i - 1] ? { ...list[x.i - 1], err: (lang() === 'hi' ? x.msg_hi : lang() === 'bn' ? x.msg_bn : null) || x.msg } : null)).filter(Boolean);
      toast(dots(`${fmtNum(r.made || 0)} ${L('sentN')}`, r.held ? `${fmtNum(r.held)} ${L('heldN')}` : '', left.length ? `${fmtNum(left.length)} ${L('notSent')}` : ''), !!left.length);
      if (left.length) h.items = left; else { h.items = null; h.keep = []; h.text = ''; S.form = 'roll'; }
      await fresh(); });
    const dec = (k, what) => on(`[data-${k}]`, async (b) => { let note = '';
      if (what === 'reject') { note = prompt(L('whyNo')); if (note === null) return; } else if (what === 'withdraw' && !(await sure())) return;
      const r = await save('ruh_task_hold', { p: { id: b.dataset[k], do: what, note } }, b); toast((r && r.msg) || 'Error', !(r && r.ok)); await fresh(); });
    dec('hok', 'approve'); dec('hno', 'reject'); dec('hwd', 'withdraw');
  }
  // on an open task: Stuck (with the note box as the reason) and Not stuck now
  function wireTask(on, val) {
    if (S.fromRoll && S.open && !S.form) on('[data-back]', () => { S.fromRoll = false; S.open = ''; S.form = 'roll'; c.draw(); });
    else if (!S.open) S.fromRoll = false;
    on('[data-stuck]', async (b) => { const msg = String(val('tn') || '').trim();
      if (!msg) { toast(L('stuckWhy'), true); const el = c.root.querySelector('#tn'); if (el) el.focus(); return; }
      const r = await save('ruh_task_stuck', { p: { id: S.open, msg } }, b); toast((r && r.msg) || 'Error', !(r && r.ok)); await fresh(); });
    on('[data-unstuck]', async (b) => { const r = await save('ruh_task_stuck', { p: { id: S.open, do: 'clear' } }, b); toast((r && r.msg) || 'Error', !(r && r.ok)); await fresh(); });
  }
  return { html, wire, load, dayBar, openBits, stuckBtn, stuckChip, gateName, stop: stopRec };
}
