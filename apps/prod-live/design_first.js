/* Production — design number first on the Give slip (Ankit 19 Dec 2026): under the design number two tabs, New lot | History,
 * then everything else. History = every lot of the design (who, days, short, sold / left) + its POs. New lot = small offers from
 * the data: colours made before, fill like the last lot, who did it last, usual days, fabric check, unsold stock, lot size.
 * Every offer only FILLS A BOX on the slip — the slip saves through the same door with the same body. If a read fails, the offer
 * is simply not shown and the slip works as before. */
import { esc } from '../../shared/core.js';
import { rpc } from '../../shared/auth.js';
import { lang } from '../../shared/words.js';
import { fmtName, fmtNum, fmtDay, fmtQty, plural } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { dKey } from './centre_calc.js';
import { designHistory, coloursBefore, colourCheck, lastKarigar, usualDays, karigarFacts, lastLot, fabricCheck, inWork, lotHint, makeAgain, poRows, lotsOfDesign, planFor } from './design_first_calc.js';

const W = {
  en: { tNew: 'New lot', tHist: 'History', first: 'First lot of this design.', lots1: 'lot', lots2: 'lots', open: 'running', done: 'done', pcs: 'pcs', made: 'made', short: 'short', rej: 'rejected',
    days: 'days', late: 'late', withK: 'with him', back: 'back', sold: 'Sold', left: 'Left', soldUp: 'Sales up to', pos: 'Purchase orders', poNone: 'No PO for this design.', gotFull: 'received', gotPart: 'part received', gotNone: 'not received',
    before: 'Colours made before', tapCol: 'Tap to add', newCol: 'New colour for this design.', near: 'Looks like', keep: 'Keep', useCol: 'Use',
    like: 'Fill like last lot', sure: 'Replace what is typed?', lastK: 'Last time', usual: 'Usual', from1: 'from', give1: 'give', give2: 'gives', dueSet: 'Set receive by',
    holds: 'Holding now', overdue: 'overdue', rejK: 'Rejected from him here', of: 'of',
    unsold: 'Unsold', inStock: 'in stock', making: 'being made', stockOn: 'Stock on', lot: 'Suggested lot', wk: 'a week', keepW: 'weeks to keep', sizes: 'Sizes that sold', sizesLast: 'Sizes last lot', szSave: 'Save these sizes with the lot', szOn: 'Sizes will be saved with the lot',
    fab: 'Fabric check', need: 'need', have: 'have', fabShort: 'short by', fabOk: 'enough', again: 'Make again', againNone: 'Nothing to make again.', designs: 'designs', loading: 'Reading…', noHist: 'Could not read the POs.' },
  hi: { tNew: 'नया लॉट', tHist: 'हिस्ट्री', first: 'इस डिज़ाइन का पहला लॉट।', lots1: 'लॉट', lots2: 'लॉट', open: 'चालू', done: 'पूरा', pcs: 'पीस', made: 'बने', short: 'कम', rej: 'रिजेक्ट',
    days: 'दिन', late: 'लेट', withK: 'उसके पास', back: 'वापस', sold: 'बिका', left: 'बचा', soldUp: 'बिक्री इस तारीख तक', pos: 'परचेज़ ऑर्डर', poNone: 'इस डिज़ाइन का कोई PO नहीं।', gotFull: 'मिल गया', gotPart: 'कुछ मिला', gotNone: 'नहीं मिला',
    before: 'पहले बने रंग', tapCol: 'जोड़ने के लिए दबाएँ', newCol: 'इस डिज़ाइन के लिए नया रंग।', near: 'मिलता-जुलता', keep: 'रखें', useCol: 'यह लें',
    like: 'पिछले लॉट जैसा भरें', sure: 'भरा हुआ बदलें?', lastK: 'पिछली बार', usual: 'आम तौर पर', from1: 'आधार', give1: 'बार', give2: 'बार', dueSet: 'वापसी तारीख लगाएँ',
    holds: 'अभी उसके पास', overdue: 'लेट', rejK: 'यहाँ उसके रिजेक्ट', of: 'में से',
    unsold: 'बिना बिका', inStock: 'स्टॉक में', making: 'बन रहा है', stockOn: 'स्टॉक की तारीख', lot: 'सुझाया लॉट', wk: 'हर हफ़्ते', keepW: 'हफ़्ते का स्टॉक', sizes: 'जो साइज़ बिके', sizesLast: 'पिछले लॉट के साइज़', szSave: 'ये साइज़ लॉट के साथ सेव करें', szOn: 'साइज़ लॉट के साथ सेव होंगे',
    fab: 'कपड़े की जाँच', need: 'चाहिए', have: 'है', fabShort: 'कम', fabOk: 'काफ़ी है', again: 'फिर बनाएँ', againNone: 'फिर बनाने को कुछ नहीं।', designs: 'डिज़ाइन', loading: 'पढ़ रहा है…', noHist: 'PO नहीं पढ़ पाए।' },
  bn: { tNew: 'নতুন লট', tHist: 'হিস্ট্রি', first: 'এই ডিজাইনের প্রথম লট।', lots1: 'লট', lots2: 'লট', open: 'চলছে', done: 'শেষ', pcs: 'পিস', made: 'তৈরি', short: 'কম', rej: 'রিজেক্ট',
    days: 'দিন', late: 'দেরি', withK: 'তার কাছে', back: 'ফেরত', sold: 'বিক্রি', left: 'বাকি', soldUp: 'বিক্রি এই তারিখ পর্যন্ত', pos: 'পারচেজ অর্ডার', poNone: 'এই ডিজাইনের কোনো PO নেই।', gotFull: 'পাওয়া গেছে', gotPart: 'কিছু পাওয়া গেছে', gotNone: 'পাওয়া যায়নি',
    before: 'আগে তৈরি রং', tapCol: 'যোগ করতে চাপুন', newCol: 'এই ডিজাইনের জন্য নতুন রং।', near: 'মিল আছে', keep: 'রাখুন', useCol: 'এটা নিন',
    like: 'আগের লটের মতো ভরুন', sure: 'লেখাটা বদলাবেন?', lastK: 'গতবার', usual: 'সাধারণত', from1: 'ভিত্তি', give1: 'বার', give2: 'বার', dueSet: 'ফেরতের তারিখ বসান',
    holds: 'এখন তার কাছে', overdue: 'দেরি', rejK: 'এখানে তার রিজেক্ট', of: 'এর মধ্যে',
    unsold: 'অবিক্রিত', inStock: 'স্টকে', making: 'তৈরি হচ্ছে', stockOn: 'স্টকের তারিখ', lot: 'প্রস্তাবিত লট', wk: 'প্রতি সপ্তাহে', keepW: 'সপ্তাহের স্টক', sizes: 'যে সাইজ বিক্রি হয়েছে', sizesLast: 'আগের লটের সাইজ', szSave: 'এই সাইজ লটের সাথে সেভ করুন', szOn: 'সাইজ লটের সাথে সেভ হবে',
    fab: 'কাপড় পরীক্ষা', need: 'লাগবে', have: 'আছে', fabShort: 'কম', fabOk: 'যথেষ্ট', again: 'আবার বানান', againNone: 'আবার বানানোর কিছু নেই।', designs: 'ডিজাইন', loading: 'পড়ছে…', noHist: 'PO পড়া গেল না।' },
};
export const DL = (k) => (W[lang()] || W.en)[k] || W.en[k] || k;

// one read per design, kept for 2 minutes. A failed read is remembered as { fail: true } so the slip is never held up by it.
const BRIEF = {};
export function briefOf(design, redraw) {
  const k = dKey(design); if (!k) return null;
  const f = BRIEF[k];
  if (!f || (Date.now() - f.at > 120e3 && !f.busy)) {
    BRIEF[k] = { at: Date.now(), busy: true, v: f ? f.v : null };
    rpc('ruh_prod_design_brief', { p_design: design }).then((v) => { BRIEF[k] = { at: Date.now(), v: v && v.ok ? v : { fail: true } }; if (redraw) redraw(); })
      .catch(() => { BRIEF[k] = { at: Date.now(), v: { fail: true } }; if (redraw) redraw(); });
  }
  return BRIEF[k].v;
}
export const dfReset = () => { Object.keys(BRIEF).forEach((k) => delete BRIEF[k]); };

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL', '5XL', '6XL'];
const sizeTxt = (o) => Object.keys(o || {}).sort((a, c) => { const i = SIZE_ORDER.indexOf(a), j = SIZE_ORDER.indexOf(c); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(c); }).map((k) => `${esc(k)} ${fmtNum(o[k])}`).join(' · ');
const qtyTxt = (o) => Object.keys(o || {}).map((u) => fmtQty(o[u], u)).join(' + ');

/** the two tabs under the design number. n = lots of the design so far */
export function dfTabs(i, x, bundles) {
  if (!x.design) return '';
  const n = lotsOfDesign(bundles, x.design).length, on = x.tab === 'hist';
  return `<div class="df-tabs" data-dftabs="${i}"><button type="button" class="${on ? '' : 'on'}" data-dft="${i}|new">${esc(DL('tNew'))}</button><button type="button" class="${on ? 'on' : ''}" data-dft="${i}|hist">${esc(DL('tHist'))}${n ? ` <b>${n}</b>` : ''}</button></div>`;
}

/** History: every lot of the design, newest first, then its POs. mgr → sold / left and supplier names (the server decides what it sends). */
export function dfHistory(i, x, { bundles, today, redraw }) {
  const br = briefOf(x.design, redraw), sales = br && br.sales ? br.sales : null;
  const h = designHistory(bundles, x.design, today, { sales });
  const lots = h.lots.map((l) => `<div class="df-lot" data-dflot="${esc(l.job)}"><div class="df-lh"><b>${esc(l.job)}</b><small>${esc(fmtDay(l.date))} · ${l.done ? esc(DL('done')) : esc(DL('open'))}</small></div>
      <div class="df-cols">${l.colours.map((c) => `<span>${esc(fmtName(c.colour))}${c.lot ? ` <b>${fmtNum(c.lot)}</b>` : ''}</span>`).join('')}</div>
      ${l.work.map((w) => `<div class="df-w"><span><b>${esc(stageName(w.stage))}</b> · ${esc(fmtName(w.karigar))}</span><small>${esc(qtyTxt(w.given))}${w.open ? ` · ${esc(DL('withK'))} ${esc(qtyTxt(w.pending))}` : ''} · ${w.days} ${esc(DL('days'))}${w.late ? ` · <i class="red">${esc(DL('late'))}</i>` : ''}</small></div>`).join('')}
      <div class="df-ft">${l.pcs ? `<span>${fmtNum(l.pcs)} ${esc(DL('pcs'))}</span>` : ''}${l.made ? `<span>${esc(DL('made'))} ${fmtNum(l.made)}</span>` : ''}${l.short ? `<span class="red">${esc(DL('short'))} ${fmtNum(l.short)}</span>` : ''}${l.rej ? `<span class="red">${esc(DL('rej'))} ${fmtNum(l.rej)}</span>` : ''}${l.sold != null ? `<span>${esc(DL('sold'))} ${fmtNum(l.sold)} · ${esc(DL('left'))} ${fmtNum(l.left)}</span>` : ''}</div></div>`).join('');
  const pr = br && !br.fail ? poRows(br.pos) : null;
  const pos = !br ? `<small class="muted">${esc(DL('loading'))}</small>` : br.fail ? `<small class="muted">${esc(DL('noHist'))}</small>` : pr.length
    ? pr.map((p) => `<div class="df-po"><span><b class="keepcase">${esc(p.po)}</b>${p.sup ? ` · ${esc(fmtName(p.sup))}` : ''}<br><small class="muted">${esc(fmtDay(p.date))}${p.colours.length ? ' · ' + p.colours.slice(0, 4).map((c) => esc(fmtName(c))).join(', ') : ''}</small></span>
        <small>${p.sum.map((s) => esc(fmtQty(s.qty, s.uom))).join(' + ')}<br><i class="${p.got === 'full' ? 'grn' : p.got === 'part' ? 'amb' : 'muted'}">${esc(DL(p.got === 'full' ? 'gotFull' : p.got === 'part' ? 'gotPart' : 'gotNone'))}</i></small></div>`).join('')
    : `<small class="muted">${esc(DL('poNone'))}</small>`;
  return `<div class="df-hist" data-dfhist="${i}">${h.n ? lots : `<small class="muted">${esc(DL('first'))}</small>`}
    ${sales && sales.upto ? `<small class="muted">${esc(DL('soldUp'))} ${esc(fmtDay(sales.upto))}</small>` : ''}
    <b class="df-h">${esc(DL('pos'))}</b>${pos}</div>`;
}

/** New lot offers, shown inside the design's card once a stage is picked. ctx = { bundles, today, stage, karigar, dueBack, redraw, planOf, availOf, armed } */
export function dfOffers(i, x, ctx) {
  if (!x.design || x.sample) return '';
  const { bundles, today, stage, karigar } = ctx, out = [];
  const before = coloursBefore(bundles, x.design), last = lastLot(bundles, x.design, ctx.planOf);
  const typed = new Set((x.nw || []).map((n) => (n.colour || '').toUpperCase().replace(/[^A-Z0-9]/g, '')));
  if (before.length) out.push(`<div class="df-o" data-dfbefore="${i}"><small class="muted">${esc(DL('before'))} · ${esc(DL('tapCol'))}</small><div class="df-chips">${before.map((c) => `<button type="button" class="chip${typed.has(c.key) ? ' on' : ''}" data-dfc="${i}|${esc(c.colour)}">${esc(fmtName(c.colour))}${c.lot ? ` <small>${fmtNum(c.lot)}</small>` : ''}</button>`).join('')}</div>
    ${last ? `<button type="button" class="chip df-like" data-dfl="${i}">${ctx.armed === 'dfl|' + i ? esc(DL('sure')) : `${esc(DL('like'))} · ${esc(last.job)}`}</button>` : ''}</div>`);
  // who did this stage last time + what the data says about the karigar picked now (facts only)
  const lk = stage ? lastKarigar(bundles, x.design, stage) : null;
  if (lk && String(lk.karigar).toUpperCase() !== String(karigar || '').toUpperCase()) out.push(`<div class="df-o"><small class="muted">${esc(DL('lastK'))} · ${esc(stageName(stage))}</small><button type="button" class="chip" data-dfk="${esc(lk.karigar)}">${esc(fmtName(lk.karigar))}</button></div>`);
  const ud = stage ? usualDays(bundles, x.design, stage, karigar) : null;
  if (ud && ud.days > 0) out.push(`<div class="df-o" data-dfud><small class="muted">${esc(DL('usual'))} ${ud.days} ${esc(DL('days'))} · ${esc(DL('from1'))} ${plural(ud.n, DL('give1'), DL('give2'))}</small><button type="button" class="chip" data-dfd="${ud.days}">${esc(DL('dueSet'))}</button></div>`);
  const kf = stage && karigar ? karigarFacts(bundles, stage, karigar, today) : null;
  if (kf && (kf.held > 0 || kf.overdue > 0 || kf.rej > 0)) out.push(`<div class="df-o${kf.overdue || kf.rej ? ' amb' : ''}" data-dfkf><small>${esc(fmtName(karigar))}: ${[kf.held > 0 ? `${esc(DL('holds'))} ${fmtNum(kf.held)} ${esc(DL('pcs'))} · ${plural(kf.lots, DL('lots1'), DL('lots2'))}` : '', kf.overdue ? `${kf.overdue} ${esc(DL('overdue'))}` : '', kf.rej > 0 ? `${esc(DL('rejK'))} ${fmtNum(kf.rej)}${kf.rejOf > 0 ? ` ${esc(DL('of'))} ${fmtNum(kf.rejOf)}` : ''}` : ''].filter(Boolean).join(' · ')}</small></div>`);
  // fabric check: only when the last lot gives a fabric-per-piece figure AND the stock of that fabric is known
  const pcs = (x.nw || []).reduce((a, n) => a + (Number(n.lot) || 0), 0);
  const fc = last && last.fab.length && ctx.availOf ? fabricCheck(last.fab, pcs, ctx.availOf) : [];
  if (fc.length) out.push(`<div class="df-o${fc.some((f) => f.short > 0) ? ' amb' : ''}" data-dffab><small><b>${esc(DL('fab'))}</b> · ${fmtNum(pcs)} ${esc(DL('pcs'))}</small>${fc.map((f) => `<small>${esc(fmtName(f.fabric))}: ${esc(DL('need'))} ${esc(fmtQty(f.need, f.uom))} · ${esc(DL('have'))} ${esc(fmtQty(f.avail, f.uom))} · ${f.short > 0 ? `<b class="red">${esc(DL('fabShort'))} ${esc(fmtQty(f.short, f.uom))}</b>` : esc(DL('fabOk'))}</small>`).join('')}</div>`);
  // sales side (manager and up — the server sends sales only to them)
  const br = briefOf(x.design, ctx.redraw), s = br && br.sales ? br.sales : null;
  if (s) {
    const making = inWork(bundles, x.design), hint = lotHint(s, br.weeks, making);
    const known = s.stock != null;   // null = the design is not in the newest stock file → no stock figure is shown
    if ((known && s.stock > 0) || making > 0) out.push(`<div class="df-o${known && s.stock > 0 ? ' amb' : ''}" data-dfunsold><small><b>${esc(DL('unsold'))}</b>: ${[known ? `${fmtNum(s.stock)} ${esc(DL('inStock'))}` : '', making > 0 ? `${fmtNum(making)} ${esc(DL('making'))}` : '', known && s.stockOn ? `${esc(DL('stockOn'))} ${esc(fmtDay(s.stockOn))}` : ''].filter(Boolean).join(' · ')}</small></div>`);
    if (hint) out.push(`<div class="df-o" data-dfhint><small><b>${esc(DL('lot'))}: ${fmtNum(hint.need)} ${esc(DL('pcs'))}</b> · ${fmtNum(hint.rate)} ${esc(DL('wk'))} · ${fmtNum(hint.weeks)} ${esc(DL('keepW'))}</small></div>`);
  }
  // sizes: per colour of the new lot, in the share that sold (manager and up) or as the last lot planned them. A manager can tick to save them with the lot.
  const plan = dfPlan(x, bundles, s, ctx.planOf);
  if (plan.length) out.push(`<div class="df-o" data-dfsz><small><b>${esc(DL(plan[0].from === 'sales' ? 'sizes' : 'sizesLast'))}</b></small>${plan.map((p) => `<small>${esc(fmtName(p.colour))} ${fmtNum(p.lot)}: ${sizeTxt(p.sizes)}</small>`).join('')}
    ${ctx.canPlan ? `<button type="button" class="chip${x.planOn ? ' on' : ''}" data-dfpz="${i}">${esc(DL(x.planOn ? 'szOn' : 'szSave'))}</button>` : ''}</div>`);
  else if (s && Object.keys(s.sizes || {}).length) out.push(`<div class="df-o" data-dfsz><small><b>${esc(DL('sizes'))}</b>: ${sizeTxt(s.sizes)}</small></div>`);
  return out.length ? `<div class="df-offers" data-dfoffers="${i}">${out.join('')}</div>` : '';
}

/** the sizes to offer (and, when ticked, to save) for the new colours of a design. sales = the brief's sales | null */
export function dfPlan(x, bundles, sales, planOf) {
  const last = lastLot(bundles, x.design, planOf), by = {};
  if (last) last.colours.forEach((c) => { if (c.sizes) by[String(c.colour).toUpperCase().replace(/[^A-Z0-9]/g, '')] = c.sizes; });
  return planFor(x.nw || [], sales && Object.keys(sales.sizes || {}).length ? sales.sizes : null, (c) => by[String(c).toUpperCase().replace(/[^A-Z0-9]/g, '')] || null);
}
export const briefNow = (design) => { const f = BRIEF[dKey(design)]; return f && f.v && !f.v.fail ? f.v : null; };

/** under a colour picked for the new lot: is it new for this design? Shown once, never blocks a save. n = the colour block (n.keep = staff said keep) */
export function dfColourNote(i, j, x, n, bundles) {
  if (!n || !n.colour || n.keep) return '';
  const before = coloursBefore(bundles, x.design), c = colourCheck(n.colour, before); if (!c.isNew) return '';
  return `<div class="gs-amb df-new" data-dfnew="${i}|${j}" style="margin:8px 10px 0"><b>${esc(DL('newCol'))}</b>${c.near ? ` ${esc(DL('near'))} ${esc(fmtName(c.near))}.` : ''}
    <div class="df-chips">${before.slice(0, 6).map((b) => `<button type="button" class="chip" data-dfuse="${i}|${j}|${esc(b.colour)}">${esc(DL('useCol'))} ${esc(fmtName(b.colour))}</button>`).join('')}<button type="button" class="chip on" data-dfkeep="${i}|${j}">${esc(DL('keep'))}</button></div></div>`;
}

/** "Make again" (manager and up): designs whose stock and running lots fall short of the weeks Ankit keeps. Hidden until that rule is set. */
let AGAIN = null, againAt = 0;
export async function loadAgain(redraw = () => {}) {
  if (Date.now() - againAt < 300e3) return; againAt = Date.now();
  try { const r = await rpc('ruh_prod_make_again'); AGAIN = r && r.ok && r.weeks > 0 ? r : null; } catch { AGAIN = null; }
  redraw();
}
export const againList = (bundles) => (AGAIN ? makeAgain(AGAIN.rows, bundles, AGAIN.weeks, AGAIN.upto) : []);
export function againHtml(bundles) {
  if (!AGAIN) return '';
  const list = againList(bundles);
  return `<div class="card df-again" data-dfagain><b>${esc(DL('again'))}</b> <small class="muted">${fmtNum(AGAIN.weeks)} ${esc(DL('keepW'))}${AGAIN.upto ? ` · ${esc(DL('soldUp'))} ${esc(fmtDay(AGAIN.upto))}` : ''}</small>
    ${list.length ? list.slice(0, 12).map((r) => `<button type="button" class="df-ag" data-dfag="${esc(r.design)}"><span><b>${esc(r.design)}</b><br><small class="muted">${fmtNum(r.rate)} ${esc(DL('wk'))} · ${fmtNum(r.stock)} ${esc(DL('inStock'))}${r.making ? ` · ${fmtNum(r.making)} ${esc(DL('making'))}` : ''}</small></span><b>${fmtNum(r.need)} ${esc(DL('pcs'))}</b></button>`).join('') : `<small class="muted">${esc(DL('againNone'))}</small>`}</div>`;
}

export const DF_CSS = `.df-tabs{display:inline-flex;border:1px solid var(--sand,var(--edge));border-radius:999px;overflow:hidden;background:var(--card);justify-self:start}
.df-tabs button{border:0;background:none;min-height:40px;padding:6px 16px;font-weight:600;color:var(--muted,var(--mute))}.df-tabs button.on{background:var(--brand,var(--maroon));color:var(--on-brand)}.df-tabs b{font-weight:700}
.df-hist{display:grid;gap:8px}.df-h{margin-top:6px}.df-lot{border:1px solid var(--edge-soft);border-radius:12px;padding:10px;display:grid;gap:6px;background:var(--card)}
.df-lh{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.df-cols{display:flex;flex-wrap:wrap;gap:6px}.df-cols span{background:var(--ivory);border-radius:999px;padding:2px 10px;font-size:13px}
.df-w{display:flex;justify-content:space-between;gap:8px;font-size:13px;flex-wrap:wrap}.df-w small{color:var(--muted,var(--mute))}.df-ft{display:flex;flex-wrap:wrap;gap:10px;font-size:13px;border-top:1px solid var(--gold-soft);padding-top:6px}
.df-po{display:flex;justify-content:space-between;gap:8px;border:1px solid var(--edge-soft);border-radius:12px;padding:8px 10px;background:var(--card)}.df-po small:last-child{text-align:right}
.df-offers{display:grid;gap:6px}.df-o{display:grid;gap:4px;background:var(--ivory);border-radius:10px;padding:8px 10px}.df-o.amb{background:var(--gold-tint)}.df-chips{display:flex;flex-wrap:wrap;gap:6px}
.df-o .chip{justify-self:start}.df-like{font-weight:600}.df-new .df-chips{margin-top:6px}.df-hist i,.df-o i{font-style:normal}.df-hist .red,.df-o .red{color:var(--red,var(--red-2))}.df-hist .grn{color:var(--green,var(--green))}.df-hist .amb{color:var(--amber)}
.df-again{display:grid;gap:6px}.df-ag{display:flex;justify-content:space-between;gap:8px;align-items:center;text-align:left;border:1px solid var(--edge-soft);border-radius:12px;padding:8px 10px;background:var(--card);min-height:48px}`;
