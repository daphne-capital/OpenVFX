// Three-way merge of JSON records, for `land`: a slot branch and the target branch often change one record file
// (registry/tags/<id>.json takes a screen grade from a data job while a migrate job renews its source hash).
// A change made on one side only is kept; the same change on both sides is kept once; two different changes to one
// value are a conflict. Objects merge key by key, at any depth; arrays and plain values are whole values.
import { isDeepStrictEqual as same } from 'node:util';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Merge `ours` and `theirs`, which both started from `base`. `undefined` stands for "not there" (a missing file, or
 * a missing key). Returns { ok: true, value } or { ok: false, conflicts: [key paths] }.
 */
export function mergeJson(base, ours, theirs, at = '') {
  if (same(ours, theirs)) return { ok: true, value: ours };
  if (same(base, ours)) return { ok: true, value: theirs };
  if (same(base, theirs)) return { ok: true, value: ours };
  if (!isObject(ours) || !isObject(theirs) || (base !== undefined && !isObject(base))) {
    return { ok: false, conflicts: [at || '(the whole file)'] };
  }
  const from = base ?? {};
  const entries = [];
  const conflicts = [];
  // Our key order, then the keys only they have.
  for (const key of [...Object.keys(ours), ...Object.keys(theirs).filter((k) => !Object.hasOwn(ours, k))]) {
    const pick = (o) => (Object.hasOwn(o, key) ? o[key] : undefined);
    const r = mergeJson(pick(from), pick(ours), pick(theirs), at ? `${at}.${key}` : key);
    if (!r.ok) conflicts.push(...r.conflicts);
    else if (r.value !== undefined) entries.push([key, r.value]);
  }
  // A JSON key named "__proto__" is just another value.
  return conflicts.length ? { ok: false, conflicts } : { ok: true, value: Object.fromEntries(entries) };
}

/** `value` as text, indented and ended the way `like` is (2 spaces and a final newline when that cannot be told). */
export function jsonTextLike(value, like) {
  const end = typeof like !== 'string' || like.endsWith('\n') ? '\n' : '';
  let parsed;
  try { parsed = JSON.parse(like); } catch { return `${JSON.stringify(value, null, 2)}${end}`; }
  for (const indent of [2, 1, '\t', 4, 0]) {
    if (`${JSON.stringify(parsed, null, indent)}${end}` === like) return `${JSON.stringify(value, null, indent)}${end}`;
  }
  return `${JSON.stringify(value, null, 2)}${end}`;
}

/**
 * Identical changes are already landed. Only JSON records can merge different changes.
 * `base`, `ours`, `theirs` are the file's text, or null where the file does not exist.
 * Returns { ok: true, text } (text null: the file is deleted) or { ok: false, why }.
 */
export function mergeFile(path, base, ours, theirs) {
  if (ours === theirs || base === theirs) return { ok: true, text: ours };
  if (base === ours) return { ok: true, text: theirs };
  if (!path.endsWith('.json')) return { ok: false, why: 'changed on both sides' };
  const parse = (text) => (text === null ? undefined : JSON.parse(text));
  let b; let o; let t;
  try { b = parse(base); o = parse(ours); t = parse(theirs); } catch { return { ok: false, why: 'changed on both sides, and one side is not valid JSON' }; }
  const r = mergeJson(b, o, t);
  if (!r.ok) return { ok: false, why: `both sides changed ${r.conflicts.slice(0, 4).join(', ')}${r.conflicts.length > 4 ? ` and ${r.conflicts.length - 4} more` : ''}` };
  if (same(r.value, o)) return { ok: true, text: ours };
  return { ok: true, text: r.value === undefined ? null : jsonTextLike(r.value, ours ?? theirs) };
}
