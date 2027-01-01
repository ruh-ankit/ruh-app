// Ruh design card — ONE card for every app that shows designs (Price List and Customer App), so both always look the same.
// Markup and CSS are the Price List card (web/apps/pricelist/screens.js cardTile + .pl-* styles, 1 Dec 2026).
// Each app adds its own extras through `tags` (chips under the price) and `corner` (a badge on the photo).
// Colour names: the server list first (pricelist.colour_names / Colour Code list), then the same fallback the Price List uses.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const DESIGN_CARD_CSS = `.pl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:14px}
@media(max-width:600px){.pl-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
.pl-card{display:grid;align-content:start;padding:0;border-radius:12px;background:var(--card);box-shadow:var(--shadow);overflow:hidden;text-align:left;color:var(--ink);font-weight:400;min-width:0;position:relative}
button.pl-card:hover{background:var(--card);box-shadow:var(--shadow),0 0 0 1px var(--sand)}
.pl-ph{width:100%;aspect-ratio:3/4;object-fit:cover;background:var(--gold-soft) url(./ruh-logo.png) center/36px no-repeat;display:block}
.pl-ph.none{background-size:40px;opacity:.6}
.pl-ph.none:not(.na){background:var(--tint,#F1EDE2);opacity:1;display:grid;place-items:center}.pl-ph.none:not(.na)::after{content:'NA';font:600 15px var(--sans);color:var(--mute,#56645F)}
.pl-ph.na{background:color-mix(in srgb,var(--na,#DCD9CA) 26%,#F6F2E8);opacity:1;display:grid;place-items:center}.pl-ph.na b{font:600 15px var(--sans);color:color-mix(in srgb,var(--na,#56645F) 50%,#56645F)}
.pl-tx{padding:10px 12px 12px;display:grid;gap:3px;min-width:0}
.pl-d{font-size:15px;font-weight:600}
.pl-s{font-size:13px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-pr{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}.pl-pr s{font-size:12px;font-weight:400;color:var(--mute);margin-left:6px}
.pl-pr.no{font-size:13px;font-weight:400;color:var(--mute)}
.pl-tags{display:flex;gap:4px;flex-wrap:wrap;margin-top:2px}.pl-tags .chip,.pl-tags .st{font-size:12px;min-height:0;height:auto;padding:2px 8px;line-height:1.4}
.pl-corner{position:absolute;top:8px;left:8px;background:var(--maroon);color:#fff;border-radius:999px;font-size:12px;padding:2px 8px}
.pl-corner.dark{background:var(--ink)}`;

/** the card: { d, name, pic, price (html), tags (html), corner, cornerDark, attr, eager } */
export const designTile = (o) => `<button class="pl-card pl" ${o.attr || ''}>
    ${o.pic ? `<img class="pl-ph" ${o.eager ? '' : 'loading="lazy"'} decoding="async" src="${esc(o.pic)}" alt="" data-nopic="1"${o.tint ? ` data-tint="${esc(o.tint)}"` : ''}>` : naTile(o.tint)}
    ${o.corner ? `<span class="pl-corner${o.cornerDark ? ' dark' : ''}">${esc(o.corner)}</span>` : ''}
    <span class="pl-tx"><span class="pl-d">${esc(o.d)}</span>${o.name ? `<span class="pl-s">${esc(o.name)}</span>` : ''}${o.price || ''}
      ${o.tags ? `<span class="pl-tags">${o.tags}</span>` : ''}</span></button>`;

/** no photo: a calm "NA" tile in a light shade of the design's colour (Ankit 5 Dec) — pink design, pinkish tile */
export const naTile = (tint, cls = '') => `<span class="pl-ph none na${cls ? ' ' + cls : ''}" style="--na:${esc(tint || '#DCD9CA')}"><b>NA</b></span>`;
/** Google sometimes refuses a photo when many are asked for at once (the photo is there, it just did not open). Ask again, slower:
 *  after 1.5 s, then through Google's other address after 3 s, then once more after 6 s — only then call fail(). */
export function retryPic(i, fail) {
  const n = Number(i.dataset.try || 0), src = i.dataset.src0 || (i.dataset.src0 = i.getAttribute('src') || '');
  const m = src.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})(?:=w(\d+))?/);
  if (!src || n >= 3 || /^data:/.test(src)) return fail();
  i.dataset.try = n + 1;
  setTimeout(() => { if (!i.isConnected) return; i.onerror = () => retryPic(i, fail);
    const next = n === 1 && m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${m[2] || 400}` : m ? src : src + (src.includes('?') ? '&' : '?') + 'r=' + (n + 1);
    i.removeAttribute('src'); i.src = next; }, [1500, 3000, 6000][n] + Math.round(Math.random() * 600));
}
/** PHOTO GUARD (Ankit 5 Dec, 22:21: "photo not showing or breaking is a very big problem — make it very strong").
 *  One listener for the whole page; an app does not need to do anything. A photo that fails to open is asked for again from
 *  every place it can live — our own copy first (bucket "pics"), then Google, then Google's other address, then Google once more.
 *  If none opens, a calm "NA" tile shows. A broken-picture icon or an empty box can never stay on the screen. */
const OWN = 'https://zswiiyhdjgjqjmpvhlxt.supabase.co/storage/v1/object/public/pics/';
/** our own copy of a Google Drive photo (small for cards, full for the big view) */
export const ownPic = (id, full) => `${OWN}${full ? 'f' : 't'}/${encodeURIComponent(id)}.jpg`;
const naSvg = (tint) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120" preserveAspectRatio="xMidYMid slice"><rect width="90" height="120" fill="#F1EDE2"/><rect width="90" height="120" fill="${/^#[0-9a-f]{3,8}$/i.test(tint || '') ? tint : '#DCD9CA'}" opacity=".22"/><text x="45" y="65" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="15" font-weight="600" fill="#56645F">NA</text></svg>`);
const idOf = (u) => ((/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})/.exec(u) || /drive\.google\.com\/(?:thumbnail|uc)\?(?:[^#]*&)?id=([A-Za-z0-9_-]{20,})/.exec(u) || /\/pics\/[tf]\/([A-Za-z0-9_-]{20,})\.jpg/.exec(u) || [])[1]) || '';
const skip = (i, src) => !i || i.tagName !== 'IMG' || !i.isConnected || i.dataset.na || i.hasAttribute('data-rawimg') || !src || /ruh-logo|\/icons?\/|\.svg(\?|$)/.test(src);
function giveUp(i) {
  if (!i.isConnected) return;
  if (i.dataset.nopic !== undefined && i.classList.contains('pl-ph')) { const t = document.createElement('template'); t.innerHTML = naTile(i.dataset.tint); i.replaceWith(t.content.firstChild); return; }
  i.dataset.na = '1'; i.classList.add('pic-na'); if (!/^data:image\/svg/.test(i.getAttribute('src') || '')) i.src = naSvg(i.dataset.tint);
}
/** start the tries for one photo that did not open. The NA picture shows AT ONCE (never a broken-picture icon, not even for a second);
 *  the other addresses are tried quietly in the background and the real photo replaces NA the moment one opens. */
export function guardPic(i) {
  const src = i.getAttribute('src') || ''; if (skip(i, src) || i._chain) return false;
  if (Number(i.dataset.gtry) >= 2) { giveUp(i); return true; }   // opened in the background but broke on screen twice: stop at NA
  i.dataset.src0 = src; const id = idOf(src), w = Number((/=w(\d+)|sz=w(\d+)/.exec(src) || []).slice(1).find(Boolean)) || 400, big = w > 600 || /\/pics\/f\//.test(src);
  const alt = (i.dataset.alt || '').split(' ').filter(Boolean); i.removeAttribute('data-alt');
  const g = id ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : '', bust = (n) => src + (src.includes('?') ? '&' : '?') + 'r=' + n;
  i._chain = /^(data|blob):/.test(src) ? [] : id
    ? [[ownPic(id, big), 0], [g, 300], ...alt.map((u) => [u, 800]), [`https://drive.google.com/thumbnail?id=${id}&sz=w${w}`, 1800], [ownPic(id, !big), 2500], [g, 5000]].filter(([u]) => u !== src || u === g)
    : [...alt.map((u) => [u, 500]), [bust(1), 1500], [bust(2), 4500]];
  i.removeAttribute('srcset'); i.classList.add('pic-na'); i.src = naSvg(i.dataset.tint);
  const next = () => { const step = i._chain.shift(); if (!step) return giveUp(i);
    setTimeout(() => { if (!i.isConnected) return; const t = new Image();
      t.onload = () => { if (!t.naturalWidth) return next(); if (i.isConnected) { i.classList.remove('pic-na'); i._chain = null; i.dataset.gtry = Number(i.dataset.gtry || 0) + 1; i.src = step[0]; } };
      t.onerror = next; t.src = step[0]; }, step[1] + Math.round(Math.random() * 300)); };
  next(); return true;
}
export function installPicRetry() {
  if (typeof document === 'undefined' || document.__ruhPicRetry) return; document.__ruhPicRetry = 1;
  document.addEventListener('error', (e) => { const i = e.target; if (!i || i.tagName !== 'IMG') return; if (guardPic(i)) e.stopImmediatePropagation(); }, true);
  // a photo that broke before anyone was listening, or that the phone gave up on quietly: look again every few seconds
  setInterval(() => { if (document.hidden) return; document.querySelectorAll('img[src]').forEach((i) => { if (i.complete && i.naturalWidth === 0 && !i._chain && !i.dataset.na && i.getAttribute('src')) guardPic(i); }); }, 4000);
}
/** kept for the apps that call it: the guard above does the work */
export const fixPics = (root) => root.querySelectorAll('img.pl-ph[data-nopic]').forEach((i) => { if (i.complete && i.naturalWidth === 0 && i.getAttribute('src')) guardPic(i); });

const CNAME = { GN: 'Green', RD: 'Red', WE: 'Wine', WH: 'White', MI: 'Mehendi', MD: 'Mustard', BE: 'Blue' };
export const colourName = (code, names) => { const k = String(code ?? '').toUpperCase(); return (names && names[k]) || CNAME[k] || String(code ?? ''); };
