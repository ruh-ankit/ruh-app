// Ruh — billing of one order (Ankit 5 Dec 2026, customer structure). Staff only. After an order is booked, the sales person confirms:
// which way the order goes (the customer's default is already picked; they may switch only among the routes on the customer's card),
// who the bill is for, where the goods go (a branch — or the Arath's godown on an Arath order) and the transport.
// The server allows only what is on the card. A customer with no card yet gets no sheet.
import { rpc } from '../../shared/auth.js';
import { lang } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { save, plain } from '../../shared/save.js';
import { toast } from '../../shared/ui.js';
import { fmtName } from '../../shared/format.js';

const W = {
  en: { title: 'Billing for this order', through: 'Order goes through', def: 'default', Direct: 'Direct', Agent: 'Agent', Arat: 'Arath', noagent: 'No agent', bill: 'Bill to', ship: 'Send goods to', godown: 'Arath godown', tr: 'Transport', other: 'Other transport', save: 'Save', later: 'Later', arat: 'Bill goes to the Arath. The Arath pays Ruh.', packed: 'Order is packed. Billing cannot change.', person: 'Their person', sub: 'substitute', oc: 'Order contact' },
  hi: { title: 'इस ऑर्डर की बिलिंग', through: 'ऑर्डर किसके ज़रिए', def: 'डिफ़ॉल्ट', Direct: 'सीधा', Agent: 'एजेंट', Arat: 'आढ़त', noagent: 'कोई एजेंट नहीं', bill: 'बिल किसके नाम', ship: 'माल कहाँ भेजें', godown: 'आढ़त का गोदाम', tr: 'ट्रांसपोर्ट', other: 'दूसरा ट्रांसपोर्ट', save: 'सेव करें', later: 'बाद में', arat: 'बिल आढ़त के नाम जाएगा। आढ़त Ruh को पैसा देगी।', packed: 'ऑर्डर पैक हो गया। बिलिंग नहीं बदलेगी।', person: 'उनका व्यक्ति', sub: 'बदले में', oc: 'ऑर्डर के लिए' },
  bn: { title: 'এই অর্ডারের বিলিং', through: 'অর্ডার কার মাধ্যমে', def: 'ডিফল্ট', Direct: 'সরাসরি', Agent: 'এজেন্ট', Arat: 'আড়ত', noagent: 'কোনো এজেন্ট নেই', bill: 'বিল কার নামে', ship: 'মাল কোথায় যাবে', godown: 'আড়তের গুদাম', tr: 'ট্রান্সপোর্ট', other: 'অন্য ট্রান্সপোর্ট', save: 'সেভ করুন', later: 'পরে', arat: 'বিল আড়তের নামে যাবে। আড়ত Ruh-কে টাকা দেবে।', packed: 'অর্ডার প্যাক হয়ে গেছে। বিলিং বদলাবে না।', person: 'তাদের লোক', sub: 'বদলি', oc: 'অর্ডারের জন্য' },
};
const w = (k) => (W[lang()] || W.en)[k] || W.en[k];
const CSS = `.rh-bill{position:fixed;inset:0;z-index:70;background:rgba(34,27,24,.4);display:grid;align-items:end}.rh-bill .bl-in{background:var(--ivory);border-radius:18px 18px 0 0;padding:14px;display:flex;flex-direction:column;gap:10px;max-height:92vh;overflow:auto;max-width:560px;width:100%;margin:0 auto;box-sizing:border-box}
.rh-bill h3{margin:0;font-size:17px;color:var(--maroon)}.rh-bill h4{margin:4px 0 0;font-size:13px;color:var(--maroon)}.rh-bill .bl-in>*{flex:0 0 auto}.rh-bill .bl-pick{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:52px;border:1.5px solid var(--sand);border-radius:12px;background:var(--card);padding:8px 14px;font-size:16px;text-align:left}
.rh-bill .bl-pick small{color:var(--mute);font-size:12px}.rh-bill .bl-pick.on{border-color:var(--maroon);background:var(--ivory)}.rh-bill .bl-pick.on small{color:var(--maroon);font-weight:600}.rh-bill select,.rh-bill input{width:100%;min-height:48px;box-sizing:border-box}
.rh-bill .bl-note{background:var(--card);border:1px solid var(--gold);border-radius:10px;padding:8px 12px;font-size:13px;color:var(--gold-ink)}`;
/** "NC Jain · Agent" / "Direct" */
export const routeText = (kind, account) => (kind === 'Direct' ? w('Direct') : `${fmtName(account || '')} · ${w(kind) || kind}`);
/** one line for an order card or the order form: route · bill to · goods to · transport */
export function billingLines(b) {
  if (!b) return null;
  return { through: routeText(b.kind, b.account) + (b.person && b.kind !== 'Direct' ? ' · ' + fmtName(b.person) : ''), bill: [b.bill_name ? fmtName(b.bill_name) : '', b.bill_code || ''].filter(Boolean).join(' · '),
    ship: b.ship_kind === 'godown' ? `${w('godown')}${b.ship_name ? ' · ' + fmtName(b.ship_name) : ''}` : [b.ship_name ? fmtName(b.ship_name) : '', b.ship_code || ''].filter(Boolean).join(' · '), transport: b.transport || '' };
}
/** opens the billing sheet for an order. done() runs after a save. The promise ends when the sheet closes (saved, "Later", or nothing to
 *  ask) — so a group order can ask for its orders one after another. opt.step = small text like "2 / 3". */
export function askBilling(orderId, done, opt = {}) { return new Promise((end) => { askBilling0(orderId, done, opt, end).catch(() => end()); }); }
async function askBilling0(orderId, done, opt, end) {
  if (document.querySelector('.rh-bill')) return end();
  if (!document.getElementById('rh-billcss')) { const st = document.createElement('style'); st.id = 'rh-billcss'; st.textContent = CSS; document.head.appendChild(st); }
  let o; try { o = await rpc('ruh_cust_bill_options_for', { p_order: orderId }); } catch { return end(); }
  if (!o || !o.card || !(o.routes || []).length) return end();   // no customer card yet: nothing to ask
  if (!['Placed', 'Approved'].includes(o.status)) { toast(w('packed'), true); return end(); }
  const now = o.now || null, br = o.branches || [], here = br.find((b) => b.code === o.here) || br[0] || {};
  const S = { route: (now && o.routes.find((r) => r.id === now.route)) ? now.route : (o.routes.find((r) => r.is_default) || o.routes[0]).id,
    bill: (now && now.bill_code) || (br.find((b) => b.is_ho) || here).code || '', ship: now ? (now.ship_kind === 'godown' ? '@godown' : now.ship_code || here.code) : here.code || '', tr: (now && now.transport) || '', trOther: false, person: (now && now.person_id) || '' };
  // the agent's / Arath's person: the default one on the card is picked; only a substitute saved on the card can be picked instead
  const people = (r) => (r.kind === 'Direct' ? [] : [r.person_id ? { id: r.person_id, name: r.person || '', def: true } : null, ...(r.subs || [])].filter(Boolean));
  const el = document.createElement('div'); el.className = 'rh-bill';
  const R = () => o.routes.find((r) => r.id === S.route) || o.routes[0];
  const shipB = () => br.find((b) => b.code === S.ship);
  const trList = () => { const b = shipB() || here; return [...new Set([...(o.transports || []), b.transport, b.alt_transport, ...br.flatMap((x) => [x.transport, x.alt_transport])].map((x) => String(x || '').trim()).filter(Boolean))]; };
  function draw() {
    const r = R(), arat = r.kind === 'Arat'; if (!arat && S.ship === '@godown') S.ship = here.code || '';
    const pp = people(r); if (!pp.some((x) => x.id === S.person)) S.person = pp.length ? pp[0].id : '';
    const tl = trList(); if (!S.tr && !S.trOther) S.tr = tl[0] || ''; const other = S.trOther || (S.tr && !tl.includes(S.tr));
    el.innerHTML = `<div class="bl-in" data-billbox><h3>${esc(w('title'))}${opt.step ? ` <small class="muted" data-blstep>${esc(opt.step)}</small>` : ''}</h3><small class="muted">${esc(fmtName(o.name || ''))} · ${esc(o.card)}</small>${o.order_contact && o.order_contact.name ? `<small data-bloc>${esc(w('oc'))}: <b>${esc(fmtName(o.order_contact.name))}</b>${o.order_contact.phone ? ` <a href="tel:${esc(String(o.order_contact.phone).replace(/[^0-9+]/g, ''))}" style="color:var(--maroon);font-weight:600;text-decoration:none">${esc(o.order_contact.phone)}</a>` : ''}</small>` : ''}
      <h4>${esc(w('through'))}</h4>${o.routes.map((x) => `<button class="bl-pick${x.id === S.route ? ' on' : ''}" data-blr="${esc(x.id)}"><b>${esc(x.kind === 'Direct' ? w('Direct') : fmtName(x.account || ''))}</b><small>${esc(x.kind === 'Direct' ? w('noagent') : w(x.kind))}${x.is_default ? ' · ' + esc(w('def')) : ''}</small></button>`).join('')}
      ${pp.length > 1 ? `<h4>${esc(w('person'))}</h4><div data-blpeople style="display:flex;gap:8px;flex-wrap:wrap">${pp.map((x) => `<button class="chip${x.id === S.person ? ' on' : ''}" data-blp="${esc(x.id)}" style="min-height:44px">${esc(fmtName(x.name))}${x.def ? '' : ` <small>${esc(w('sub'))}</small>`}</button>`).join('')}</div>` : pp.length === 1 && pp[0].name ? `<small class="muted" data-blperson>${esc(w('person'))}: ${esc(fmtName(pp[0].name))}</small>` : ''}
      ${arat ? `<div class="bl-note" data-blarat><b>${esc(w('bill'))}: ${esc(fmtName(r.account || ''))}</b><br>${esc(w('arat'))}</div>` : `<h4>${esc(w('bill'))}</h4><select data-blbill>${br.map((b) => `<option value="${esc(b.code)}"${b.code === S.bill ? ' selected' : ''}>${esc(b.label || fmtName(b.name || ''))} · ${esc(b.code)}</option>`).join('')}</select>`}
      <h4>${esc(w('ship'))}</h4><select data-blship>${br.map((b) => `<option value="${esc(b.code)}"${b.code === S.ship ? ' selected' : ''}>${esc(b.label || fmtName(b.name || ''))} · ${esc(b.code)}</option>`).join('')}${arat ? `<option value="@godown"${S.ship === '@godown' ? ' selected' : ''}>${esc(w('godown'))}${r.godown ? ' · ' + esc(r.godown) : ''}</option>` : ''}</select>
      <h4>${esc(w('tr'))}</h4><select data-bltr>${tl.map((t) => `<option value="${esc(t)}"${!other && t === S.tr ? ' selected' : ''}>${esc(t)}</option>`).join('')}<option value="@other"${other ? ' selected' : ''}>${esc(w('other'))}</option></select>
      ${other ? `<input data-bltro maxlength="80" autocomplete="off" placeholder="${esc(w('other'))}" value="${esc(tl.includes(S.tr) ? '' : S.tr)}">` : ''}
      <div class="row2"><button class="big" data-bllater>${esc(w('later'))}</button><button class="big btn-main" data-blsave>${esc(w('save'))}</button></div></div>`;
    el.querySelectorAll('[data-blr]').forEach((b) => b.onclick = () => { S.route = b.dataset.blr; S.person = ''; draw(); });
    el.querySelectorAll('[data-blp]').forEach((b) => b.onclick = () => { S.person = b.dataset.blp; draw(); });
    const bb = el.querySelector('[data-blbill]'); if (bb) bb.onchange = () => { S.bill = bb.value; };
    const sh = el.querySelector('[data-blship]'); sh.onchange = () => { S.ship = sh.value; S.tr = ''; S.trOther = false; draw(); };
    const tr = el.querySelector('[data-bltr]'); tr.onchange = () => { if (tr.value === '@other') { S.trOther = true; S.tr = ''; } else { S.trOther = false; S.tr = tr.value; } draw(); };
    const to = el.querySelector('[data-bltro]'); if (to) to.oninput = () => { S.tr = to.value; };
    el.querySelector('[data-bllater]').onclick = () => { el.remove(); end(); };
    el.querySelector('[data-blsave]').onclick = async (e) => { const godown = S.ship === '@godown';
      try { const res = plain(await save('ruh_cust_order_billing_set', { p: { order: orderId, route: S.route, person_id: S.person || undefined, bill_to: S.bill || undefined, ship_kind: godown ? 'godown' : 'branch', ship_to: godown ? undefined : S.ship, transport: String(S.tr || '').trim() || undefined } }, e.currentTarget));
        if (!res || res.ok === false) return toast((res && res.msg) || 'Error', true); toast(res.msg || 'OK'); el.remove(); if (done) done(); end(); } catch (x) { toast(String(x.message || x), true); } };
  }
  draw(); document.body.appendChild(el);
}
