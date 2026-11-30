// RUH SHELL — "Possible duplicates" (common points §9, Ankit 30 Nov 2026 13:05), Super Admin only, in every app that saves.
// Both rows side by side; "Cancel duplicate" asks once more, then the extra row goes to Archive (still searchable);
// "Keep both" closes the case. Nothing is ever deleted. Data: public.ruh_dups(app) / ruh_dup_decide (through save()).
import { rpc } from './auth.js';
import { esc } from './core.js';
import { fmtDate, fmtNum, fmtName, unitText } from './format.js';
import { pick } from './words.js';
import { save } from './save.js';
import { statusChip, menu } from './clean.js';

const W = {
  en: { title: 'Possible duplicates', none: 'No possible duplicates. All clear.', cancel: 'Cancel duplicate', keep: 'Keep both', sure: 'Cancel the second row? It goes to Archive and can be brought back.',
    yes: 'Yes, cancel it', no: 'No', first: 'First', second: 'Looks extra', open: 'Open', Cancelled: 'Cancelled', Kept: 'Kept', sheet: 'This row is in the Google sheet: also cancel it there.', loading: 'Loading…', err: 'Could not load. Please try again.' },
  hi: { title: 'शायद दो बार चढ़ा', none: 'कोई दोहरी एंट्री नहीं। सब ठीक।', cancel: 'दूसरी एंट्री रद्द करें', keep: 'दोनों रखें', sure: 'दूसरी लाइन रद्द करें? यह आर्काइव में जाएगी और वापस लाई जा सकती है।',
    yes: 'हाँ, रद्द करें', no: 'नहीं', first: 'पहली', second: 'ज़्यादा लगती है', open: 'खुला', Cancelled: 'रद्द', Kept: 'रखी', sheet: 'यह लाइन गूगल शीट में है: वहाँ भी रद्द करें।', loading: 'लोड हो रहा है…', err: 'लोड नहीं हुआ। फिर कोशिश करें।' },
  bn: { title: 'সম্ভবত দুবার উঠেছে', none: 'কোনো দুবার এন্ট্রি নেই। সব ঠিক।', cancel: 'দ্বিতীয়টি বাতিল', keep: 'দুটোই রাখুন', sure: 'দ্বিতীয় লাইন বাতিল করবেন? এটি আর্কাইভে যাবে, ফেরত আনা যায়।',
    yes: 'হ্যাঁ, বাতিল', no: 'না', first: 'প্রথম', second: 'বেশি মনে হচ্ছে', open: 'খোলা', Cancelled: 'বাতিল', Kept: 'রাখা', sheet: 'এই লাইন গুগল শিটে আছে: সেখানেও বাতিল করুন।', loading: 'লোড হচ্ছে…', err: 'লোড হয়নি। আবার চেষ্টা করুন।' },
};
const L = pick(W);
const S = { list: null, app: '', ask: 0, msg: '' };

const side = (r, lab) => !r ? `<div class="stat"><span>${esc(lab)}</span><b>–</b></div>` : `<div class="stat"><span>${esc(lab)}</span>
  <b>${fmtNum(r.qty)} <small>${esc(unitText(r.uom || ''))}</small></b>
  <i>${esc([r.doc_no || r.grn_no || r.id, r.slip_no || r.challan_no, fmtDate(r.date || r.date_receive_cancel)].filter(Boolean).join(' · '))}</i>
  <i>${esc([fmtName(r.stage), fmtName(r.karigar_unit || r.supplier_name), fmtName(r.colour), fmtName(r.part || r.item)].filter(Boolean).join(' · '))}</i></div>`;

/** the list (call load() first); the app redraws with draw() after a decision */
export function dupsHtml() {
  if (!S.list) return `<p class="muted">${S.msg || L('loading')}</p>`;
  if (!S.list.length) return `<p class="muted">${L('none')}</p>`;
  return `<h3>${L('title')}</h3>` + S.list.map((d) => {
    const open = d.status === 'Open';
    return `<div class="lc" data-dup="${d.id}"><div class="lc-1"><span class="lc-t"><b>${esc(d.ref || '')}</b> · ${esc(d.reason || '')}</span>
      ${statusChip(open ? L('open') : L(d.status), open ? 'amber' : d.status === 'Cancelled' ? 'red' : 'green')}
      ${open && S.ask !== d.id ? `<button class="btn-main" data-dupc="${d.id}">${L('cancel')}</button>` : ''}
      ${open ? menu('dup:' + d.id, [{ label: L('keep'), attr: `data-dupk="${d.id}"` }]) : ''}</div>
      <div class="stats">${side(d.a, L('first'))}${side(d.b, L('second'))}</div>
      ${S.ask === d.id ? `<div class="bar"><span class="red">${L('sure')}</span><button class="btn-main" data-dupy="${d.id}">${L('yes')}</button><button data-dupn="1">${L('no')}</button></div>` : ''}
      ${!open && d.decidedBy ? `<div class="lc-2">${esc(fmtName(d.decidedBy))} · ${fmtDate(String(d.decidedAt || '').slice(0, 10))}</div>` : ''}
      ${!open && d.status === 'Cancelled' && /^(production\.movements|purchase\.receipts)$/.test(d.table) ? `<div class="lc-2 red">${L('sheet')}</div>` : ''}</div>`; }).join('');
}
export async function loadDups(app, draw) {
  S.app = app;
  try { S.list = await rpc('ruh_dups', { p_app: app }); S.msg = ''; } catch { S.list = null; S.msg = L('err'); }
  draw();
}
export const dupCount = () => (S.list || []).filter((d) => d.status === 'Open').length;
/** wire the buttons; Cancel always asks once more */
export function wireDups(root, draw) {
  root.querySelectorAll('[data-dupc]').forEach((b) => b.onclick = () => { S.ask = Number(b.dataset.dupc); draw(); });
  root.querySelectorAll('[data-dupn]').forEach((b) => b.onclick = () => { S.ask = 0; draw(); });
  const decide = async (id, cancel) => { const r = await save('ruh_dup_decide', { p_id: id, p_cancel: cancel, p_note: '' }); S.ask = 0;
    if (r && r.ok) await loadDups(S.app, draw); else { S.msg = (r && r.msg) || L('err'); draw(); } };
  root.querySelectorAll('[data-dupy]').forEach((b) => b.onclick = () => decide(Number(b.dataset.dupy), true));
  root.querySelectorAll('[data-dupk]').forEach((b) => b.onclick = () => decide(Number(b.dataset.dupk), false));
}
