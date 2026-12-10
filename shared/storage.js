// Shared (lead, 30 Nov 2026): private Supabase Storage. Buckets: 'accounts-files' (path <username>/<yyyy-mm>/<file>)
// and 'photos' (path <design>/<file>). No public links: show files through short signed links only.
import { SUPA_URL, SUPA_KEY } from './config.js';
import { token } from './auth.js';

const enc = (p) => String(p).split('/').map(encodeURIComponent).join('/');
/** a safe file name: letters, numbers, dot, dash; keeps the extension */
export const safeName = (n) => (String(n || 'file').normalize('NFKD').replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_').slice(-80).replace(/^[-._]+/, '') || 'file');   // STOR-01: a slice must never leave a hidden-file ('.jpg') or dash-leading name

/** upload a File / Blob; returns { ok, path } or { ok:false, msg }. Never overwrites (x-upsert false): a clash adds a time stamp. */
export async function putFile(bucket, path, file) {
  try { return await putFile0(bucket, path, file); }
  catch (e) { try { console.error('[ruh] putFile', bucket, path, e); } catch { } return { ok: false, msg: 'Upload failed: ' + String((e && e.message) || e) }; }
}
async function putFile0(bucket, path, file) {
  if (!file || !(file instanceof Blob)) throw new Error('no photo/file to upload');
  const t = await token(); if (!t) throw new Error('not signed in');
  const go = (p) => fetch(`${SUPA_URL}/storage/v1/object/${bucket}/${enc(p)}`, { method: 'POST',
    headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + t, 'x-upsert': 'false', 'Content-Type': file.type || 'application/octet-stream' }, body: file });
  let r = await go(path);
  if (r.status === 409 || r.status === 400) { const p2 = path.replace(/(\.[^./]+)?$/, `-${Date.now()}$1`); r = await go(p2); if (r.ok) return { ok: true, path: p2 }; }
  if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch { } return { ok: false, msg: m || 'Upload failed' }; }
  return { ok: true, path };
}

/** a data: URL (from the camera / crop) to a Blob */
export function dataUrlBlob(u) {
  if (!/^data:[^,]+,/.test(String(u || ''))) return null;   // not a data: URL -> putFile says 'no photo/file to upload'
  const [h, b] = String(u).split(','); const type = (h.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
  const s = atob(b); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return new Blob([a], { type });
}

const cache = {};
/** short signed link (default 1 hour), cached a little less than that */
export async function signedUrl(bucket, path, secs = 3600) {
  const k = bucket + '|' + path; const c = cache[k]; if (c && c.until > Date.now()) return c.url;
  const t = await token(); if (!t) return '';   // STOR-01: never send 'Bearer null' to Storage when the session has expired
  const r = await fetch(`${SUPA_URL}/storage/v1/object/sign/${bucket}/${enc(path)}`, { method: 'POST',
    headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: secs }) });
  if (!r.ok) return '';
  const j = await r.json(); const url = j.signedURL ? SUPA_URL + '/storage/v1' + j.signedURL : '';
  if (url) cache[k] = { url, until: Date.now() + (secs - 120) * 1000 };
  return url;
}
