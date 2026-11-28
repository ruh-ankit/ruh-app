// Opens the packed lists the server sends (core.pack, decision 92): {"_k":[names],"_r":[[values]]} -> [{name: value}].
// Nulls are dropped, so the rows are exactly what the server had before packing (jsonb_strip_nulls).
export function unpack(v) {
  if (Array.isArray(v) || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v._k) && Array.isArray(v._r)) {
    const k = v._k;
    return v._r.map((r) => { const o = {}; for (let i = 0; i < k.length; i++) if (r[i] !== null && r[i] !== undefined) o[k[i]] = r[i]; return o; });
  }
  const o = {};
  for (const key of Object.keys(v)) if (key !== '_packed') o[key] = unpack(v[key]);
  return o;
}
