// Ruh Central › App settings › App colours (Ankit 1 Jan 2027). Screen only: it SHOWS the one list of colours and saves nothing.
// The shade of each colour is read live from the values file (shared/look.css), so this page can never differ from the app.
import { esc } from '../../shared/core.js';
import { lang } from '../../shared/words.js';
import { APP_COLOURS } from '../../shared/app_colours.js';
import { howTo } from '../../shared/clean.js';

const T = (o) => (o && (o[lang()] || o.en)) || '';
const W = {
  en: { how: 'One list for the whole of Ruh. Every screen, slip, paper and alert takes its colour from here. Each colour has one fixed shade. A colour is changed in one place only, and then every screen and paper follows.', used: 'Used in', foot: 'To change a colour, ask. Nothing is changed from this page.' },
  hi: { how: 'पूरे रूह के लिए एक ही सूची। हर स्क्रीन, स्लिप, काग़ज़ और अलर्ट अपना रंग यहीं से लेता है। हर रंग का एक ही तय शेड है। रंग सिर्फ़ एक जगह बदलता है, फिर हर स्क्रीन और काग़ज़ वही रंग लेता है।', used: 'कहाँ लगा है', foot: 'रंग बदलना हो तो कहें। इस पेज से कुछ नहीं बदलता।' },
  bn: { how: 'পুরো রুহের জন্য একটাই তালিকা। প্রতিটি স্ক্রিন, স্লিপ, কাগজ ও অ্যালার্ট এখান থেকেই রং নেয়। প্রতিটি রঙের একটাই নির্দিষ্ট শেড। রং শুধু এক জায়গায় বদলায়, তারপর সব স্ক্রিন ও কাগজ সেই রং নেয়।', used: 'কোথায় আছে', foot: 'রং বদলাতে হলে বলুন। এই পাতা থেকে কিছু বদলায় না।' },
};
const w = (k) => (W[lang()] || W.en)[k];
const shade = (name) => { try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim().toUpperCase(); } catch { return ''; } };
const CSS = `<style>
.ac{display:grid;gap:var(--gap)}.ac-how{margin:0;color:var(--mute);font-size:13px;line-height:1.45}
.ac h4{margin:6px 2px -4px;font-size:13px;color:var(--mute);font-weight:600}
.ac-box{background:var(--card);border:1px solid var(--edge);border-radius:var(--r);overflow:hidden}
.ac-row{padding:12px 14px;border-top:1px solid var(--edge);display:grid;gap:6px}.ac-row:first-child{border-top:0}
.ac-1{display:flex;align-items:center;gap:12px;min-width:0}.ac-sw{flex:none;width:36px;height:36px;border-radius:10px;border:1px solid var(--edge)}
.ac-t{flex:1;min-width:0;display:grid}.ac-t b{font-size:15px}.ac-t span{font-size:13px;color:var(--mute)}
.ac-code{flex:none;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;background:var(--tint);color:var(--ink);padding:4px 8px;border-radius:8px}
.ac-use{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-left:48px;font-size:13px;color:var(--mute)}
.ac-use a{display:inline-flex;align-items:center;min-height:32px;padding:0 10px;border-radius:999px;border:1px solid var(--edge);background:var(--card);color:var(--maroon);font-weight:600;font-size:13px;text-decoration:none}
.ac-use i{font-style:normal;padding:4px 10px;border-radius:999px;background:var(--tint);color:var(--ink)}
@media (max-width:640px){.ac-use{margin-left:0}}
</style>`;
export function appColoursView() {
  return `${CSS}<div class="ac" data-appcol>${howTo(esc(w('how')))}${APP_COLOURS.map((grp) => `<h4>${esc(T(grp.g))}</h4><div class="ac-box">${grp.rows.map(([name, nm, means, used]) => {
    const sh = shade(name);
    return `<div class="ac-row" data-ac="${esc(name)}"><div class="ac-1"><span class="ac-sw" style="background:var(${esc(name)})"></span><span class="ac-t"><b>${esc(T(nm))}</b><span>${esc(T(means))}</span></span><code class="ac-code">${esc(sh)}</code></div>
      <div class="ac-use"><span>${esc(w('used'))}:</span>${used.map(([pl, link]) => (link ? `<a href="/${esc(link)}" data-aclink>${esc(T(pl))} ›</a>` : `<i>${esc(T(pl))}</i>`)).join('')}</div></div>`; }).join('')}</div>`).join('')}<p class="ac-how">${esc(w('foot'))}</p></div>`;
}
