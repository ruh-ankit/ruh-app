// Tasks — photos and voice on a task (24 Dec 2026): pick many, camera, paste a screenshot; photos are made small
// before they are sent; a voice note stops by itself after one minute. The server allows 10 photos on one task.
export const MAX_PHOTOS = 10;
export const VOICE_MS = 60000;

/** open the camera (one photo) or the gallery / files (many); resolves with a list of File */
export function pickPhotos(camera) {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    if (camera) i.setAttribute('capture', 'environment'); else i.multiple = true;
    i.style.display = 'none'; i.setAttribute('data-tkpick', camera ? 'cam' : 'many'); document.body.appendChild(i);
    i.onchange = () => { const f = [...(i.files || [])]; i.remove(); res(f); };
    i.oncancel = () => { i.remove(); res([]); };
    i.click();
  });
}
/** pictures in a paste (Ctrl+V / paste a screenshot) */
export function clipImages(e) {
  const out = []; const cd = e && e.clipboardData; if (!cd) return out;
  for (const it of cd.items || []) { if (it.kind === 'file' && /^image\//.test(it.type)) { const f = it.getAsFile(); if (f) out.push(f); } }
  if (!out.length) for (const f of cd.files || []) if (/^image\//.test(f.type)) out.push(f);
  return out;
}
/** a picture made small: longest side 1600 px, JPEG. If the phone cannot read it, the picture goes as it is. */
export async function shrink(file, side = 1600, q = 0.8) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, side / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
    return b && b.size ? b : file;
  } catch { return file; }
}
/** record a voice note; stops by itself after maxMs. Returns { stop, done } — done resolves with { blob, ext } or null (no mic). */
export async function record(maxMs, onTick) {
  if (!navigator.mediaDevices || !window.MediaRecorder) return null;
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return null; }
  let mr; try { mr = new MediaRecorder(stream); } catch { stream.getTracks().forEach((t) => t.stop()); return null; }
  const chunks = [], t0 = Date.now(); let tick = 0, cut = 0;
  const off = () => { clearInterval(tick); clearTimeout(cut); stream.getTracks().forEach((t) => t.stop()); };
  const done = new Promise((res) => {
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = () => { off(); const type = mr.mimeType || 'audio/webm', ext = type.includes('mp4') || type.includes('mpeg') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type }); res(blob.size ? { blob, ext } : null); };
    mr.onerror = () => { off(); res(null); };
  });
  const stop = () => { try { if (mr.state !== 'inactive') mr.stop(); } catch { off(); } };
  try { mr.start(); } catch { off(); return null; }
  tick = setInterval(() => { try { onTick && onTick(Math.max(0, Math.ceil((maxMs - (Date.now() - t0)) / 1000))); } catch { } }, 500);
  cut = setTimeout(stop, maxMs);
  return { stop, done };
}
