// Premium look for the ONE Sales app (Ankit 5 Dec 23:01, mock approved): maroon side bar with gold touches, a summary strip on top of
// each screen, coloured name tiles, design photos on every order. Look only — no screen loses a button. Scoped to `.pm` (the two halves
// of the Sales app), so no other app changes.
import { esc } from './core.js';
import { pick } from './words.js';

const W = {
  en: { custs: 'Customers', aGrade: 'A grade', o90: 'Over 90 days', toCall: 'To call today', who: 'Who is the order for?', newOrder: 'New order', bookO: 'Book order', pcsToday: 'Pieces today', valToday: 'Value today', orders: 'Orders', today: 'Today', y12: '12 months' },
  hi: { custs: 'ग्राहक', aGrade: 'A ग्रेड', o90: '90 दिन से ऊपर', toCall: 'आज कॉल करने हैं', who: 'ऑर्डर किसके लिए है?', newOrder: 'नया ऑर्डर', bookO: 'ऑर्डर बुक करें', pcsToday: 'आज के पीस', valToday: 'आज की रक़म', orders: 'ऑर्डर', today: 'आज', y12: '12 महीने' },
  bn: { custs: 'কাস্টমার', aGrade: 'A গ্রেড', o90: '৯০ দিনের বেশি', toCall: 'আজ কল করতে হবে', who: 'অর্ডার কার জন্য?', newOrder: 'নতুন অর্ডার', bookO: 'অর্ডার বুক করুন', pcsToday: 'আজকের পিস', valToday: 'আজকের টাকা', orders: 'অর্ডার', today: 'আজ', y12: '১২ মাস' },
};
export const PW = pick(W);

const CSS = `
.pm-hero{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(120deg,var(--card) 0%,var(--tint) 100%);border:1px solid var(--edge-soft);border-radius:20px;padding:16px 20px}
.pm-hero .pm-ht{flex:1 1 200px;min-width:0}.pm-hero small{display:block;color:var(--gold);font-weight:600;font-size:12.5px}.pm-hero h2{margin:2px 0 0;font-size:26px;line-height:1.2;font-weight:700;color:var(--ink)}
.pm-st{background:var(--card);border:1px solid var(--edge-soft);border-radius:16px;padding:9px 16px;min-width:104px;text-align:left;min-height:0;display:block;color:inherit}
.pm-st b{display:block;font-size:20px;line-height:1.25;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums}.pm-st span{font-size:12px;color:var(--mute)}
.pm-st.gold{background:var(--maroon);border-color:var(--maroon)}.pm-st.gold b{color:var(--edge)}.pm-st.gold span{color:var(--edge)}button.pm-st:hover{background:var(--tint)}button.pm-st.gold:hover{background:var(--maroon-deep)}
.pm-hero .pm-ha{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.pm-gold{background:linear-gradient(180deg,#E3C27A,var(--gold-2))!important;color:var(--ink)!important;box-shadow:0 6px 14px rgba(176,141,87,.35);font-weight:600}
.pm-av{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;font-weight:700;font-size:17px;flex:none;background:var(--maroon-soft);color:var(--maroon)}
.pm-av.gA{background:var(--green-soft);color:var(--green-2)}.pm-av.gB{background:var(--info-soft);color:#2C56A0}.pm-av.gC{background:var(--gold-tint);color:var(--amber)}.pm-av.gD{background:var(--green-soft);color:var(--ink-2)}
.pm-gr{border-radius:8px;padding:3px 10px;font-size:12px;font-weight:700;background:var(--maroon-soft);color:var(--maroon);flex:none}.pm-gr.gA{background:var(--green-soft);color:var(--green-2)}.pm-gr.gB{background:var(--info-soft);color:#2C56A0}.pm-gr.gC{background:var(--gold-tint);color:var(--amber)}.pm-gr.gD{background:var(--green-soft);color:var(--ink-2)}
.pm .btn-main{background:linear-gradient(180deg,var(--maroon-2),var(--maroon-deep));box-shadow:0 6px 14px rgba(107,30,46,.24)}
.pm .sl-row,.pm .lc{border-radius:16px;border:1px solid var(--sand);box-shadow:0 2px 10px rgba(70,30,25,.04)}
.pm .sl-row .sl-nm{font-size:15.5px;font-weight:600}.pm .lc .lc-t{font-size:15.5px;font-weight:600}.pm .sl-pin{background:none!important}.pm .sl-row .sl-amt{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}.pm .sl-row .sl-amt small{display:block;font-weight:400;font-size:11.5px;color:var(--mute)}
.pm .sl-row a.sl-soft,.pm .sl-row button.sl-soft{border-radius:999px;background:var(--gold-tint);border:1px solid var(--edge);color:var(--maroon);font-weight:600;padding:0 18px}
.pm input[type=search]{border-radius:14px;min-height:46px;border-color:var(--edge);box-shadow:0 2px 8px rgba(70,30,25,.04)}
.pm .sl-chips .chip,.pm .cu-chips .chip{background:none;border-radius:0;min-height:38px;padding:0 4px;margin-right:12px;color:var(--mute);font-weight:500;box-shadow:none}
.pm .sl-chips .chip.on,.pm .cu-chips .chip.on{background:none;color:var(--maroon);font-weight:700;box-shadow:inset 0 -3px 0 var(--gold-2)}.pm .sl-chips .chip small,.pm .cu-chips .chip small{color:inherit;opacity:.75;margin-left:5px}
.pm .sl-chips,.pm .cu-chips{border-bottom:1px solid var(--edge-soft);gap:6px}
.pm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.pm-tile{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px 16px;display:grid;justify-items:start;gap:2px;text-align:left;min-height:0;color:var(--ink);box-shadow:0 2px 10px rgba(70,30,25,.04);align-content:start}
.pm-tile:hover{background:var(--card);border-color:var(--edge)}.pm-tile b{font-size:15.5px;font-weight:600;margin-top:8px;overflow-wrap:anywhere}.pm-tile small{color:var(--mute);font-size:12.5px}.pm-tile .pm-chips{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
.pm-tile .pm-go{margin-top:8px;display:inline-flex;align-items:center;min-height:34px;padding:0 14px;border-radius:999px;background:var(--gold-tint);border:1px solid var(--edge);color:var(--maroon);font-weight:600;font-size:13px}
.pm-ths{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 2px}.pm-th{position:relative;width:44px;height:58px;border-radius:9px;overflow:hidden;background:var(--gold-soft);flex:none}
.pm-th img{width:100%;height:100%;object-fit:cover;display:block}.pm-th i{position:absolute;left:0;right:0;bottom:0;background:rgba(40,15,20,.6);color:var(--on-brand);font-style:normal;font-size:10px;line-height:1.5;text-align:center}
.pm-th em{position:absolute;top:2px;right:2px;background:var(--card);color:var(--ink);border-radius:999px;font-style:normal;font-size:10px;font-weight:700;padding:0 5px;line-height:1.6}
.pm-th.more{display:grid;place-items:center;font-weight:700;font-size:13px;color:var(--ink-2)}
.pm .pm-cu{border-radius:20px;border:1px solid var(--edge-soft);background:linear-gradient(140deg,var(--card) 30%,var(--tint) 100%);box-shadow:0 4px 18px rgba(70,30,25,.06);gap:14px}
.pm-cu1{display:flex;gap:12px;align-items:center;min-width:0}.pm-cu1 .pm-av{width:52px;height:52px;border-radius:16px;font-size:21px}.pm-cu-t{flex:1;min-width:0;display:grid;gap:2px}.pm-cu-t b{font-size:16px;font-weight:600;color:var(--ink);overflow-wrap:anywhere}.pm-cu-t small{color:var(--mute);font-size:13px;line-height:1.4}
.pm-cu-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px}.pm-cu-st .pm-st{min-width:0;padding:9px 12px}.pm-cu-st .pm-st span{display:block;font-size:11.5px}.pm-cu-st .pm-st b{font-size:15px;white-space:nowrap}.pm-cu-st .pm-st.bad b{color:var(--red)}
.pm .pm-cu .sl-acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px}.pm .pm-cu .sl-acts>*{min-height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:600;padding:0 10px}
.pm-view{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:0 18px;border-radius:16px;background:linear-gradient(180deg,#E3C27A,var(--gold-2));color:var(--ink);font-weight:700;font-size:15.5px;box-shadow:0 6px 16px rgba(176,141,87,.32);text-align:left}
.pm-view span{flex:1}.pm-view i{font-style:normal;font-size:22px;line-height:1}.pm-view:hover{filter:brightness(1.03)}
.pm .sl-seg[data-oneseg]{background:var(--card);border:1px solid var(--edge-soft);padding:4px;border-radius:16px}.pm .sl-seg[data-oneseg] button{border-radius:12px;font-size:14px}.pm .sl-seg[data-oneseg] button.on{background:var(--maroon);color:var(--on-brand);box-shadow:none}
.pm-none{display:flex;align-items:center;gap:10px;padding:12px 18px;border-radius:14px;border:1px dashed var(--edge);color:var(--mute);font-size:13.5px}.pm-none b{flex:1;font-weight:600;color:var(--ink-2)}
.pm .sl-card{border-radius:18px;border:1px solid var(--sand);box-shadow:0 2px 10px rgba(70,30,25,.04)}
.pm-bill>span{display:grid;gap:1px}.pm-bill b{font-weight:600;font-size:14.5px;color:var(--ink)}.pm-bill .n{text-align:right}.pm-bill .n b{font-variant-numeric:tabular-nums}
.pm-grb{flex:none;display:grid;place-items:center;align-content:center;gap:1px;min-width:64px;height:64px;padding:0 10px;border-radius:18px;background:var(--maroon);color:var(--on-brand);box-shadow:0 6px 16px rgba(107,30,46,.25);text-align:center}.pm-grb b{font-size:30px;line-height:1;font-weight:800}.pm-grb.w b{font-size:17px}.pm-grb small{font-size:11.5px;font-weight:600;opacity:.9;color:inherit}
.pm-grb.gA{background:linear-gradient(160deg,var(--green-2),var(--green));box-shadow:0 6px 16px rgba(31,122,69,.3)}.pm-grb.gB{background:linear-gradient(160deg,#3F6FC4,#274C92);box-shadow:0 6px 16px rgba(44,86,160,.3)}.pm-grb.gC{background:linear-gradient(160deg,var(--gold-2),var(--amber));box-shadow:0 6px 16px rgba(154,106,18,.3)}.pm-grb.gD{background:linear-gradient(160deg,var(--mute),var(--ink-2));box-shadow:none}
.pm-grline{display:flex;align-items:center;gap:12px;margin:0 0 10px}.pm-grline>span{font-size:13px;color:var(--mute)}
.pm-stp{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}.pm-stp span{font-size:11px;padding:3px 9px;border-radius:999px;background:var(--gold-tint);color:var(--faint);font-weight:600}.pm-stp span.on{background:var(--maroon);color:var(--on-brand)}
@media (min-width:900px){
  .pm .rh-nav{background:linear-gradient(180deg,var(--maroon),var(--maroon-deep));box-shadow:none;backdrop-filter:none}
  .pm .rh-nav button{color:var(--red-soft)}.pm .rh-nav button:hover{background:rgba(255,255,255,.08);color:var(--on-brand)}
  .pm .rh-nav button.on{background:rgba(255,255,255,.14);color:var(--on-brand);font-weight:600;box-shadow:inset 3px 0 0 var(--gold-2)}
  .pm .rh-nav button i{background:var(--gold-2);color:var(--maroon-deep);font-weight:700}
  .pm-ogrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}.pm-ogrid>.lc{margin:0}.pm-ogrid>[data-oopened]{grid-column:1/-1}
}
@media (max-width:899px){.pm .sl-row{display:flex;flex-wrap:wrap;row-gap:8px}.pm .sl-row>.st{justify-self:auto}.pm .sl-row>.sl-tx{flex:1 1 calc(100% - 124px)}.pm .sl-row>.pm-gr,.pm .sl-row>.st:not(:has(.sl-pin)),.pm .sl-row>.sl-amt,.pm .sl-row>.sl-soft,.pm .sl-row>a{order:2}.pm .sl-row>.sl-amt{margin-left:auto;text-align:right}.pm .sl-row>.pm-gr{margin-left:52px}.pm .sl-row .sl-amt small{display:inline;margin-left:6px}.pm .pm-hero .sl-main{position:static;min-height:44px}
  .pm-hero{padding:12px 14px;border-radius:16px;gap:8px}.pm-hero h2{font-size:21px}.pm-st{flex:1 1 40%;min-width:0;padding:8px 12px}.pm-st b{font-size:17px}.pm-grid{grid-template-columns:1fr 1fr}.pm-tile{padding:12px}}`;

export function pmCss() { if (typeof document === 'undefined' || document.getElementById('pm-css')) return; const st = document.createElement('style'); st.id = 'pm-css'; st.textContent = CSS; document.head.appendChild(st); }
const gCls = (g) => ({ A: ' gA', B: ' gB', C: ' gC', Dormant: ' gD' })[g] || '';
/** the coloured name tile: first letter, tinted by grade */
export const pmAv = (name, grade) => `<span class="pm-av${gCls(grade)}" aria-hidden="true">${esc(String(name || '?').trim().charAt(0).toUpperCase())}</span>`;
/** the BIG grade badge for an opened customer / vendor / Arath page (Ankit 6 Dec: "grading must be big and prominent"). Staff screens only. */
export const pmGradeBig = (g, label = 'Grade') => (g ? `<span class="pm-grb${gCls(g)}${String(g).length > 2 ? ' w' : ''}" data-grbig><b>${esc(g)}</b><small>${esc(label)}</small></span>` : '');
export const pmGrade = (g) => (g ? `<span class="pm-gr${gCls(g)}">${esc(g)}</span>` : '');
/** the strip on top: { small, title, stats: [{ v, l, gold, attr }], right (html) }. A stat with attr is a button. */
export const pmHero = (o) => `<div class="pm-hero" data-pmhero><div class="pm-ht">${o.small ? `<small>${esc(o.small)}</small>` : ''}<h2>${esc(o.title)}</h2></div>${(o.stats || []).filter(Boolean).map((s) =>
  s.attr ? `<button class="pm-st${s.gold ? ' gold' : ''}" ${s.attr}><b>${esc(s.v)}</b><span>${esc(s.l)}</span></button>` : `<div class="pm-st${s.gold ? ' gold' : ''}"><b>${esc(s.v)}</b><span>${esc(s.l)}</span></div>`).join('')}${o.right ? `<div class="pm-ha">${o.right}</div>` : ''}</div>`;
/** design photos of one order: [{ d, q, pic, tint }] — at most `max`, then "+N" */
export const pmThumbs = (list, max = 5) => (list.length ? `<div class="pm-ths" data-pmths>${list.slice(0, max).map((x) => `<span class="pm-th" title="${esc(x.d)}">${x.pic ? `<img loading="lazy" decoding="async" src="${esc(x.pic)}" alt=""${x.tint ? ` data-tint="${esc(x.tint)}"` : ''}>` : ''}<em>${esc(x.q)}</em><i>${esc(x.d)}</i></span>`).join('')}${list.length > max ? `<span class="pm-th more">+${list.length - max}</span>` : ''}</div>` : '');
/** step pills: names = 4 words, n = how many are done */
export const pmSteps = (names, n) => `<div class="pm-stp" data-steps="${n}">${names.map((x, i) => `<span class="${i < n ? 'on' : ''}">${esc(x)}</span>`).join('')}</div>`;
