// PO smart layer, phase 2 (18 Dec): one supplier's card (Ready for you → Suppliers → Open).
// READ-ONLY: grade, usual days, on time, lines received, promises kept, contact with WhatsApp / Call, open POs (tap opens the PO),
// late lines and the last rate per item (only with the rates tick). Nothing is saved here.
import { fmtNum, fmtQty, fmtName, fmtMoney, fmtDate } from '../../shared/format.js';
import { swt, phoneOf, waLink } from './smart.js';
import { keptBySup, promTag } from './promise.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const canon = (t) => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase();

export const CW = {
  en: { back: 'Ready for you', usual: 'Usually', days: 'days', onTime: 'On time', got: 'Lines received', kept: 'Promises kept', contact: 'Contact', noPhone: 'No phone number saved',
    call: 'Call', wa: 'WhatsApp', open: 'Open POs', late: 'Late lines', rates: 'Last rates', none: 'Nothing here.', pend: 'pending', due: 'due', lateBy: '{n} days late', newS: 'New supplier — not enough record yet', hi: 'Namaste {s} ji,' },
  hi: { back: 'आपके लिए तैयार', usual: 'आम तौर पर', days: 'दिन', onTime: 'समय पर', got: 'आई लाइनें', kept: 'वादे निभाए', contact: 'संपर्क', noPhone: 'फ़ोन नंबर सेव नहीं है',
    call: 'कॉल करें', wa: 'WhatsApp', open: 'खुले PO', late: 'देर वाली लाइनें', rates: 'पिछले रेट', none: 'यहाँ कुछ नहीं।', pend: 'बाकी', due: 'तारीख', lateBy: '{n} दिन देर', newS: 'नया सप्लायर — रिकॉर्ड अभी कम है', hi: 'नमस्ते {s} जी,' },
  bn: { back: 'আপনার জন্য তৈরি', usual: 'সাধারণত', days: 'দিন', onTime: 'সময়মতো', got: 'এসেছে লাইন', kept: 'কথা রেখেছে', contact: 'যোগাযোগ', noPhone: 'ফোন নম্বর সেভ নেই',
    call: 'কল করুন', wa: 'WhatsApp', open: 'খোলা PO', late: 'দেরি লাইন', rates: 'আগের রেট', none: 'এখানে কিছু নেই।', pend: 'বাকি', due: 'তারিখ', lateBy: '{n} দিন দেরি', newS: 'নতুন সাপ্লায়ার — রেকর্ড এখনও কম', hi: 'নমস্কার {s} জি,' },
};
const cw = (lg) => { const w = CW[lg] || CW.en; return (k, o = {}) => String(w[k] ?? CW.en[k] ?? k).replace(/\{(\w)\}/g, (_, x) => (o[x] ?? '')); };

const CSS = `<style>.sc{display:grid;gap:14px;min-width:0}.sc-h{display:flex;align-items:center;gap:12px;min-width:0}.sc-h h2{margin:0;font-size:22px;flex:1;min-width:0;overflow-wrap:anywhere}
.sc-h .sm-g{width:48px;height:48px;font-size:22px;border-radius:14px}.sc-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.sc-k div{background:var(--surface,var(--card));border:1px solid var(--line,var(--sand));border-radius:14px;padding:12px;display:grid;gap:2px;min-width:0}
.sc-k b{font-size:22px;line-height:1.1}.sc-k small{color:var(--muted,var(--ink-2));font-size:12px}
.sc-c{display:flex;gap:10px;flex-wrap:wrap}.sc-c a{flex:1;min-width:130px;min-height:52px;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;border-radius:14px;font-weight:600}
.sc .sm-r{cursor:default}.sc [data-smopen]{cursor:pointer}@media (max-width:640px){.sc-k{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>`;

/** the card. s = smart() result, px = latestByPo() of the promises, plist = the raw promise list */
export function supCardHtml(d, s, sup, lg, px, plist) {
  const t = cw(lg), st = (s.stats || {})[sup] || {}, today = s.today, k = canon(sup);
  const kept = keptBySup(plist || [], d, today)[sup] || null;
  const info = (d.supplierInfo || []).find((x) => canon(x.name) === k) || {}, ph = phoneOf(d, sup);
  const tile = (v, label) => `<div><b>${esc(v)}</b><small>${esc(label)}</small></div>`;
  const tiles = `<div class="sc-k" data-sck>${tile(st.avg != null ? fmtNum(st.avg) + ' ' + t('days') : '—', t('usual'))}${tile(st.pct != null ? st.pct + '%' : '—', t('onTime'))}
    ${tile(fmtNum(st.got || 0), t('got'))}${tile(kept ? `${kept.kept}/${kept.n}` + (kept.pct != null ? ` · ${kept.pct}%` : '') : '—', t('kept'))}</div>`;
  // contact: WhatsApp (empty message, the person types) + Call
  const contact = `<section class="card" data-scc style="display:grid;gap:10px"><b>${esc(t('contact'))}</b>
    <span>${esc(fmtName(info.contact || ''))}${info.phone ? ` · <span data-scphone>${esc(info.phone)}</span>` : ''}</span>
    ${ph ? `<div class="sc-c"><a class="btn-main" data-scwa href="${esc(waLink(ph, t('hi', { s: fmtName(sup) })))}" target="_blank" rel="noopener">${esc(t('wa'))}</a><a class="chip" data-sccall href="tel:+${esc(ph)}">${esc(t('call'))}</a></div>`
      : `<small style="color:var(--muted,var(--ink-2))">${esc(t('noPhone'))}</small>`}</section>`;
  // open POs: one row per PO, tap opens it
  const by = {};
  (d.lines || []).forEach((l) => { if (l.arc || canon(l.sup) !== k || !(l.pend > 0 || (l.hold || 0) > 0)) return; (by[l.po] = by[l.po] || []).push(l); });
  const pos = Object.keys(by).sort((a, b) => String(by[a][0].date).localeCompare(String(by[b][0].date)));
  const openRows = pos.map((po) => { const ls = by[po], due = ls.map((l) => l.exp).filter(Boolean).sort()[0], late = due && due < today && ls.some((l) => l.pend > 0);
    const pr = px ? px.of(po) : null;
    return `<div class="sm-r" data-smopen="${esc(po)}" role="button" tabindex="0"><span class="m"><b>${esc(po)}</b><small>PO ${esc(fmtDate(ls[0].date))} · ${ls.length} ${esc(swt(lg)('lines'))}${due ? ` · <span style="${late ? 'color:var(--red);font-weight:600' : ''}">${esc(t('due'))} ${esc(fmtDate(due))}</span>` : ''}${pr ? ' · ' + promTag(pr, ls.some((l) => l.pend > 0), today, lg) : ''}</small></span><span class="chip">›</span></div>`; }).join('');
  // late lines
  const lateL = (s.late || []).filter((l) => canon(l.sup) === k).sort((a, b) => String(a.exp).localeCompare(String(b.exp)));
  const lateRows = lateL.slice(0, 30).map((l) => `<div class="sm-r" data-smopen="${esc(l.po)}" role="button" tabindex="0"><span class="m"><b>${esc(l.po)} · ${esc(l.design)} · ${esc(fmtName(l.colour))} · ${esc(fmtName(l.item))}</b>
    <small>${esc(fmtQty(l.pend, l.uom))} ${esc(t('pend'))} · <span style="color:var(--red)">${esc(t('lateBy', { n: Math.round((Date.parse(today) - Date.parse(l.exp)) / 864e5) }))}</span></small></span></div>`).join('');
  // last rates per item (rates tick only)
  const rates = d.rates !== false && s.lr ? Object.keys(s.lr.by).filter((x) => x.split('|')[0] === k).map((x) => ({ item: x.split('|').slice(1).join('|'), ...s.lr.by[x] }))
    .sort((a, b) => a.item.localeCompare(b.item)) : null;
  const rateRows = rates ? rates.slice(0, 40).map((r) => `<div class="sm-r"><span class="m"><b>${esc(fmtName(r.item))}</b><small>${esc(fmtDate(r.date))}${r.po ? ' · ' + esc(r.po) : ''}</small></span><b data-scrate>${esc(fmtMoney(r.rate))}${r.uom ? ' / ' + esc(String(r.uom).toLowerCase()) : ''}</b></div>`).join('') : '';
  const sec = (id, title, n, body) => `<section class="card" data-sc="${id}"><h3><i>${n}</i><span>${esc(title)}</span></h3>${body || `<p class="sm-none">${esc(t('none'))}</p>`}</section>`;
  return `${CSS}<div class="sm sc" data-supcard="${esc(sup)}"><button class="chip" data-supback style="justify-self:start;min-height:44px">← ${esc(t('back'))}</button>
    <div class="sc-h"><h2>${esc(fmtName(sup))}</h2><span class="sm-g sm-g${st.grade || '0'}">${esc(st.grade || '—')}</span></div>
    ${st.grade ? '' : `<p class="sub" style="margin:0">${esc(t('newS'))}</p>`}
    ${tiles}${contact}
    ${sec('open', t('open'), pos.length, openRows)}
    ${sec('late', t('late'), lateL.length, lateRows)}
    ${rates ? sec('rates', t('rates'), rates.length, rateRows) : ''}</div>`;
}
