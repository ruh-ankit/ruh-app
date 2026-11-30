// Parcels (rulebook "Rulebook – Parcels"; server build 30 Nov 2026 night, parallel run = TEST).
// List (To send / To receive · On the way / Late / Done, search, one tap = tracking page with the number copied) · Add parcel
// (direction → slip photo → courier + tracking no. → party → city, ref, boxes, date; expected date from the courier's days)
// · Mark Delivered / Received / Returned / Lost. The phone reads the slip where it can (TextDetector); else staff type the number.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, menu } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtName } from '../../shared/format.js';
import { viewReal } from '../../shared/config.js';
import { toast, sure } from '../../shared/ui.js';
import { pickPhoto, cropPhoto, lightbox, thumbAndHash } from '../../shared/photo.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Parcels', send: 'To send', recv: 'To receive', add: 'Add parcel', way: 'On the way', late: 'Late', done: 'Done', all: 'All', search: 'Search',
    slip: 'Slip photo', camera: 'Camera', gallery: 'Gallery', courier: 'Courier', no: 'Tracking no.', party: 'Party', city: 'City', ref: 'Bill / PO no.', boxes: 'Boxes',
    sent: 'Date', save: 'Save', track: 'Track', delivered: 'Delivered', received: 'Received', returned: 'Returned', lost: 'Lost', reopen: 'On the way again',
    exp: 'Expected', back: 'Back', none: 'Nothing here', test: 'TEST', same: 'Already saved – save again?', read: 'Read from the slip', copied: 'Number copied',
    'On the way': 'On the way', Delivered: 'Delivered', Received: 'Received', Returned: 'Returned', Lost: 'Lost',
    h1: 'Photo the slip. Check courier and number. Pick the party. Save.' },
  hi: { title: 'पार्सल', send: 'भेजना', recv: 'आना है', add: 'पार्सल जोड़ें', way: 'रास्ते में', late: 'देर', done: 'पूरे', all: 'सभी', search: 'खोजें',
    slip: 'स्लिप फोटो', camera: 'कैमरा', gallery: 'गैलरी', courier: 'कूरियर', no: 'ट्रैकिंग नं.', party: 'पार्टी', city: 'शहर', ref: 'बिल / PO नं.', boxes: 'डिब्बे',
    sent: 'तारीख', save: 'सेव', track: 'ट्रैक', delivered: 'पहुँच गया', received: 'मिल गया', returned: 'वापस आया', lost: 'खो गया', reopen: 'फिर रास्ते में',
    exp: 'अनुमानित', back: 'वापस', none: 'कुछ नहीं', test: 'TEST', same: 'पहले से सेव है – फिर सेव करें?', read: 'स्लिप से पढ़ा', copied: 'नंबर कॉपी हुआ',
    'On the way': 'रास्ते में', Delivered: 'पहुँच गया', Received: 'मिल गया', Returned: 'वापस आया', Lost: 'खो गया',
    h1: 'स्लिप की फोटो लें। कूरियर और नंबर देखें। पार्टी चुनें। सेव करें।' },
  bn: { title: 'পার্সেল', send: 'পাঠাতে হবে', recv: 'আসবে', add: 'পার্সেল যোগ', way: 'পথে', late: 'দেরি', done: 'শেষ', all: 'সব', search: 'খুঁজুন',
    slip: 'স্লিপের ছবি', camera: 'ক্যামেরা', gallery: 'গ্যালারি', courier: 'কুরিয়ার', no: 'ট্র্যাকিং নং', party: 'পার্টি', city: 'শহর', ref: 'বিল / PO নং', boxes: 'বাক্স',
    sent: 'তারিখ', save: 'সেভ', track: 'ট্র্যাক', delivered: 'পৌঁছেছে', received: 'পেয়েছি', returned: 'ফেরত', lost: 'হারিয়েছে', reopen: 'আবার পথে',
    exp: 'আনুমানিক', back: 'ফিরে যান', none: 'কিছু নেই', test: 'TEST', same: 'আগেই সেভ আছে – আবার সেভ?', read: 'স্লিপ থেকে পড়া', copied: 'নম্বর কপি হয়েছে',
    'On the way': 'পথে', Delivered: 'পৌঁছেছে', Received: 'পেয়েছি', Returned: 'ফেরত', Lost: 'হারিয়েছে',
    h1: 'স্লিপের ছবি তুলুন। কুরিয়ার ও নম্বর দেখুন। পার্টি বাছুন। সেভ করুন।' },
};
const L = pick(W);

/** courier and tracking no. from the words on the slip (courier Keywords, then its number pattern, else an AWB / Docket label) */
export function readSlip(text, couriers) {
  const t = String(text || '').toUpperCase();
  const c = couriers.find((x) => x.k && String(x.k).split('|').some((k) => k && t.includes(k.trim())));
  let no = '';
  if (c && c.p) { try { const m = t.replace(/\s+/g, ' ').match(new RegExp('\\b(' + c.p + ')\\b')); if (m) no = m[1]; } catch { } }
  if (!no) { const m = t.match(/(?:AWB|DOCKET|CONSIGNMENT|TRACKING)\s*(?:NO\.?|NUMBER|#)?\s*[:\-]?\s*([A-Z0-9]{6,20})/); if (m) no = m[1]; }
  return { courier: c ? c.c : '', no };
}
const trackUrl = (c, p) => (c && c.t ? c.t.replace('{n}', encodeURIComponent(p.no || '')).replace('{c}', encodeURIComponent(p.courier || '')) : '');

export function openParcels(root, goHome, me) {
  const S = { d: LS.json('ruh.parcels'), dir: 'Send', st: 'way', q: '', f: null };
  // the server may send POs as a list or grouped by party ({party: [po, …]}): always use one flat list (crash fix, T3 23:54)
  const flat = (x) => (Array.isArray(x) ? x : x && typeof x === 'object' ? [...new Set(Object.values(x).flat().map((v) => (v && typeof v === 'object' ? v.po || v.no || v.id || '' : v)).filter(Boolean))] : []);
  const D = () => { const d = S.d || { me: {}, parcels: [], couriers: [], parties: [], pos: [] };
    return { ...d, me: d.me || {}, parcels: Array.isArray(d.parcels) ? d.parcels : [], couriers: Array.isArray(d.couriers) ? d.couriers : [], parties: Array.isArray(d.parties) ? d.parties : [], pos: flat(d.pos) }; };
  const late = (p) => p.status === 'On the way' && p.exp && p.exp < D().today;
  const listHtml = () => {
    const k = S.q.trim().toLowerCase();
    const list = D().parcels.filter((p) => p.dir === S.dir && (S.st === 'all' || (S.st === 'way' ? p.status === 'On the way' : S.st === 'late' ? late(p) : p.status !== 'On the way'))
      && (!k || `${p.party} ${p.no || ''} ${p.ref || ''}`.toLowerCase().includes(k)));
    const n = (st) => D().parcels.filter((p) => p.dir === S.dir && (st === 'way' ? p.status === 'On the way' : late(p))).length;
    return `<div class="rp-row">${[['way', 'way', n('way')], ['late', 'late', n('late')], ['done', 'done'], ['all', 'all']].map(([v, w, c]) => `<button class="chip${S.st === v ? ' on' : ''}" data-st="${v}">${esc(L(w))}${c ? ' · ' + c : ''}</button>`).join('')}</div>
      ${D().me.can_add ? `<button class="btn-main big" data-new>${esc(L('add'))}</button>` : ''}
      <input id="pq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${list.map((p) => { const c = D().couriers.find((x) => x.c === p.courier); const url = trackUrl(c, p);
        return listCard({ title: `${p.thumb ? `<img src="${esc(p.thumb)}" alt="" data-slip="${esc(p.id)}" style="width:44px;height:56px;object-fit:cover;border-radius:6px">` : ''} <b>${esc(fmtName(p.party))}</b>`,
          status: (p.test ? statusChip(L('test'), 'amber') : '') + statusChip(late(p) ? L('late') : L(p.status) || p.status, late(p) ? 'red' : p.status === 'On the way' ? '' : 'green'),
          sub: dots(esc(p.courier || ''), esc(p.no || ''), p.city ? esc(fmtName(p.city)) : '', p.ref ? esc(p.ref) : '', p.boxes ? `${fmtNum(p.boxes)} ${esc(L('boxes'))}` : '',
            p.sent ? esc(fmtDate(p.sent)) : '', p.status === 'On the way' && p.exp ? `${esc(L('exp'))} ${esc(fmtDate(p.exp))}` : ''),
          main: url ? `<a class="btn-main" target="_blank" rel="noopener" href="${esc(url)}" data-copy="${esc(p.no || '')}">${esc(L('track'))}</a>` : '',
          menu: p.test && D().me.can_add ? menu('p' + p.id, p.status === 'On the way'
            ? (p.dir === 'Send' ? ['Delivered', 'Returned', 'Lost'] : ['Received', 'Returned', 'Lost']).map((s) => ({ label: L(s), attr: `data-mark="${esc(p.id)}" data-s="${s}"` }))
            : D().me.sa ? [{ label: L('reopen'), attr: `data-reopen="${esc(p.id)}"` }] : []) : '' }); }).join('') || `<div class="card muted">${esc(L('none'))}</div>`}
      ${howTo(esc(L('h1')))}`;
  };
  const formHtml = () => { const f = S.f; const d = D();
    return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(L('add'))}</h3>
      <div class="row2">${[['Send', 'send'], ['Receive', 'recv']].map(([v, w]) => `<button class="big${f.dir === v ? ' btn-main' : ''}" data-fdir="${v}">${esc(L(w))}</button>`).join('')}</div>
      <label>${esc(L('slip'))}</label>${f.thumb ? `<img src="${esc(f.thumb)}" alt="" style="max-width:160px;border-radius:8px">` : ''}
      <div class="row2"><button class="big" data-cam="1">${esc(L('camera'))}</button><button class="big" data-cam="0">${esc(L('gallery'))}</button></div>
      ${f.read ? `<div class="muted">✓ ${esc(L('read'))}</div>` : ''}
      <label>${esc(L('courier'))}<select id="fc"><option value=""></option>${d.couriers.map((c) => `<option${f.courier === c.c ? ' selected' : ''}>${esc(c.c)}</option>`).join('')}</select></label>
      <label>${esc(L('no'))}<input id="fn" maxlength="30" value="${esc(f.no || '')}" autocapitalize="characters"></label>
      <label>${esc(L('party'))}<input id="fp" list="pl" maxlength="80" value="${esc(f.party || '')}"><datalist id="pl">${d.parties.map((p) => `<option value="${esc(p.n)}">${esc(p.t)}${p.city ? ' · ' + esc(p.city) : ''}</option>`).join('')}</datalist></label>
      <div class="frow"><label>${esc(L('city'))}<input id="fci" maxlength="40" value="${esc(f.city || '')}"></label><label>${esc(L('ref'))}<input id="fr" list="pol" maxlength="40" value="${esc(f.ref || '')}"><datalist id="pol">${d.pos.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label></div>
      <div class="frow"><label>${esc(L('boxes'))}<input id="fb" type="number" inputmode="numeric" min="1" value="${esc(f.boxes || '1')}"></label><label>${esc(L('sent'))}<input id="fd" type="date" value="${esc(f.sent || d.today)}" max="${esc(d.today)}"></label></div>
      ${f.same ? `<div class="bad">${esc(L('same'))}</div>` : ''}
      <button class="btn-main big" data-fsave>${esc(L('save'))}</button></section>`; };
  const draw = () => {
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'pch' }) +
      navHtml([{ key: 'Send', name: L('send'), ic: 'give', n: D().parcels.filter((p) => p.dir === 'Send' && late(p)).length }, { key: 'Receive', name: L('recv'), ic: 'receive', n: D().parcels.filter((p) => p.dir === 'Receive' && late(p)).length }], S.dir) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>' : S.f ? formHtml() : listHtml()}</main>`;
    setTitle('Parcels', S.f ? 'Add' : S.dir);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const keep = () => { if (!S.f) return; Object.assign(S.f, { courier: val('fc'), no: val('fn'), party: val('fp'), city: val('fci'), ref: val('fr'), boxes: val('fb'), sent: val('fd') }); };
    on('#pch', () => goHome());
    on('[data-tab]', (b) => { S.dir = b.dataset.tab; S.f = null; draw(); });
    on('[data-dir]', (b) => { S.dir = b.dataset.dir; draw(); });
    on('[data-st]', (b) => { S.st = b.dataset.st; draw(); });
    on('[data-new]', () => { S.f = { dir: S.dir }; draw(); });
    on('[data-back]', () => { S.f = null; draw(); });
    on('[data-fdir]', (b) => { keep(); S.f.dir = b.dataset.fdir; draw(); });
    on('[data-copy]', (b) => { try { navigator.clipboard.writeText(b.dataset.copy); toast(L('copied')); } catch { } });
    on('[data-slip]', async (b) => { try { lightbox(await rpc('ruh_parcel_slip', { p_id: b.dataset.slip })); } catch { } });
    on('[data-cam]', async (b) => { keep(); const raw = await pickPhoto(b.dataset.cam === '1'); if (!raw) return; const cut = await cropPhoto(raw); if (!cut) return;
      const th = await thumbAndHash(cut); S.f.slip = cut; S.f.thumb = th.thumb;
      try { if ('TextDetector' in window) { const img = new Image(); img.src = cut; await img.decode(); const words = (await new window.TextDetector().detect(img)).map((x) => x.rawValue).join(' ');
        const r = readSlip(words, D().couriers); if (r.courier) S.f.courier = r.courier; if (r.no) S.f.no = r.no; S.f.read = !!(r.courier || r.no); } } catch { /* the person types it */ }
      draw(); });
    const fp = root.querySelector('#fp'); if (fp) fp.onchange = () => { const p = D().parties.find((x) => x.n === fp.value); const ci = root.querySelector('#fci'); if (p && p.city && ci && !ci.value) ci.value = p.city; };
    on('[data-fsave]', async (b) => { keep(); const f = S.f; const p = D().parties.find((x) => x.n === f.party);
      const r = await save('ruh_parcel_save', { p: { dir: f.dir, party: f.party, ptype: p ? p.t : 'Other', city: f.city, courier: f.courier, no: f.no, ref: f.ref, boxes: f.boxes, sent: f.sent,
        slip: f.slip || '', thumb: f.thumb || '', force: !!f.same } }, b);
      if (r && r.same && !f.same) { f.same = true; draw(); return; }
      if (r && r.ok) { toast(r.msg); S.f = null; S.dir = f.dir; S.st = 'way'; await load(); } else toast((r && r.msg) || 'Error', true); });
    on('[data-mark]', async (b) => { if (!(await sure())) return; const r = await save('ruh_parcel_save', { p: { do: 'mark', id: b.dataset.mark, status: b.dataset.s } }, b); if (r && r.ok) { toast(r.msg); await load(); } else toast((r && r.msg) || 'Error', true); });
    on('[data-reopen]', async (b) => { const r = await save('ruh_parcel_save', { p: { do: 'reopen', id: b.dataset.reopen } }, b); if (r && r.ok) { toast(r.msg); await load(); } else toast((r && r.msg) || 'Error', true); });
    const pq = root.querySelector('#pq'); if (pq) pq.oninput = () => { S.q = pq.value; draw(); const n = root.querySelector('#pq'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const load = async () => { try { S.d = await rpc('ruh_parcels_home', { p_real: viewReal() }); LS.put('ruh.parcels', S.d); } catch { } if (!typing() && !S.f) draw(); else if (!S.f) draw(); };
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#pch')) return clearInterval(timer); if (!S.f && !typing()) load(); }, 20000);
}
