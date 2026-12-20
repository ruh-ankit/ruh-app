// Production — close / reopen (live shortClose, reopenPart, forceClose, cancelJob, reopenJob).
// Design tab → open a lot → "Close / reopen ▾". Per part: Close (short) / Reopen; per colour: Close colour / Reopen;
// the whole lot: Force close (dispute) / Cancel lot (only when no goods moved) / Reopen lot.
// The Super Admin's change is done at once; anyone else's goes to the Super Admin as a request (Quality tab → Requests).
// Reasons are picked from a list (words only for "Other"). The server (Edge Function production, do=close) runs the live code again.
import { save as saveOnce, saveDoor } from '../../shared/save.js';
import { fn } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { unitText, fmtName } from '../../shared/format.js';

const WHY = {
  shortClose: ['Karigar returned less', 'Lost by karigar', 'Fabric short', 'Not needed any more', 'Damaged', 'Other'],   // 'Lost by karigar': four-gate flow, 20 Dec 2026 — recorded only, no charge is worked out
  forceClose: ['Karigar dispute', 'Supplier dispute', 'Order stopped', 'Other'],
  cancelJob: ['Made by mistake', 'Same lot twice', 'Order stopped', 'Other'] };
const W = {
  en: { menu: 'Close / reopen', closePart: 'Close', reopen: 'Reopen', closeCol: 'Close colour', force: 'Force close lot', cancelLot: 'Cancel lot', reopenLot: 'Reopen lot',
    why: 'Why?', words: 'A few words', save: 'Save', saveAsk: 'Send to Super Admin', back: 'Back', pick: 'Pick the reason', write: 'Write a few words',
    sent: 'Sent to the Super Admin.', done: 'Done.', err: 'Could not save. Please try again.', sure: 'Sure?', closed: 'closed', whole: 'whole colour', sh: 'short',
    st: { Open: 'Open', 'Short Closed': 'Closed', Cancelled: 'Cancelled', 'Force Closed': 'Force closed' },
    why_: { 'Karigar returned less': 'Karigar gave less', 'Lost by karigar': 'Lost by karigar', 'Fabric short': 'Fabric short', 'Not needed any more': 'Not needed any more', Damaged: 'Damaged',
      'Karigar dispute': 'Karigar dispute', 'Supplier dispute': 'Supplier dispute', 'Order stopped': 'Order stopped', 'Made by mistake': 'Made by mistake',
      'Same lot twice': 'Same lot twice', Other: 'Other' } },
  hi: { menu: 'बंद / फिर खोलें', closePart: 'बंद करें', reopen: 'फिर खोलें', closeCol: 'रंग बंद करें', force: 'लॉट ज़बरदस्ती बंद', cancelLot: 'लॉट रद्द', reopenLot: 'लॉट फिर खोलें',
    why: 'क्यों?', words: 'थोड़ा लिखें', save: 'सेव', saveAsk: 'सुपर एडमिन को भेजें', back: 'वापस', pick: 'कारण चुनें', write: 'थोड़ा लिखें',
    sent: 'सुपर एडमिन को भेज दिया।', done: 'हो गया।', err: 'सेव नहीं हुआ। फिर से कोशिश करें।', sure: 'पक्का?', closed: 'बंद', whole: 'पूरा रंग', sh: 'कम',
    st: { Open: 'खुला', 'Short Closed': 'बंद', Cancelled: 'रद्द', 'Force Closed': 'ज़बरदस्ती बंद' },
    why_: { 'Karigar returned less': 'कारीगर ने कम दिया', 'Lost by karigar': 'कारीगर से खो गया', 'Fabric short': 'कपड़ा कम', 'Not needed any more': 'अब ज़रूरत नहीं', Damaged: 'खराब हो गया',
      'Karigar dispute': 'कारीगर से झगड़ा', 'Supplier dispute': 'सप्लायर से झगड़ा', 'Order stopped': 'ऑर्डर बंद', 'Made by mistake': 'गलती से बना',
      'Same lot twice': 'एक ही लॉट दो बार', Other: 'और कुछ' } },
  bn: { menu: 'বন্ধ / আবার খুলুন', closePart: 'বন্ধ করুন', reopen: 'আবার খুলুন', closeCol: 'রং বন্ধ করুন', force: 'লট জোর করে বন্ধ', cancelLot: 'লট বাতিল', reopenLot: 'লট আবার খুলুন',
    why: 'কেন?', words: 'একটু লিখুন', save: 'সেভ', saveAsk: 'সুপার অ্যাডমিনকে পাঠান', back: 'ফিরে যান', pick: 'কারণ বাছুন', write: 'একটু লিখুন',
    sent: 'সুপার অ্যাডমিনকে পাঠানো হয়েছে।', done: 'হয়ে গেছে।', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', sure: 'নিশ্চিত?', closed: 'বন্ধ', whole: 'পুরো রং', sh: 'কম',
    st: { Open: 'খোলা', 'Short Closed': 'বন্ধ', Cancelled: 'বাতিল', 'Force Closed': 'জোর করে বন্ধ' },
    why_: { 'Karigar returned less': 'কারিগর কম দিয়েছে', 'Lost by karigar': 'কারিগরের কাছে হারিয়েছে', 'Fabric short': 'কাপড় কম', 'Not needed any more': 'আর দরকার নেই', Damaged: 'নষ্ট হয়েছে',
      'Karigar dispute': 'কারিগরের সাথে ঝামেলা', 'Supplier dispute': 'সাপ্লায়ারের সাথে ঝামেলা', 'Order stopped': 'অর্ডার বন্ধ', 'Made by mistake': 'ভুল করে তৈরি',
      'Same lot twice': 'একই লট দুবার', Other: 'অন্য কিছু' } },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (n) => Math.round(n * 1000) / 1000;
const kOf = (s, c, l) => (l ? s + '|L|' + l : s + '|S|' + c);
// Ankit 15 Dec: a short-close preview — planned − good and the % that would be written off. DISPLAY ONLY; the server (do=close) still computes and writes the real short_qty.
function shortInfo(b, cid, lid) {
  if (!b || !b.res) return null;
  let planned = 0, good = 0;
  if (lid) {
    const stages = (b.job.stages && b.job.stages.length) ? b.job.stages : [];
    let o = null; stages.forEach((s) => { const u = b.res.units[kOf(s, cid, lid)]; if (u) o = u; });
    if (o) { planned = Number(o.need) || 0; good = Math.max(0, Number(o.G) || 0); }
    else { const l = (b.lines || []).find((x) => x.id === lid); planned = l ? Number(l.qty) || 0 : 0; }
  } else {
    const c = (b.cols || []).find((x) => x.id === cid); planned = c ? Number(c.lot) || 0 : 0;
    good = Math.max(0, (b.res.cols[cid] ? Number(b.res.cols[cid].ready) : 0) || 0);
  }
  if (!(planned > 0)) return null;
  const short = r3(Math.max(0, planned - good));
  return { planned: r3(planned), short, pct: Math.round(short / planned * 100) };
}
const shTag = (info, uom) => (info && info.short > 0 ? ` · <span style="color:var(--red)">≈${info.pct}% ${L('sh')} (${info.short}${uom ? ' ' + esc(unitText(uom)) : ''})</span>` : '');

// open menu (lot no.), the form being filled { job, action, cid, lid, why, note, busy, msg }, last message per lot
let open = '', F = null, done = { job: '', msg: '' };

const btn = (cls, data, text, red) => `<button class="${cls}" ${Object.keys(data).map((k) => `data-${k}="${esc(data[k])}"`).join(' ')}
  style="height:44px;${red ? 'color:var(--red);border-color:var(--red)' : ''}">${esc(text)}</button>`;

function formHtml(isSA) {
  const list = WHY[F.action], R = L('why_');
  return `<div style="display:grid;gap:8px;margin-top:6px;padding:8px;border:1px solid var(--sand);border-radius:10px">
    ${list ? `<b>${L('why')}</b><div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${list.map((w) =>
      `<button class="chip clw ${F.why === w ? 'on' : ''}" data-w="${esc(w)}" style="height:44px">${esc(R[w])}</button>`).join('')}</div>
      ${F.why === 'Other' ? `<input id="cln" placeholder="${L('words')}" maxlength="200" value="${esc(F.note)}">` : ''}<b>${L('sure')}</b>` : `<b>${L('sure')}</b>`}
    ${F.msg ? `<div class="msg">${esc(F.msg)}</div>` : ''}
    <div style="display:flex;gap:8px"><button class="clb" style="flex:1;height:52px">${L('back')}</button>
      <button class="btn-main cls" style="flex:2;height:52px" ${F.busy ? 'disabled' : ''}>${isSA ? L('save') : L('saveAsk')}</button></div></div>`;
}
const here = (a, cid, lid) => F && F.action === a && F.cid === (cid || '') && F.lid === (lid || '');

/** The close / reopen block under one lot (bundle b from data.js). Viewers do not get it. */
export function closeHtml(b, isSA, canWrite, canLot = true) {
  if (!b || !canWrite) return '';
  const no = b.job.no, S = L('st'), status = b.job.status;
  const msg = done.job === no && done.msg ? `<div class="msg">${esc(done.msg)}</div>` : '';
  if (open !== no) return `<div data-cl="${esc(no)}" style="margin-top:6px">${msg}<button class="clm" style="height:44px">${L('menu')} ▾</button></div>`;
  const shut = status === 'Force Closed' || status === 'Cancelled';
  let h = `<div data-cl="${esc(no)}" style="margin-top:6px;display:grid;gap:6px">${msg}<button class="clm" style="height:44px">${L('menu')} ▴</button>`;
  if (shut) {
    h += `<div><b>${esc(S[status] || status)}</b>${b.job.reason ? ' · ' + esc(b.job.reason) : ''}</div>`;
    h += here('reopenJob') ? formHtml(isSA) : btn('cla', { a: 'reopenJob' }, L('reopenLot'));
    return h + '</div>';
  }
  b.cols.forEach((c) => {
    h += `<div style="border-top:1px solid var(--sand);padding-top:6px"><b>${esc(c.name)}</b> · ${esc(S[c.status] || c.status)}${c.status === 'Open' ? shTag(shortInfo(b, c.id, ''), 'PCS') : ''}`;
    h += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">`;
    if (c.status === 'Open') h += here('shortClose', c.id, '') ? '' : btn('cla', { a: 'shortClose', c: c.id }, L('closeCol') + ' (' + L('whole') + ')', true);
    else h += here('reopenPart', c.id, '') ? '' : btn('cla', { a: 'reopenPart', c: c.id }, L('reopen'));
    h += `</div>${here('shortClose', c.id, '') || here('reopenPart', c.id, '') ? formHtml(isSA) : ''}`;
    if (c.status === 'Open') b.lines.filter((l) => l.cid === c.id).forEach((l) => {
      h += `<div style="display:flex;gap:8px;align-items:center;margin-top:4px"><span style="flex:1">${esc(fmtName(l.part))} · ${l.qty} ${esc(unitText(l.uom))} · ${esc(S[l.status] || l.status)}${l.status === 'Short Closed' && l.shortQty ? ' (' + l.shortQty + ' ' + L('closed') + ')' : ''}${l.status === 'Open' ? shTag(shortInfo(b, c.id, l.id), l.uom) : ''}</span>
        ${here('shortClose', c.id, l.id) || here('reopenPart', c.id, l.id) ? '' : l.status === 'Open' ? btn('cla', { a: 'shortClose', c: c.id, l: l.id }, L('closePart'), true)
          : btn('cla', { a: 'reopenPart', c: c.id, l: l.id }, L('reopen'))}</div>
        ${here('shortClose', c.id, l.id) || here('reopenPart', c.id, l.id) ? formHtml(isSA) : ''}`;
    });
    h += '</div>';
  });
  const moved = b.moves.some((m) => m.qty > 0);
  // H8 look: plain staff (below Manager) do not get Force close / Cancel lot; they use "Ask to fix" on an entry. Managers still ask the Super Admin.
  if (!canLot) return h + '</div>';
  h += `<div style="display:flex;gap:6px;flex-wrap:wrap;border-top:1px solid var(--sand);padding-top:6px">
    ${here('forceClose') ? '' : btn('cla', { a: 'forceClose' }, L('force'), true)}
    ${moved || here('cancelJob') ? '' : btn('cla', { a: 'cancelJob' }, L('cancelLot'), true)}</div>
    ${here('forceClose') || here('cancelJob') ? formHtml(isSA) : ''}`;
  return h + '</div>';
}

/** The 3rd short-close place (Ankit): one open line on the Due list. Reuses the same .cla button, form and server do=close + role gate as closeHtml. */
export function lineCloseHtml(b, cid, lid, isSA, canWrite) {
  if (!b || !canWrite) return '';
  const on = here('shortClose', cid, lid);
  return `<div data-cl="${esc(b.job.no)}" class="pr-lcl" style="margin-top:4px">${on ? formHtml(isSA) : btn('cla', { a: 'shortClose', c: cid, l: lid || '' }, L('closePart') + ' (' + L('sh') + ')', true)}</div>`;
}

/** Buttons. redraw() draws the screen again; reload() asks the server for fresh data. */
export function bindClose(root, redraw, reload) {
  const job = (b) => b.closest('[data-cl]').dataset.cl;
  root.querySelectorAll('.clm').forEach((b) => b.onclick = () => { const j = job(b); open = open === j ? '' : j; F = null; done = { job: '', msg: '' }; redraw(); });
  root.querySelectorAll('.cla').forEach((b) => b.onclick = () => {
    F = { job: job(b), action: b.dataset.a, cid: b.dataset.c || '', lid: b.dataset.l || '', why: '', note: '', busy: false, msg: '' }; redraw(); });
  root.querySelectorAll('.clw').forEach((b) => b.onclick = () => { F.why = b.dataset.w; F.msg = ''; redraw(); });
  root.querySelectorAll('.clb').forEach((b) => b.onclick = () => { F = null; redraw(); });
  const n = root.querySelector('#cln'); if (n) n.oninput = () => { F.note = n.value; };
  root.querySelectorAll('.cls').forEach((b) => b.onclick = async () => {
    if (WHY[F.action]) {
      if (!F.why) { F.msg = L('pick'); redraw(); return; }
      if (F.why === 'Other' && !F.note.trim()) { F.msg = L('write'); redraw(); return; }
    }
    F.busy = true; F.msg = ''; redraw();
    try {
      const r = await saveDoor('production', 'close', { action: F.action, job: F.job, cid: F.cid, lid: F.lid, why: F.why, note: F.note });
      if (r && r.ok) { done = { job: F.job, msg: r.fixRequested ? L('sent') : L('done') }; F = null; await reload(); return; }
      F.busy = false; F.msg = (r && r.msg) || L('err');
    } catch { F.busy = false; F.msg = L('err'); }
    redraw();
  });
}
