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
.pl-ph.none:not(.na){background:#F1EADF;opacity:1;display:grid;place-items:center}.pl-ph.none:not(.na)::after{content:'NA';font:600 15px var(--sans);color:#8A7F76}
.pl-ph.na{background:color-mix(in srgb,var(--na,#CBBFB2) 26%,#FAF6F0);opacity:1;display:grid;place-items:center}.pl-ph.na b{font:600 15px var(--sans);color:color-mix(in srgb,var(--na,#8A7F76) 50%,#5B5048)}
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
export const naTile = (tint, cls = '') => `<span class="pl-ph none na${cls ? ' ' + cls : ''}" style="--na:${esc(tint || '#CBBFB2')}"><b>NA</b></span>`;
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
/** every app: a Google photo that fails to open is quietly asked for again (same three tries as retryPic) before the app's own
 *  "no photo" handling runs. One listener for the whole page; an app does not need to do anything. (Ankit 5 Dec: all apps) */
export function installPicRetry() {
  if (typeof document === 'undefined' || document.__ruhPicRetry) return; document.__ruhPicRetry = 1;
  document.addEventListener('error', (e) => { const i = e.target; if (!i || i.tagName !== 'IMG') return;
    const n = Number(i.dataset.try || 0), src = i.dataset.src0 || i.getAttribute('src') || '';
    const m = src.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})(?:=w(\d+))?/); if (!m || n >= 3) return;
    e.stopImmediatePropagation(); i.dataset.src0 = src; i.dataset.try = n + 1;
    setTimeout(() => { if (!i.isConnected) return; const next = n === 1 ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${m[2] || 400}` : src; i.removeAttribute('src'); i.src = next; }, [1500, 3000, 6000][n] + Math.round(Math.random() * 600));
  }, true);
}
/** a photo that does not open is asked for again; if it still does not open, the NA tile shows instead of a broken icon */
export const fixPics = (root) => root.querySelectorAll('img.pl-ph[data-nopic]').forEach((i) => {
  const bad = () => retryPic(i, () => { const t = document.createElement('template'); t.innerHTML = i.dataset.tint ? naTile(i.dataset.tint) : '<span class="pl-ph none"></span>'; i.replaceWith(t.content.firstChild); });
  if (i.complete && i.naturalWidth === 0 && i.src) bad(); else i.onerror = bad;
});

const CNAME = { GN: 'Green', RD: 'Red', WE: 'Wine', WH: 'White', MI: 'Mehendi', MD: 'Mustard', BE: 'Blue' };
export const colourName = (code, names) => { const k = String(code ?? '').toUpperCase(); return (names && names[k]) || CNAME[k] || String(code ?? ''); };
