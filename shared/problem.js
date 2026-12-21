// RUH SHELL — "Report problem" on every screen (Ankit 30 Nov 2026 18:20, parallel run).
// Staff: tap ⚑ → pick a reason → (photo, if they like) → Send. App, screen, user, device, language and version go
// with it by themselves. Super Admin: the Problems list (open first), each one marked Done with what changed.
import { rpc } from './auth.js';
import { save } from './save.js';
import { pick, lang } from './words.js';
import { pickPhoto, lightbox } from './photo.js';
import { fmtDate, fmtTime } from './format.js';

const W = {
  en: { btn: 'Problem', title: 'Report a problem', why: 'What went wrong?', photo: '📷 Add photo', photoOn: '✓ Photo added', send: 'Send', cancel: 'Cancel',
    r1: 'Wrong number', r2: 'Blank / stuck', r3: 'Cannot save', r4: 'Something missing', r5: 'Wrong name or photo', r6: 'Too slow', r7: 'Other',
    list: 'Problems', open: 'Open', done: 'Done', notp: 'Not a problem', what: 'What changed?', none: 'No open problems', all: 'Show all', by: 'by' },
  hi: { btn: 'समस्या', title: 'समस्या बताएँ', why: 'क्या गड़बड़ हुई?', photo: '📷 फोटो जोड़ें', photoOn: '✓ फोटो जुड़ी', send: 'भेजें', cancel: 'रहने दें',
    r1: 'गलत नंबर', r2: 'खाली / अटका', r3: 'सेव नहीं होता', r4: 'कुछ नहीं दिख रहा', r5: 'गलत नाम या फोटो', r6: 'बहुत धीमा', r7: 'और कुछ',
    list: 'समस्याएँ', open: 'खुली', done: 'हो गया', notp: 'समस्या नहीं', what: 'क्या बदला?', none: 'कोई खुली समस्या नहीं', all: 'सब दिखाएँ', by: '' },
  bn: { btn: 'সমস্যা', title: 'সমস্যা জানান', why: 'কী ভুল হয়েছে?', photo: '📷 ছবি দিন', photoOn: '✓ ছবি দেওয়া হয়েছে', send: 'পাঠান', cancel: 'থাক',
    r1: 'ভুল সংখ্যা', r2: 'ফাঁকা / আটকে', r3: 'সেভ হয় না', r4: 'কিছু নেই', r5: 'ভুল নাম বা ছবি', r6: 'খুব ধীর', r7: 'অন্য কিছু',
    list: 'সমস্যা', open: 'খোলা', done: 'হয়ে গেছে', notp: 'সমস্যা নয়', what: 'কী বদলানো হলো?', none: 'কোনো খোলা সমস্যা নেই', all: 'সব দেখান', by: '' },
};
const L = pick(W);
const REASONS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** where the person is: "Ruh - PO - All POs" → app "PO", screen "All POs #po" */
export function where(title = document.title, hash = location.pathname) {
  const parts = String(title).replace(/^TEST - /, '').split(' - ').filter((x) => x && x !== 'Ruh');
  return { app: parts[0] || 'Home', screen: [parts.slice(1).join(' - '), hash].filter(Boolean).join(' ') || 'Home' };
}
/** shrink a photo to a small JPEG (longest side 900 px) */
async function small(src) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6);
}

const W2 = { en: { note: 'Say what (optional)', sent: '✓ Sent. Thank you.' }, hi: { note: 'क्या हुआ, लिखें (चाहें तो)', sent: '✓ भेज दिया। धन्यवाद।' },
  bn: { note: 'কী হয়েছে লিখুন (চাইলে)', sent: '✓ পাঠানো হয়েছে। ধন্যবাদ।' } };
const L2 = (k) => (W2[lang()] || W2.en)[k] || W2.en[k];
function sheet() {
  if (document.querySelector('.rp-ov')) return;   // one box at a time
  const here = where();
  let reason = '', photo = '', note = '';
  const ov = document.createElement('div'); ov.className = 'rp-ov noprint';
  const draw = () => {
    ov.innerHTML = `<div class="rp-box card" role="dialog" aria-label="${esc(L('title'))}"><h3>⚑ ${esc(L('title'))}</h3>
      <div class="label">${esc(L('why'))}</div>
      <div class="rp-grid">${REASONS.map((r) => `<button class="big ${reason === r ? 'btn-main' : ''}" data-r="${r}">${esc(L(r))}</button>`).join('')}</div>
      <textarea id="rp-note" rows="2" maxlength="300" placeholder="${esc(L2('note'))}">${esc(note)}</textarea>
      <button class="big" data-ph>${esc(photo ? L('photoOn') : L('photo'))}</button>
      <div class="rp-row"><button class="big" data-x>${esc(L('cancel'))}</button><button class="btn-main big" data-send ${reason ? '' : 'disabled'}>${esc(L('send'))}</button></div>
      <div class="rp-msg" aria-live="polite"></div></div>`;
    const nt = ov.querySelector('#rp-note'); nt.oninput = () => { note = nt.value; };
    ov.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { reason = b.dataset.r; draw(); if (reason === 'r7') ov.querySelector('#rp-note').focus(); });
    ov.querySelector('[data-x]').onclick = () => ov.remove();
    ov.querySelector('[data-ph]').onclick = async () => { const p = await pickPhoto(false); if (p) { try { photo = await small(p); } catch { photo = ''; } draw(); } };
    ov.querySelector('[data-send]').onclick = async (e) => {
      const msg = ov.querySelector('.rp-msg');
      try {
        const r = await save('ruh_problem_add', { p: { app: here.app, screen: here.screen, reason: W.en[reason], photo, note: note.trim(),
          device: `${innerWidth}px ${navigator.userAgent.match(/Android|iPhone|iPad|Windows|Mac/)?.[0] || ''}`.trim(),
          lang: lang(), version: (globalThis.RUH_CACHE || '') } }, e.currentTarget);
        if (r && r.ok) { msg.textContent = L2('sent'); setTimeout(() => ov.remove(), 1500); } else msg.textContent = (r && r.msg) || '!';
      } catch { msg.textContent = '!'; }
    };
  };
  draw(); document.body.appendChild(ov);
}

/** the ⚑ button, once, on every screen after sign-in (hidden on the sign-in screens and in print) */
export function installProblemButton(signedIn, home) {
  let b = document.getElementById('rp-btn');
  if (!b) { b = document.createElement('button'); b.id = 'rp-btn'; b.className = 'rp-btn noprint'; b.onclick = sheet; }
  // lead 03:40: "Report a problem" lives in the avatar menu of the shared header (data-report). The ⚑ button stays only in the red TEST
  // bar; a screen with a header but no menu gets a small flag in its header; a screen with no header keeps the small floating button.
  const menuItem = !home && document.querySelector('#app header.top [data-report]');
  const hdr = !home && !menuItem && (document.querySelector('#app header.top .rh-right') || document.querySelector('#app header.top'));
  const want = home || hdr || document.body;
  if (b.parentElement !== want) { const me = hdr && hdr.querySelector(':scope > .rmenu'); if (me) want.insertBefore(b, me); else want.appendChild(b); }
  b.classList.toggle('rp-float', !home && !hdr && !menuItem); b.classList.toggle('rp-hdr', !!hdr);
  const mode = (hdr ? 'h' : 'b') + lang();
  if (b.dataset.mode !== mode) { b.dataset.mode = mode; b.innerHTML = hdr ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/></svg>' : '⚑ ' + esc(L('btn'));
    b.setAttribute('aria-label', L('title')); b.title = L('title'); }
  const hide = !signedIn() || !!menuItem; if (b.hidden !== hide) b.hidden = hide;
}
// the avatar menu item (shared header) opens the same Report a problem box
try { document.addEventListener('click', (e) => { const m = e.target.closest && e.target.closest('[data-report]'); if (m) { e.preventDefault(); sheet(); } }); } catch { }

// ---------- Super Admin: Problems list ----------
export async function problemCount() { try { const r = await rpc('ruh_problems', { p_all: false }); return r ? r.open : 0; } catch { return 0; } }
export async function openProblems(root, back) {
  let all = false, data = null;
  const when = (d) => fmtDate(String(d).slice(0, 10)) + ' ' + fmtTime(d);
  const draw = () => {
    const rows = data ? data.rows : [];
    root.innerHTML = `<header class="top"><button data-goback id="pb">←</button><span class="ttl">⚑ ${esc(L('list'))}</span>
        <span class="label">${data ? data.open : ''} ${esc(L('open'))}</span></header>
      <main style="padding:12px;max-width:760px;margin:0 auto;display:grid;gap:10px">
      ${!data ? '…' : rows.length ? rows.map((x) => `<div class="card lc" data-id="${x.id}">
        <div class="lc-1"><b>${esc(x.app)} · ${esc(L(REASONS.find((r) => W.en[r] === x.reason) || 'r7'))}</b>
          <span class="st ${x.status === 'Open' ? 'red' : 'green'}">${esc(x.status === 'Open' ? L('open') : x.status === 'Done' ? L('done') : L('notp'))}</span></div>
        <div class="lc-2 muted">${esc(x.screen)} · ${esc(x.name)} · ${esc(when(x.created_at))} · ${esc(x.device || '')}</div>
        ${x.fixed_note ? `<div class="lc-2">✓ ${esc(x.fixed_note)}</div>` : ''}
        <div class="rp-row">${x.has_photo ? `<button data-pic="${x.id}">📷</button>` : ''}
          ${x.status === 'Open' ? `<button class="btn-main" data-done="${x.id}">${esc(L('done'))}</button><button data-notp="${x.id}">${esc(L('notp'))}</button>` : ''}</div></div>`).join('')
        : `<div class="card">${esc(L('none'))}</div>`}
      ${data && !all ? `<button data-all>${esc(L('all'))}</button>` : ''}</main>`;
    root.querySelector('#pb').onclick = back;
    const a = root.querySelector('[data-all]'); if (a) a.onclick = () => { all = true; load(); };
    root.querySelectorAll('[data-pic]').forEach((b) => b.onclick = async () => { const p = await rpc('ruh_problem_photo', { p_id: b.dataset.pic }); if (p) lightbox(p); });
    const done = async (id, status, what, btn) => { await save('ruh_problem_done', { p: { id, status, what } }, btn); load(); };
    root.querySelectorAll('[data-notp]').forEach((b) => b.onclick = (e) => done(b.dataset.notp, 'Not a problem', '', e.currentTarget));
    root.querySelectorAll('[data-done]').forEach((b) => b.onclick = () => {   // Done: one line "what changed", then Save
      const row = b.parentElement; const id = b.dataset.done;
      row.innerHTML = `<input class="rp-what" placeholder="${esc(L('what'))}" aria-label="${esc(L('what'))}"><button class="btn-main" data-ok>${esc(L('done'))}</button>`;
      const inp = row.querySelector('input'); inp.focus();
      row.querySelector('[data-ok]').onclick = (e) => { if (inp.value.trim()) done(id, 'Done', inp.value.trim(), e.currentTarget); else inp.focus(); };
    });
  };
  const load = async () => { try { data = await rpc('ruh_problems', { p_all: all }); } catch { data = { open: 0, rows: [] }; } draw(); };
  draw(); load();
}
