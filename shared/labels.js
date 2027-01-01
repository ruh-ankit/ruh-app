// Ruh — barcode / QR labels (Ankit 5 Dec 2026). Size 2 x 4 inch, look "D · Black crown" picked by Ankit from four mocks (black only), for a thermal label printer (TVS or any other).
// Opened from Master Links > SKUs. How many labels is typed by the person; every line of a label can be changed before printing;
// the code can print as a barcode (Code 128) or a QR code. Product and set pieces are kept per design; fixed lines are a setting (owners).
import { rpc } from './auth.js';
import { lang } from './words.js';
import { save } from './save.js';
import { toast, LOGO } from './ui.js';
import { esc } from './core.js';
import { fmtName, fmtNum, fmtStamp } from './format.js';
import { xlsxBlob } from './xlsx_write.js';
import { saveBlob, fileName } from './share.js';
import { code128Svg, qrSvg } from './codes.js';

const W = {
  en: { tabP: 'Print', tabR: 'Record', bySku: 'By SKU', made: 'Made and labels', tot: 'Labels', wm: 'With MRP', nm: 'Without MRP', mk: 'Made', df: 'Difference', xl: 'Excel', recNone: 'No labels printed yet.', madeTip: 'Made = pieces received from Stitch.', times: 'prints', find: 'Type design number', findTip: 'Type a design number. Its SKUs come here.', noSku: 'No SKU found for this.', moreSku: 'More SKUs match. Type more to narrow.', need: 'Pick the product and the set.', mrp: 'MRP ₹', mrpNeed: 'Type the MRP, or untick MRP.', title: 'Labels', bar: 'Barcode', qr: 'QR code', n: 'How many labels', edit: 'Change text', print: 'Print', close: 'Close', total: 'labels', none: 'Type how many labels.', bad: 'This code cannot print as a barcode. Use QR code.', long: 'Code is too long.',
    code: 'Code in barcode', art: 'Article no', d: 'Design no', product: 'Product', pieces: 'Set pieces', qty: 'Quantity', z: 'Size', colour: 'Colour', fixed: 'Fixed lines (all labels)', save: 'Save', nocol: 'Colour name not set. Showing code.',
    brand: 'Brand', warehouse: 'Warehouse', origin: 'Country of origin', by: 'Made by line', company: 'Company', city: 'City', email: 'E-mail', phone: 'Phone', tip: 'Printer paper size: 2 x 4 inch.', max: 'Most 500 labels for one SKU.' },
  hi: { tabP: 'प्रिंट', tabR: 'रिकॉर्ड', bySku: 'SKU के हिसाब से', made: 'बना माल और लेबल', tot: 'लेबल', wm: 'MRP के साथ', nm: 'बिना MRP', mk: 'बना माल', df: 'फ़र्क', xl: 'Excel', recNone: 'अभी कोई लेबल नहीं छपा।', madeTip: 'बना माल = सिलाई से वापस आए पीस।', times: 'बार', find: 'डिज़ाइन नंबर लिखें', findTip: 'डिज़ाइन नंबर लिखें। उसके SKU यहाँ आएँगे।', noSku: 'इसका कोई SKU नहीं मिला।', moreSku: 'और SKU मिलते हैं। थोड़ा और लिखें।', need: 'प्रोडक्ट और सेट चुनें।', mrp: 'MRP ₹', mrpNeed: 'MRP लिखें, या MRP का टिक हटाएँ।', title: 'लेबल', bar: 'बारकोड', qr: 'QR कोड', n: 'कितने लेबल', edit: 'लिखा बदलें', print: 'प्रिंट', close: 'बंद', total: 'लेबल', none: 'लिखें कितने लेबल चाहिए।', bad: 'यह कोड बारकोड में नहीं छपेगा। QR कोड चुनें।', long: 'कोड बहुत लंबा है।',
    code: 'बारकोड का कोड', art: 'आर्टिकल नंबर', d: 'डिज़ाइन नंबर', product: 'प्रोडक्ट', pieces: 'सेट के पीस', qty: 'मात्रा', z: 'साइज़', colour: 'रंग', fixed: 'तय लाइनें (सब लेबल)', save: 'सेव', nocol: 'रंग का नाम नहीं है। कोड दिख रहा है।',
    brand: 'ब्रांड', warehouse: 'गोदाम', origin: 'देश', by: 'बनाने वाले की लाइन', company: 'कंपनी', city: 'शहर', email: 'ई-मेल', phone: 'फ़ोन', tip: 'प्रिंटर का पेपर साइज़: 2 x 4 इंच।', max: 'एक SKU के ज़्यादा से ज़्यादा 500 लेबल।' },
  bn: { tabP: 'প্রিন্ট', tabR: 'রেকর্ড', bySku: 'SKU অনুযায়ী', made: 'তৈরি মাল ও লেবেল', tot: 'লেবেল', wm: 'MRP সহ', nm: 'MRP ছাড়া', mk: 'তৈরি মাল', df: 'পার্থক্য', xl: 'Excel', recNone: 'এখনও কোনো লেবেল ছাপা হয়নি।', madeTip: 'তৈরি মাল = সেলাই থেকে ফেরত আসা পিস।', times: 'বার', find: 'ডিজাইন নম্বর লিখুন', findTip: 'ডিজাইন নম্বর লিখুন। তার SKU এখানে আসবে।', noSku: 'এর কোনো SKU পাওয়া যায়নি।', moreSku: 'আরও SKU মিলছে। আরও লিখুন।', need: 'প্রোডাক্ট ও সেট বাছুন।', mrp: 'MRP ₹', mrpNeed: 'MRP লিখুন, বা MRP-র টিক তুলুন।', title: 'লেবেল', bar: 'বারকোড', qr: 'QR কোড', n: 'কয়টি লেবেল', edit: 'লেখা বদলান', print: 'প্রিন্ট', close: 'বন্ধ', total: 'লেবেল', none: 'কয়টি লেবেল লাগবে লিখুন।', bad: 'এই কোড বারকোডে ছাপা যাবে না। QR কোড নিন।', long: 'কোড খুব লম্বা।',
    code: 'বারকোডের কোড', art: 'আর্টিকেল নম্বর', d: 'ডিজাইন নম্বর', product: 'প্রোডাক্ট', pieces: 'সেটের পিস', qty: 'পরিমাণ', z: 'সাইজ', colour: 'রং', fixed: 'স্থির লাইন (সব লেবেল)', save: 'সেভ', nocol: 'রঙের নাম নেই। কোড দেখাচ্ছে।',
    brand: 'ব্র্যান্ড', warehouse: 'গুদাম', origin: 'দেশ', by: 'প্রস্তুতকারকের লাইন', company: 'কোম্পানি', city: 'শহর', email: 'ই-মেল', phone: 'ফোন', tip: 'প্রিন্টারের পেপার সাইজ: 2 x 4 ইঞ্চি।', max: 'একটি SKU-র সর্বোচ্চ 500 লেবেল।' },
};
const w = (k) => (W[lang()] || W.en)[k] || W.en[k];
const CSS = `.rh-lbl{position:fixed;inset:0;background:var(--ivory,#F6F2E8);z-index:9;overflow:auto;padding:12px;display:grid;gap:12px;align-content:start}
.rh-lbl .lb-top{display:flex;gap:8px;align-items:center;position:sticky;top:-12px;background:var(--ivory,#F6F2E8);padding:8px 0;z-index:1}.rh-lbl .lb-top b{flex:1;font-size:18px}
.rh-lbl .lb-card{background:#fff;border:1px solid var(--tint,#F1EDE2);border-radius:14px;padding:12px;display:grid;gap:10px}
.rh-lbl .lb-row{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}.rh-lbl .lb-side{flex:1;min-width:120px;display:grid;gap:10px}
.rh-lbl label{display:grid;gap:4px;font-size:13px;color:var(--mute,#56645F)}.rh-lbl input{width:100%;box-sizing:border-box}.rh-lbl .lb-n{font-size:22px;text-align:center;height:52px}
.rh-lbl label.lb-chk{display:flex;align-items:center;gap:10px;font-size:16px;color:var(--ink,#14211E);min-height:44px}.rh-lbl label.lb-chk input{width:24px;height:24px;flex:none}.rh-lbl details summary{cursor:pointer;color:var(--maroon,#0F3B33);padding:6px 0}.rh-lbl .lb-f{display:grid;gap:8px;padding-top:6px}
.ruh-label{width:2in;height:4in;box-sizing:border-box;background:#fff;color:#000;font:7pt/1.25 Arial,Helvetica,sans-serif;display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--edge,#DCD9CA);flex:none}
.ruh-label small{font-size:4.8pt;letter-spacing:.3px;font-weight:400}.ruh-label p{margin:0}
.ruh-label .lb-hd{background:#000;color:#fff;display:flex;justify-content:space-between;align-items:center;padding:.1in .13in;flex:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}.ruh-label .lb-hd img{height:.46in;filter:brightness(0) invert(1)}
.ruh-label .lb-sz{border:.75px solid #fff;min-width:.42in;height:.42in;padding:0 .03in;box-sizing:border-box;display:grid;place-content:center;justify-items:center}.ruh-label .lb-sz small{color:#fff;font-size:4.2pt}.ruh-label .lb-sz b{font-size:13pt;line-height:1}.ruh-label .lb-sz b.sm{font-size:10pt}
.ruh-label .lb-bd{flex:1;min-height:0;display:flex;flex-direction:column;padding:.09in .13in .1in}
.ruh-label .lb-art{display:grid;padding-bottom:.06in;border-bottom:.75px solid #000;margin-bottom:.045in}.ruh-label .lb-art b{font-size:11pt;overflow-wrap:anywhere}.ruh-label .lb-art b.sm{font-size:9pt}
.ruh-label table{border-collapse:collapse;width:100%}.ruh-label td{font-size:7pt;padding:.026in 0;vertical-align:top;overflow-wrap:anywhere}.ruh-label td:first-child{font-size:4.8pt;letter-spacing:.3px;width:.62in;padding-top:.045in}.ruh-label td:last-child{font-weight:700}
.ruh-label .lb-mrp{margin-top:.05in;border:.75px solid #000;padding:.04in .07in;display:flex;align-items:baseline;gap:.05in}.ruh-label .lb-mrp b{font-size:10.5pt;margin-left:auto}
.ruh-label .lb-co{font-size:4.9pt;line-height:1.35;margin-top:.07in;overflow-wrap:anywhere}.ruh-label .lb-co b{font-size:5.6pt}
.ruh-label .lb-code{margin-top:auto;display:grid;justify-items:center;gap:.022in;flex:none}.ruh-label .lb-code svg[data-code128]{width:1.5in;height:.4in}.ruh-label .lb-code svg[data-qr]{width:.6in;height:.6in}
.ruh-label .lb-code span{font-size:6.2pt;letter-spacing:.3px;overflow-wrap:anywhere;text-align:center}.ruh-label .lb-code[data-kind="qr"] svg+span{display:none}
.ruh-label td{padding:.017in 0}.ruh-label td:first-child{padding-top:.034in}.ruh-label .lb-co{margin-top:.05in}.ruh-label .lb-mrp{margin-top:.04in;padding:.03in .07in}
.ruh-label.roomy td{font-size:7.4pt;padding:.027in 0}.ruh-label.roomy td:first-child{font-size:4.9pt;padding-top:.047in}.ruh-label.roomy .lb-art{padding-bottom:.075in;margin-bottom:.06in}.ruh-label.roomy .lb-art b{font-size:11.5pt}
.ruh-label.roomy .lb-co{margin-top:.075in;padding-top:.07in;border-top:.75px solid #000;font-size:5.1pt}.ruh-label.roomy .lb-co b{font-size:6pt}.ruh-label.roomy .lb-code svg[data-code128]{height:.47in}.ruh-label.roomy .lb-code svg[data-qr]{width:.7in;height:.7in}
.rh-lbl .lb-k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rh-lbl .lb-k div{background:#fff;border:1px solid var(--tint,#F1EDE2);border-radius:12px;padding:8px;text-align:center}.rh-lbl .lb-k b{display:block;font-size:19px;color:var(--maroon,#0F3B33)}.rh-lbl .lb-k small{color:var(--mute,#56645F);font-size:11px}.rh-lbl .lb-rc{background:#fff;border:1px solid var(--tint,#F1EDE2);border-radius:12px;padding:10px 12px;display:grid;gap:4px}.rh-lbl .lb-rc .l1{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.rh-lbl .lb-rc small{color:var(--mute,#56645F);font-size:12px}.rh-lbl .lb-rc .neg{color:var(--red,#A8322A)}.rh-lbl .lb-rc .pos{color:var(--green,#1B6E45)}
.rh-lbl.inl{position:static;padding:0;background:none;overflow:visible}.rh-lbl.inl .lb-top{position:static;padding:0}.rh-lbl .lb-find{font-size:20px;height:54px}
.rh-lblprint{display:none}
@media print{body.labeling>*:not(.rh-lblprint){display:none !important}body.labeling{margin:0 !important;background:#fff !important}
body.labeling .rh-lblprint{display:block}.rh-lblprint .ruh-label{border:0;border-radius:0;page-break-after:always;break-after:page}.rh-lblprint .ruh-label:last-child{page-break-after:auto;break-after:auto}}`;
const FIX = ['brand', 'warehouse', 'origin', 'by', 'company', 'city', 'email', 'phone'];
let Z = null;   // { cfg, owner, products, pieces, rows:[{sku, code, d, product, pieces, qty, z, colour, n, was}], kind }

/** the HTML of one label */
export function labelHtml(r, cfg, kind) {
  const code = String(r.code || '').trim(); let svg = kind === 'qr' ? qrSvg(code) : code128Svg(code, { height: 40 });
  // thermal printers have 203 dots per inch: a bar that is a whole 2 dots wide scans best, so the barcode keeps that width whenever it fits.
  // cap is 1.5in (not the full width): on a 2in label this leaves a clear white quiet zone on both sides so the printer never cuts the barcode edge.
  if (svg && kind !== 'qr') { const m = Number((svg.match(/viewBox="0 0 (\d+)/) || [])[1]) || 0, wIn = (m * 2) / 203; if (m && wIn <= 1.5) svg = svg.replace('<svg ', `<svg style="width:${wIn.toFixed(4)}in" `); }
  const tr = (k, v, more) => (String(v || '').trim() ? `<tr><td>${esc(k)}</td><td>${esc(String(v).trim())}${more || ''}</td></tr>` : '');
  const mrp = r.mrpOn ? String(r.mrp || '').replace(/[^0-9.]/g, '') : '', art = String(r.art || '').trim();
  const z = String(r.z || '').trim(), contact = [cfg.email, cfg.phone].map((x) => String(x || '').trim()).filter(Boolean).join(' · ');
  return `<div class="ruh-label${Number(mrp) > 0 ? '' : ' roomy'}" data-label="${esc(r.sku)}"><div class="lb-hd"><img src="${LOGO}" alt="Ruh">${z ? `<div class="lb-sz"><small>SIZE</small><b${z.length > 2 ? ' class="sm"' : ''}>${esc(z)}</b></div>` : ''}</div>
    <div class="lb-bd">${art ? `<div class="lb-art"><small>ARTICLE</small><b${art.length > 15 ? ' class="sm"' : ''}>${esc(art)}</b></div>` : ''}
    <table>${tr('BRAND', cfg.brand)}${tr('DESIGN', r.d)}${tr('PRODUCT', r.product)}${tr('COLOUR', r.colour)}${tr('QUANTITY', r.qty)}${tr('SET', r.pieces)}${tr('WAREHOUSE', cfg.warehouse)}${tr('ORIGIN', cfg.origin)}</table>
    ${Number(mrp) > 0 ? `<div class="lb-mrp" data-mrp><small>MRP</small><b>₹ ${esc(fmtNum(Number(mrp)))}</b><small>incl. of all taxes</small></div>` : ''}
    <div class="lb-co">${cfg.by ? `<p>${esc(cfg.by)}</p>` : ''}${cfg.company || cfg.city ? `<p><b>${esc(cfg.company || '')}</b>${cfg.company && cfg.city ? ', ' : ''}${esc(cfg.city || '')}</p>` : ''}${contact ? `<p>${esc(contact)}</p>` : ''}</div>
    <div class="lb-code" data-kind="${kind}">${svg || `<span data-codebad>${esc(w(kind === 'qr' ? 'long' : 'bad'))}</span>`}<span>${esc(code)}</span></div></div></div>`;
}
const total = () => Z.rows.reduce((a, r) => a + (Number(r.n) || 0), 0);
const fld = (i, k, v, list) => `<label>${esc(w(k))}<input data-lf="${k}" data-li="${i}" value="${esc(v || '')}" maxlength="${k === 'code' ? 100 : 80}" autocomplete="off"${list ? ` list="${list}"` : ''}></label>`;
const rowOf = (r, cfg) => ({ sku: r.sku, code: r.sku, art: r.sku, d: r.d || '', product: r.product || '', pieces: r.pieces || '', qty: (cfg && cfg.qty) || '', z: r.z || '',
  colour: r.colour_known ? fmtName(r.colour || '') : (r.colour || ''), mrp: '', mrpOn: false, known: !!r.colour_known, n: 0, was: `${r.product || ''}|${r.pieces || ''}` });
const cardsHtml = () => Z.rows.map((r, i) => `<div class="lb-card" data-lcard="${i}"><div class="lb-row"><div data-lprev="${i}">${labelHtml(r, Z.cfg, Z.kind)}</div>
      <div class="lb-side"><b class="num">${esc(r.sku)}</b><label>${esc(w('n'))}<input class="lb-n num" data-ln="${i}" type="number" inputmode="numeric" min="0" max="500" value="${r.n || ''}" placeholder="0"></label>
      <label class="lb-chk"><input type="checkbox" data-lm="${i}"${r.mrpOn ? ' checked' : ''}> MRP</label>
      <label data-lmbox="${i}"${r.mrpOn ? '' : ' hidden'}>${esc(w('mrp'))}<input class="num" data-lf="mrp" data-li="${i}" type="number" inputmode="numeric" min="1" value="${esc(r.mrp || '')}"></label>
      ${r.known ? '' : `<small class="muted" data-nocol>${esc(w('nocol'))}</small>`}</div></div>
      <div class="lb-f">${fld(i, 'product', r.product, 'lbprod')}${fld(i, 'pieces', r.pieces, 'lbpcs')}${r.known ? '' : fld(i, 'colour', r.colour)}</div>
      <details><summary>${esc(w('edit'))}</summary><div class="lb-f">${r.known ? fld(i, 'colour', r.colour) : ''}${fld(i, 'z', r.z)}${fld(i, 'qty', r.qty)}${fld(i, 'd', r.d)}${fld(i, 'art', r.art)}${fld(i, 'code', r.code)}</div></details></div>`).join('');
function html() {
  return `<div class="lb-top"><b>${esc(w('title'))}</b>${Z.inline ? '' : `<button data-lx>${esc(w('close'))}</button>`}</div>
    ${Z.inline ? `<div class="seg" data-lmode>${[['p', w('tabP')], ['r', w('tabR')]].map(([k, t]) => `<button data-lmd="${k}" class="${k === 'p' ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}
    ${Z.find ? `<input class="lb-find" data-lq type="search" inputmode="search" autocomplete="off" autocapitalize="characters" placeholder="${esc(w('find'))}" value="${esc(Z.q || '')}">` : ''}
    <div class="seg" data-lkind>${[['barcode', w('bar')], ['qr', w('qr')]].map(([k, t]) => `<button data-lk="${k}" class="${Z.kind === k ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>
    <datalist id="lbprod">${Z.products.map((p) => `<option value="${esc(p)}">`).join('')}</datalist><datalist id="lbpcs">${Z.pieces.map((p) => `<option value="${esc(p)}">`).join('')}</datalist>
    <div data-lcards style="display:grid;gap:12px">${cardsHtml() || (Z.find ? `<p class="muted" data-lhint>${esc(w(Z.q && Z.q.length >= 2 && !Z.busy ? 'noSku' : 'findTip'))}</p>` : '')}${Z.more ? `<p class="muted" data-lmore>${esc(w('moreSku'))}</p>` : ''}</div>
    ${Z.owner ? `<div class="lb-card"><details data-lfix><summary>${esc(w('fixed'))}</summary><div class="lb-f">${FIX.map((k) => `<label>${esc(w(k))}<input data-lc="${k}" value="${esc(Z.cfg[k] || '')}" maxlength="120" autocomplete="off"></label>`).join('')}<button data-lcsave>${esc(w('save'))}</button></div></details></div>` : ''}
    <p class="muted" style="margin:0">${esc(w('tip'))}</p>
    <button class="big btn-main" data-lprint>${esc(w('print'))} · <span data-ltot>${total()}</span> ${esc(w('total'))}</button>`;
}
function close(el) { el.remove(); document.querySelectorAll('.rh-lblprint,#rh-lblpage').forEach((x) => x.remove()); document.body.classList.remove('labeling'); Z = null; }
function wire(el) {
  const prev = (i) => { const p = el.querySelector(`[data-lprev="${i}"]`); if (p) p.innerHTML = labelHtml(Z.rows[i], Z.cfg, Z.kind); };
  const tot = () => { const t = el.querySelector('[data-ltot]'); if (t) t.textContent = total(); };
  const x = el.querySelector('[data-lx]'); if (x) x.onclick = () => close(el);
  el.querySelectorAll('[data-lmd]').forEach((b) => b.onclick = () => { if (b.dataset.lmd === 'r') { RC = { view: 'sku', q: '', data: null }; el.innerHTML = recHtml(); recWire(el); recLoad(el); } });
  const q = el.querySelector('[data-lq]'); let tm, seq = 0;
  if (q) q.oninput = () => { clearTimeout(tm); Z.q = q.value.trim(); tm = setTimeout(async () => { const my = ++seq, keep = Z.rows.filter((r) => Number(r.n) > 0);
    let z = null; Z.busy = true; try { z = Z.q.length >= 2 ? await rpc('ruh_label_search', { p_q: Z.q }) : { labels: [] }; } catch (e) { toast(String(e.message || e), true); } Z.busy = false;
    if (my !== seq || !Z || !z) return;   // a newer search is running
    // labels already counted stay on the screen, so several designs can go in one print
    Z.rows = [...keep, ...(z.labels || []).filter((r) => !keep.some((k) => k.sku === r.sku)).map((r) => rowOf(r, Z.cfg))]; Z.more = !!z.more;
    if (z.products) { Z.products = z.products; Z.pieces = z.pieces || []; }
    el.innerHTML = html(); wire(el); const nq = el.querySelector('[data-lq]'); if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } }, 400); };
  el.querySelectorAll('[data-lk]').forEach((b) => b.onclick = () => { Z.kind = b.dataset.lk; el.querySelectorAll('[data-lk]').forEach((y) => y.classList.toggle('on', y === b)); Z.rows.forEach((_, i) => prev(i)); });
  el.querySelectorAll('[data-ln]').forEach((inp) => inp.oninput = () => { let n = Math.floor(Number(inp.value) || 0); if (n > 500) { n = 500; inp.value = 500; toast(w('max'), true); } Z.rows[Number(inp.dataset.ln)].n = Math.max(n, 0); tot(); });
  el.querySelectorAll('[data-lm]').forEach((c) => c.onchange = () => { const i = Number(c.dataset.lm); Z.rows[i].mrpOn = c.checked; const bx = el.querySelector(`[data-lmbox="${i}"]`); bx.hidden = !c.checked; prev(i); if (c.checked) bx.querySelector('input').focus(); });
  el.querySelectorAll('[data-lf]').forEach((inp) => inp.oninput = () => { const i = Number(inp.dataset.li), k = inp.dataset.lf; Z.rows[i][k] = inp.value; prev(i);
    // product and set are the same for every size of a design: typed once, filled for the others of that design that are still empty
    if (k === 'product' || k === 'pieces') Z.rows.forEach((o, j) => { if (j !== i && o.d === Z.rows[i].d && (!o[k] || o['auto_' + k])) { o[k] = inp.value; o['auto_' + k] = 1; const oi = el.querySelector(`[data-lf="${k}"][data-li="${j}"]`); if (oi) oi.value = inp.value; prev(j); } }); });
  el.querySelectorAll('[data-lc]').forEach((inp) => inp.oninput = () => { Z.cfg[inp.dataset.lc] = inp.value; Z.rows.forEach((_, i) => prev(i)); });
  const cs = el.querySelector('[data-lcsave]'); if (cs) cs.onclick = async () => { try { const r = await save('ruh_label_cfg_save', { p: Object.fromEntries(FIX.map((k) => [k, String(Z.cfg[k] || '').trim()])) }, cs); toast((r && r.msg) || 'OK', !r || r.ok === false); } catch (e) { toast(String(e.message || e), true); } };
  el.querySelector('[data-lprint]').onclick = async (ev) => {
    const rows = Z.rows.filter((r) => Number(r.n) > 0); if (!rows.length) return toast(w('none'), true);
    const np = rows.find((r) => !String(r.product || '').trim() || !String(r.pieces || '').trim()); if (np) return toast(`${np.sku}: ${w('need')}`, true);
    const nm = rows.find((r) => r.mrpOn && !(Number(r.mrp) > 0)); if (nm) return toast(`${nm.sku}: ${w('mrpNeed')}`, true);
    const bad = rows.find((r) => !(Z.kind === 'qr' ? qrSvg(String(r.code || '').trim()) : code128Svg(String(r.code || '').trim()))); if (bad) return toast(`${bad.sku}: ${w(Z.kind === 'qr' ? 'long' : 'bad')}`, true);
    const btn = ev.currentTarget; btn.disabled = true;
    // product and set pieces stay with the design, so the next label of this design comes filled
    const seen = new Set();
    for (const r of rows) { const d = String(r.d || '').trim(), key = `${r.product}|${r.pieces}`; if (!d || seen.has(d) || key === r.was) continue; seen.add(d);
      try { await rpc('ruh_label_design_save', { p_design: d, p_product: r.product, p_pieces: r.pieces || '' }); Z.rows.forEach((o) => { if (o.d === r.d) o.was = key; }); } catch { /* the label still prints */ } }
    try { await save('ruh_label_printed', { p: { kind: Z.kind, labels: rows.map((r) => ({ sku: r.sku, qty: String(r.n), code: r.code, art: r.art, d: r.d, product: r.product, pieces: r.pieces, z: r.z, colour: r.colour, mrp: r.mrpOn ? String(r.mrp) : '' })) } }); } catch { /* the label still prints */ }
    document.querySelectorAll('.rh-lblprint,#rh-lblpage').forEach((y) => y.remove());
    const pg = document.createElement('style'); pg.id = 'rh-lblpage'; pg.textContent = '@page{size:2in 4in;margin:0}'; document.head.appendChild(pg);
    const pr = document.createElement('div'); pr.className = 'rh-lblprint'; pr.innerHTML = rows.map((r) => labelHtml(r, Z.cfg, Z.kind).repeat(Number(r.n))).join(''); document.body.appendChild(pr);
    document.body.classList.add('labeling'); btn.disabled = false;
    const done = () => { document.body.classList.remove('labeling'); pg.remove(); pr.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    const imgs = [...pr.querySelectorAll('img')].slice(0, 1); await Promise.all(imgs.map((im) => (im.complete ? 0 : new Promise((res) => { im.onload = im.onerror = res; }))));
    window.print();
  };
}
// ---- Record (Ankit 5 Dec 16:30): labels printed per SKU (total, with MRP, without MRP) and pieces made against labels issued ----
let RC = null;   // { view: 'sku' | 'made', q, data }
const recHtml = () => { const d = RC.data, sm = (d && d.sum) || {}, rows = (d && d.rows) || [], sku = RC.view === 'sku';
  return `<div class="lb-top"><b>${esc(w('title'))}</b></div>
    <div class="seg" data-lmode>${[['p', w('tabP')], ['r', w('tabR')]].map(([k, t]) => `<button data-lmd="${k}" class="${k === 'r' ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>
    <div class="seg">${[['sku', w('bySku')], ['made', w('made')]].map(([k, t]) => `<button data-lrv="${k}" class="${RC.view === k ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>
    <input class="lb-find" data-lrq type="search" autocomplete="off" autocapitalize="characters" placeholder="${esc(w('find'))}" value="${esc(RC.q || '')}">
    ${!d ? '<p class="muted">…</p>' : `<div class="lb-k" data-lrsum>${sku ? `<div><b>${fmtNum(sm.total || 0)}</b><small>${esc(w('tot'))}</small></div><div><b>${fmtNum(sm.with_mrp || 0)}</b><small>${esc(w('wm'))}</small></div><div><b>${fmtNum(sm.no_mrp || 0)}</b><small>${esc(w('nm'))}</small></div>`
      : `<div><b>${fmtNum(sm.made || 0)}</b><small>${esc(w('mk'))}</small></div><div><b>${fmtNum(sm.labels || 0)}</b><small>${esc(w('tot'))}</small></div><div><b>${fmtNum(sm.diff || 0)}</b><small>${esc(w('df'))}</small></div>`}</div>
    ${sku ? '' : `<p class="muted" style="margin:0">${esc(w('madeTip'))}</p>`}
    <button data-lrxl>${esc(w('xl'))}</button>
    <div data-lrlist style="display:grid;gap:8px">${rows.map((r) => sku
      ? `<div class="lb-rc" data-lrrow><div class="l1"><b class="num">${esc(r.sku)}</b><b>${fmtNum(r.total)}</b></div><small>${esc(w('wm'))} ${fmtNum(r.with_mrp)} · ${esc(w('nm'))} ${fmtNum(r.no_mrp)} · ${fmtNum(r.times)} ${esc(w('times'))}</small><small data-stamp>${esc(fmtStamp(r.at, r.by))}</small></div>`
      : `<div class="lb-rc" data-lrrow><div class="l1"><b>${esc(r.d)} · ${esc(fmtName(r.c))}</b><b class="${r.diff < 0 ? 'neg' : r.diff > 0 ? 'pos' : ''}">${r.diff > 0 ? '+' : ''}${fmtNum(r.diff)}</b></div><small>${esc(w('mk'))} ${fmtNum(r.made)} · ${esc(w('tot'))} ${fmtNum(r.labels)} (${esc(w('wm'))} ${fmtNum(r.with_mrp)} · ${esc(w('nm'))} ${fmtNum(r.no_mrp)})</small></div>`).join('') || `<p class="muted">${esc(w('recNone'))}</p>`}</div>`}`; };
async function recLoad(el) { const my = (RC.seq = (RC.seq || 0) + 1); try { const d = await rpc(RC.view === 'sku' ? 'ruh_label_record' : 'ruh_label_made', { p_q: RC.q || '' }); if (!RC || my !== RC.seq) return; RC.data = d; } catch (e) { toast(String(e.message || e), true); RC.data = { rows: [] }; }
  if (el.isConnected) { el.innerHTML = recHtml(); recWire(el); } }
function recWire(el) {
  el.querySelectorAll('[data-lmd]').forEach((b) => b.onclick = () => { if (b.dataset.lmd === 'p') { RC = null; el.innerHTML = html(); wire(el); } });
  el.querySelectorAll('[data-lrv]').forEach((b) => b.onclick = () => { RC.view = b.dataset.lrv; RC.data = null; el.innerHTML = recHtml(); recWire(el); recLoad(el); });
  const q = el.querySelector('[data-lrq]'); let tm; if (q) q.oninput = () => { clearTimeout(tm); RC.q = q.value.trim(); tm = setTimeout(async () => { await recLoad(el); const n = el.querySelector('[data-lrq]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 400); };
  const x = el.querySelector('[data-lrxl]'); if (x) x.onclick = () => { const rows = (RC.data && RC.data.rows) || []; if (!rows.length) return;
    const sheet = RC.view === 'sku' ? [['SKU', 'Design', 'Labels printed', 'With MRP', 'Without MRP', 'Times printed', 'Last printed', 'By'], ...rows.map((r) => [r.sku, r.d || '', r.total, r.with_mrp, r.no_mrp, r.times, fmtStamp(r.at, ''), r.by || ''])]
      : [['Design', 'Colour', 'Made (pcs)', 'Labels printed', 'With MRP', 'Without MRP', 'Difference'], ...rows.map((r) => [r.d, fmtName(r.c), Number(r.made), r.labels, r.with_mrp, r.no_mrp, Number(r.diff)])];
    saveBlob(xlsxBlob(sheet, 'Labels'), fileName(RC.view === 'sku' ? 'Ruh labels by SKU' : 'Ruh made and labels', 'xlsx')); };
}
const css = () => { if (!document.getElementById('rh-lblcss')) { const st = document.createElement('style'); st.id = 'rh-lblcss'; st.textContent = CSS; document.head.appendChild(st); } };
const start = (z, o) => { Z = { cfg: { ...(z.cfg || {}) }, owner: !!z.owner, products: z.products || [], pieces: z.pieces || [], kind: 'barcode', more: !!z.more, q: '', ...o, rows: (z.labels || []).map((r) => rowOf(r, z.cfg)) }; };
/** open the label screen over the page for these SKUs */
export async function openLabels(skus) {
  if (document.querySelector('.rh-lbl')) return; css();
  let z; try { z = await rpc('ruh_label_data', { p_skus: skus }); } catch (e) { return toast(String(e.message || e), true); }
  if (!z || !z.labels || !z.labels.length) return toast('—', true);
  start(z, {}); const el = document.createElement('div'); el.className = 'rh-lbl'; el.innerHTML = html(); document.body.appendChild(el); wire(el);
  const n = el.querySelector('[data-ln]'); if (n && Z.rows.length === 1) n.focus();
}
/** the label screen inside a page (Production > Labels): type a design number, its SKUs come; nothing is listed before that */
export async function mountLabels(root) {
  css(); RC = null; document.querySelectorAll('.rh-lblprint,#rh-lblpage').forEach((y) => y.remove());
  root.innerHTML = '<div class="rh-lbl inl" data-lblroot></div>'; const el = root.firstChild;
  let z; try { z = await rpc('ruh_label_search', { p_q: '' }); } catch (e) { el.innerHTML = `<p class="muted">${esc(String(e.message || e) === 'server' ? 'No access' : String(e.message || e))}</p>`; return; }
  if (!el.isConnected) return;
  start(z, { find: true, inline: true }); el.innerHTML = html(); wire(el); const q = el.querySelector('[data-lq]'); if (q) q.focus();
}
