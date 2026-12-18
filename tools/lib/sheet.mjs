// Pure helpers for sprite sheets: PNG files, the frame timeline, page layout, the transparency exports, compositing,
// the TexturePacker atlas, a small JSON Schema validator and sheetChecks(), which the gate can call.
// Pixel buffers are Uint8Array RGBA, rows top to bottom. "Premultiplied" buffers hold what the library's renderer
// leaves in a transparent framebuffer: colour already multiplied by coverage, alpha reduced by the additive share,
// so glowing pixels have colour brighter than their alpha. Nothing here touches a browser or the disk.
import { deflateSync, inflateSync } from 'node:zlib';

export const MAX_PAGE = 4096;
/** Background colours the transparency error is measured over: the gallery's dark, mid and light. */
export const BACKGROUNDS = { dark: [17, 19, 27], mid: [109, 117, 128], light: [233, 236, 239] };

// ---------------------------------------------------------------- PNG

const CRC = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  Buffer.from(data.buffer, data.byteOffset, data.length).copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
const paeth = (a, b, c) => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/**
 * Encode RGBA bytes as an 8-bit RGBA PNG. The bytes are written exactly as given: no colour chunk, no conversion. A
 * premultiplied buffer therefore stays premultiplied in the file, which is what the "premultiplied" sheet relies on.
 */
export function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  const line = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const row = rgba.subarray(y * stride, (y + 1) * stride);
    const up = y > 0 ? rgba.subarray((y - 1) * stride, y * stride) : null;
    // Per row, pick the filter with the smallest sum of signed bytes: the usual heuristic, a good size for little work.
    let best = 0;
    let bestCost = Infinity;
    for (let f = 0; f < 5; f += 1) {
      let cost = 0;
      for (let i = 0; i < stride; i += 1) {
        const a = i >= 4 ? row[i - 4] : 0;
        const b = up ? up[i] : 0;
        const c = up && i >= 4 ? up[i - 4] : 0;
        const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : paeth(a, b, c);
        const v = (row[i] - pred) & 0xff;
        cost += v < 128 ? v : 256 - v;
        if (cost >= bestCost) break;
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = f;
      }
    }
    const o = y * (stride + 1);
    raw[o] = best;
    for (let i = 0; i < stride; i += 1) {
      const a = i >= 4 ? row[i - 4] : 0;
      const b = up ? up[i] : 0;
      const c = up && i >= 4 ? up[i - 4] : 0;
      const pred = best === 0 ? 0 : best === 1 ? a : best === 2 ? b : best === 3 ? (a + b) >> 1 : paeth(a, b, c);
      line[i] = (row[i] - pred) & 0xff;
    }
    line.copy(raw, o + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

/** Decode an 8-bit RGBA or RGB, non-interlaced PNG (what encodePng writes) to { width, height, data: RGBA }. */
export function decodePng(file) {
  const buf = Buffer.from(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let width = 0;
  let height = 0;
  let type = 6;
  const idat = [];
  for (let o = 8; o < buf.length;) {
    const len = buf.readUInt32BE(o);
    const name = buf.toString('latin1', o + 4, o + 8);
    const data = buf.subarray(o + 8, o + 8 + len);
    if (name === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      type = data[9];
      if (data[8] !== 8 || (type !== 6 && type !== 2) || data[12] !== 0) throw new Error('only 8-bit RGB/RGBA non-interlaced PNGs are supported');
    } else if (name === 'IDAT') idat.push(data);
    o += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const px = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i += 1) {
      const x = raw[y * (stride + 1) + 1 + i];
      const a = i >= bpp ? px[y * stride + i - bpp] : 0;
      const b = y > 0 ? px[(y - 1) * stride + i] : 0;
      const c = y > 0 && i >= bpp ? px[(y - 1) * stride + i - bpp] : 0;
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : paeth(a, b, c);
      px[y * stride + i] = (x + pred) & 0xff;
    }
  }
  if (bpp === 4) return { width, height, data: px };
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = px[i * 3]; data[i * 4 + 1] = px[i * 3 + 1]; data[i * 4 + 2] = px[i * 3 + 2]; data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

// ---------------------------------------------------------------- timeline

const cyclicTiming = (timing) => timing === 'loop' || timing === 'sustained' || timing === 'reactive';

/**
 * The moments a sheet holds. Every frame is shown from `start` for `duration` seconds and holds the drawing at age `t`.
 * Smooth themes sample the middle of each frame's interval. Stepped themes (toon, pixel) are baked at their own fps
 * and hold exactly the ages the player holds (the middle of each step), so no frame repeats another.
 * Cyclic effects: an intro up to `loopStart` (rounded up to a whole frame), one loop period, then the outro after
 * stop(), which the sheet calls at the end of that period. A period that is not a whole number of frames at the fps
 * is resampled to the nearest whole number of equal frames (each then lasts period / count).
 */
export function planFrames({ timing, duration, release = 0.3, loopStart = 0, fps, stepped }) {
  if (!(fps > 0)) throw new Error('fps must be above 0');
  const dt = 1 / fps;
  const frames = [];
  const sections = {};
  const add = (section, start, end, t, grid) => frames.push({ section, start, duration: end - start, t, grid });
  const mid = (j, start, end, origin) => (stepped ? origin + (j + 0.5) * dt : (start + end) / 2);
  if (!cyclicTiming(timing)) {
    const n = Math.max(1, Math.ceil(duration * fps - 1e-6));
    for (let j = 0; j < n; j += 1) {
      const start = j * dt;
      const end = Math.min((j + 1) * dt, duration);
      add('once', start, end, mid(j, start, end, 0), true);
    }
    sections.once = { from: 0, count: n, start: 0, duration, repeat: false };
    return { frames, sections, stopAt: null, length: duration, resampled: false };
  }
  const nIntro = Math.max(0, Math.ceil(loopStart * fps - 1e-6));
  for (let j = 0; j < nIntro; j += 1) add('intro', j * dt, (j + 1) * dt, mid(j, j * dt, (j + 1) * dt, 0), true);
  const l0 = nIntro * dt;
  const exact = duration * fps;
  const n = Math.max(1, Math.round(exact));
  const resampled = Math.abs(exact - n) > 1e-6;
  const step = duration / n;
  for (let j = 0; j < n; j += 1) add('loop', l0 + j * step, l0 + (j + 1) * step, l0 + (j + 0.5) * step, !resampled);
  const stopAt = l0 + duration;
  const nOut = Math.max(1, Math.ceil(release * fps - 1e-6));
  for (let j = 0; j < nOut; j += 1) {
    const start = stopAt + j * dt;
    const end = Math.min(stopAt + (j + 1) * dt, stopAt + release);
    add('outro', start, end, mid(j, start, end, stopAt), !resampled);
  }
  if (nIntro > 0) sections.intro = { from: 0, count: nIntro, start: 0, duration: l0, repeat: false };
  sections.loop = { from: nIntro, count: n, start: l0, duration, repeat: true };
  sections.outro = { from: nIntro + n, count: nOut, start: stopAt, duration: release, repeat: false };
  return { frames, sections, stopAt, length: stopAt + release, resampled };
}

/**
 * When to sample the player for each planned frame: { smooth, raw }. A stepped theme's frame on its grid is drawn by
 * the player as it plays (the theme's own fps), at the middle of the step: the player holds the effect's age there and
 * moves the origin with the raw age (core/player.ts originAt). The last step of a one-shot or an outro can end early
 * (at the duration), and its middle may lie past the end, where the effect is already gone, so the sample stays just
 * inside the step; the player still shows the held age there, and so does the game. Frames off the grid (a resampled
 * loop) and every frame of a smooth theme are drawn at their own age (smooth: the theme with fps 0).
 */
export function sampleTimes(frames, stepped) {
  return frames.map((f) => (stepped && f.grid ? { smooth: false, raw: Math.min(f.t, f.start + f.duration - 1e-6) } : { smooth: stepped, raw: f.t }));
}

const sameBytes = (a, b) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
};

/**
 * Merge byte-identical neighbours inside a section into one frame held longer. Returns the kept frames with their
 * durations widened, the matching pixel buffers, and how many were merged.
 */
export function dedupeFrames(frames, pixels) {
  const keptFrames = [];
  const keptPixels = [];
  let merged = 0;
  for (let i = 0; i < frames.length; i += 1) {
    const prev = keptFrames[keptFrames.length - 1];
    if (prev && prev.section === frames[i].section && sameBytes(keptPixels[keptPixels.length - 1], pixels[i])
      && (prev.lights === frames[i].lights || JSON.stringify(prev.lights) === JSON.stringify(frames[i].lights))) {
      prev.duration += frames[i].duration;
      prev.held = (prev.held ?? 1) + 1;
      merged += 1;
      continue;
    }
    keptFrames.push({ ...frames[i] });
    keptPixels.push(pixels[i]);
  }
  return { frames: keptFrames, pixels: keptPixels, merged };
}

/** Recount section ranges after frames were merged. */
export function sectionsOf(frames, sections) {
  const out = {};
  for (const name of Object.keys(sections)) {
    const from = frames.findIndex((f) => f.section === name);
    const count = frames.filter((f) => f.section === name).length;
    out[name] = { ...sections[name], from: Math.max(0, from), count };
  }
  return out;
}

/** The frame on screen at sheet time `time` (seconds since the sheet started). */
export function frameAt(frames, time) {
  for (let i = 0; i < frames.length; i += 1) {
    const f = frames[i];
    if (time >= f.start - 1e-9 && time < f.start + f.duration - 1e-9) return i;
  }
  return frames.length - 1;
}

// ---------------------------------------------------------------- layout

/** Uniform cells in a grid with `padding` transparent pixels between cells and around the edge, split into pages. */
export function layout(count, cell, padding, limit = MAX_PAGE) {
  const pitch = cell + padding;
  const perRow = Math.floor((limit - padding) / pitch);
  if (perRow < 1) throw new Error(`a ${cell}px cell with ${padding}px padding does not fit in ${limit}px: lower --cell`);
  const perPage = perRow * perRow;
  const pageCount = Math.max(1, Math.ceil(count / perPage));
  const cols = pageCount > 1 ? perRow : Math.min(perRow, Math.max(1, Math.ceil(Math.sqrt(count))));
  const rowsOf = (n) => Math.ceil(n / cols);
  const pages = [];
  const place = [];
  for (let p = 0; p < pageCount; p += 1) {
    const n = Math.min(perPage, count - p * perPage);
    const rows = rowsOf(n);
    const width = padding + Math.min(cols, n) * pitch;
    const height = padding + rows * pitch;
    pages.push({ width, height, count: n, cols: Math.min(cols, n), rows });
    for (let i = 0; i < n; i += 1) place.push({ page: p, x: padding + (i % cols) * pitch, y: padding + Math.floor(i / cols) * pitch });
  }
  return { cols, rows: pages[0].rows, perPage, pages, place, split: pageCount > 1 };
}

/** Paste cell buffers into page buffers. */
export function composePages(lay, cells, cell) {
  const pages = lay.pages.map((p) => new Uint8Array(p.width * p.height * 4));
  cells.forEach((px, i) => {
    const at = lay.place[i];
    const page = pages[at.page];
    const w = lay.pages[at.page].width;
    for (let y = 0; y < cell; y += 1) page.set(px.subarray(y * cell * 4, (y + 1) * cell * 4), ((at.y + y) * w + at.x) * 4);
  });
  return pages;
}

/** Cut one cell back out of a page buffer. */
export function cutCell(page, pageWidth, x, y, cell) {
  const out = new Uint8Array(cell * cell * 4);
  for (let r = 0; r < cell; r += 1) out.set(page.subarray(((y + r) * pageWidth + x) * 4, ((y + r) * pageWidth + x + cell) * 4), r * cell * 4);
  return out;
}

// ---------------------------------------------------------------- transparency exports

/**
 * Straight alpha for engines that only blend (SRC_ALPHA, ONE_MINUS_SRC_ALPHA). Light that has colour but little alpha
 * is given alpha = max(a, r, g, b), the least alpha that keeps its colour over black exactly. What it loses: over a
 * bright background that light now also covers what is behind it by (alpha' - alpha), so glow reads as paint.
 */
export function toStraight(px) {
  const out = new Uint8Array(px.length);
  for (let i = 0; i < px.length; i += 4) {
    const a = Math.max(px[i + 3], px[i], px[i + 1], px[i + 2]);
    if (a === 0) continue;
    out[i] = Math.min(255, Math.round((px[i] * 255) / a));
    out[i + 1] = Math.min(255, Math.round((px[i + 1] * 255) / a));
    out[i + 2] = Math.min(255, Math.round((px[i + 2] * 255) / a));
    out[i + 3] = a;
  }
  return out;
}

/**
 * Exact in any engine with a normal and an additive blend, at the cost of two sprites: `normal` is straight alpha
 * holding the part of each pixel its alpha can carry (colour up to alpha), `add` is opaque black-backed colour holding
 * the light beyond that, drawn on top with an additive blend. normal over background, plus add, equals the live render.
 */
export function toSplit(px) {
  const normal = new Uint8Array(px.length);
  const add = new Uint8Array(px.length);
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    add[i + 3] = 255;
    for (let c = 0; c < 3; c += 1) {
      const n = Math.min(px[i + c], a);
      add[i + c] = px[i + c] - n;
      if (a > 0) normal[i + c] = Math.min(255, Math.round((n * 255) / a));
    }
    normal[i + 3] = a;
  }
  return { normal, add };
}

/** Composite onto an opaque background, as a GPU does: float math, one rounding. Returns RGB bytes. */
export function composite(px, bg, alpha = 'premultiplied', add = null) {
  const n = px.length / 4;
  const out = new Uint8Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    const a = px[i * 4 + 3] / 255;
    for (let c = 0; c < 3; c += 1) {
      const src = alpha === 'premultiplied' ? px[i * 4 + c] : (px[i * 4 + c] * a);
      const v = src + bg[c] * (1 - a) + (add ? add[i * 4 + c] : 0);
      out[i * 3 + c] = Math.min(255, Math.round(v));
    }
  }
  return out;
}

/** Difference of two equally sized buffers with `channels` channels: mean absolute, largest, share of pixels over 16, 99th percentile. */
export function diffStats(a, b, channels = 3) {
  const n = a.length / channels;
  const hist = new Uint32Array(256);
  let sum = 0;
  let max = 0;
  let over16 = 0;
  for (let i = 0; i < n; i += 1) {
    let worst = 0;
    for (let c = 0; c < channels; c += 1) {
      const d = Math.abs(a[i * channels + c] - b[i * channels + c]);
      sum += d;
      if (d > worst) worst = d;
    }
    hist[worst] += 1;
    if (worst > 16) over16 += 1;
    if (worst > max) max = worst;
  }
  let seen = 0;
  let p99 = 0;
  for (let v = 0; v < 256; v += 1) {
    seen += hist[v];
    if (seen >= n * 0.99) {
      p99 = v;
      break;
    }
  }
  return { mad: sum / (n * channels), max, over16: over16 / n, p99 };
}

/** Sum of max(r, g, b, a) over a premultiplied buffer: how much is drawn. */
export function energy(px) {
  let e = 0;
  for (let i = 0; i < px.length; i += 4) e += Math.max(px[i], px[i + 1], px[i + 2], px[i + 3]);
  return e;
}

/** Straight-alpha error of one premultiplied frame over each background, against the exact composite. */
export function straightError(px) {
  const straight = toStraight(px);
  const out = {};
  for (const [name, bg] of Object.entries(BACKGROUNDS)) out[name] = diffStats(composite(px, bg), composite(straight, bg, 'straight'));
  return out;
}

// ---------------------------------------------------------------- atlas

/** TexturePacker "JSON Hash", the format Phaser's this.load.atlas(key, png, json) reads. Cells are untrimmed. */
export function atlasJson({ image, width, height, cell, frames, pivot }) {
  const out = { frames: {}, meta: { app: 'OpenVFX tools/bake.mjs', version: '1', image, format: 'RGBA8888', size: { w: width, h: height }, scale: '1' } };
  for (const f of frames) {
    out.frames[f.name] = {
      frame: { x: f.x, y: f.y, w: cell, h: cell }, rotated: false, trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: cell, h: cell }, sourceSize: { w: cell, h: cell }, pivot: { x: pivot.u, y: pivot.v },
    };
  }
  return out;
}

// ---------------------------------------------------------------- JSON Schema (the subset schema/sheet.schema.json uses)

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);

/** Validate `value` against `schema`. Supports type, enum, const, properties, required, additionalProperties, items, prefixItems, minItems, maxItems, minimum, maximum, exclusiveMinimum, minLength, pattern, anyOf, $ref to #/$defs. */
export function validate(schema, value, root = schema, path = '$') {
  const errors = [];
  const s = schema.$ref ? root.$defs?.[schema.$ref.replace('#/$defs/', '')] : schema;
  if (!s) return [`${path}: unknown $ref ${schema.$ref}`];
  if (s.type) {
    const types = Array.isArray(s.type) ? s.type : [s.type];
    const t = typeOf(value);
    if (!types.includes(t) && !(t === 'integer' && types.includes('number'))) return [`${path}: expected ${types.join('|')}, got ${t}`];
  }
  if (s.const !== undefined && value !== s.const) errors.push(`${path}: must be ${JSON.stringify(s.const)}`);
  if (s.enum && !s.enum.includes(value)) errors.push(`${path}: must be one of ${s.enum.map((e) => JSON.stringify(e)).join(', ')}`);
  if (typeof value === 'number') {
    if (s.minimum !== undefined && value < s.minimum) errors.push(`${path}: below ${s.minimum}`);
    if (s.maximum !== undefined && value > s.maximum) errors.push(`${path}: above ${s.maximum}`);
    if (s.exclusiveMinimum !== undefined && value <= s.exclusiveMinimum) errors.push(`${path}: must be above ${s.exclusiveMinimum}`);
  }
  if (typeof value === 'string') {
    if (s.minLength !== undefined && value.length < s.minLength) errors.push(`${path}: shorter than ${s.minLength}`);
    if (s.pattern && !new RegExp(s.pattern, 'u').test(value)) errors.push(`${path}: does not match ${s.pattern}`);
  }
  if (Array.isArray(value)) {
    if (s.minItems !== undefined && value.length < s.minItems) errors.push(`${path}: fewer than ${s.minItems} items`);
    if (s.maxItems !== undefined && value.length > s.maxItems) errors.push(`${path}: more than ${s.maxItems} items`);
    if (s.items || s.prefixItems) value.forEach((v, i) => {
      const item = s.prefixItems?.[i] ?? s.items;
      if (item === false) errors.push(`${path}: unexpected item ${i}`);
      else if (item) errors.push(...validate(item, v, root, `${path}[${i}]`));
    });
  }
  if (typeOf(value) === 'object') {
    for (const key of s.required ?? []) if (!(key in value)) errors.push(`${path}: missing "${key}"`);
    for (const [key, v] of Object.entries(value)) {
      if (s.properties?.[key]) errors.push(...validate(s.properties[key], v, root, `${path}.${key}`));
      else if (s.additionalProperties === false) errors.push(`${path}: unexpected "${key}"`);
      else if (typeof s.additionalProperties === 'object') errors.push(...validate(s.additionalProperties, v, root, `${path}.${key}`));
    }
  }
  if (s.anyOf && !s.anyOf.some((alt) => validate(alt, value, root, path).length === 0)) errors.push(`${path}: matches none of the allowed forms`);
  return errors;
}

// ---------------------------------------------------------------- events

/**
 * Pair the events describeEffect() declares with the ones a Vfx fired while played through the sheet's timeline.
 * `declared`: [{ type, name?, time }], `fired`: [{ type, name?, time }]. Fired times are update-step times, so they
 * may be up to `step` late. Returns { ok, detail, pairs }.
 */
export function matchEvents(declared, fired, step) {
  const left = [...fired];
  const pairs = [];
  const missing = [];
  for (const d of declared) {
    const i = left.findIndex((f) => f.type === d.type && (f.name ?? '') === (d.name ?? '') && f.time >= d.time - 1e-6 && f.time <= d.time + step + 1e-6);
    if (i < 0) missing.push(d);
    else {
      pairs.push({ declared: d, fired: left[i] });
      left.splice(i, 1);
    }
  }
  const ok = missing.length === 0 && left.length === 0;
  const name = (e) => `${e.type}${e.name ? `:${e.name}` : ''}@${e.time.toFixed(3)}s`;
  const detail = ok
    ? `${pairs.length} event(s) declared by describeEffect and fired by a played Vfx at the same times (within one ${(step * 1000).toFixed(1)} ms update)`
    : [missing.length ? `declared but not fired: ${missing.map(name).join(', ')}` : '', left.length ? `fired but not declared: ${left.map(name).join(', ')}` : ''].filter(Boolean).join('; ');
  return { ok, detail, pairs };
}

// ---------------------------------------------------------------- checks

/**
 * Tolerance for "a baked frame equals the live render". Both come from the same renderer on the same GPU; the live one
 * is drawn into a larger canvas with the effect placed elsewhere, so vertex positions in clip space round differently
 * and a pixel whose centre sits on a triangle edge can flip. Hard-edged themes turn one such flip into a full-level
 * difference on one pixel, so the bound is on how many pixels differ, not on the largest difference.
 */
export const MATCH = { mad: 0.5, over16: 0.002 };

const fmt = (n, d = 2) => Number(n).toFixed(d);

/**
 * Checks on one baked sheet. Inputs:
 *   sheet: the sheet JSON; schema: schema/sheet.schema.json; pages: { variant: [{ width, height, data }] } decoded PNGs;
 *   live: { margin, size, frames: [Uint8Array] } premultiplied renders of the same moments in a canvas `size` pixels
 *   square with the cell at (margin, margin); stepped/screen flags come from the sheet.
 * Returns [{ name, pass, detail, level }], level 'fail' blocks, 'warn' is reported, 'info' is a measurement.
 */
export function sheetChecks({ sheet, schema, pages, live, events = null }) {
  const checks = [];
  const add = (name, pass, detail, level = 'fail', data = undefined) => checks.push({ name, pass, detail, level: pass ? (level === 'info' ? 'info' : 'pass') : level, ...(data ? { data } : {}) });
  const errors = validate(schema, sheet);
  add('schema', errors.length === 0, errors.length === 0 ? 'the JSON validates against schema/sheet.schema.json' : errors.slice(0, 5).join('; '));
  if (!sheet.bakeable) {
    add('bakeable', true, `declared not bakeable: ${sheet.reason}`, 'info');
    return checks;
  }
  const cell = sheet.cell.width;
  const cellsOf = (variant) => sheet.frames.map((f) => {
    const page = pages[variant][f.page];
    return cutCell(page.data, page.width, f.x, f.y, cell);
  });
  const premul = cellsOf('premultiplied');
  const straight = cellsOf('straight');
  const normal = cellsOf('normal');
  const addCells = cellsOf('add');

  // Sizes.
  const all = Object.values(pages).flat();
  const big = all.filter((p) => p.width > MAX_PAGE || p.height > MAX_PAGE);
  add('page-size', big.length === 0, big.length === 0 ? `${all.length} page(s), largest ${Math.max(...all.map((p) => p.width))} x ${Math.max(...all.map((p) => p.height))} px (limit ${MAX_PAGE})` : `${big.length} page(s) over ${MAX_PAGE} px`);

  // Timing: frames tile the timeline without gaps, and stepped themes keep whole steps.
  {
    let t = 0;
    const gaps = [];
    // The JSON rounds times to 6 decimals, so neighbours may disagree in the last digit.
    for (const f of sheet.frames) {
      if (Math.abs(f.start - t) > 2e-6) gaps.push(`${f.name} starts at ${fmt(f.start, 6)}s, expected ${fmt(t, 6)}s`);
      t = f.start + f.duration;
    }
    if (Math.abs(t - sheet.length) > 2e-6) gaps.push(`frames end at ${fmt(t, 6)}s, the sheet says ${fmt(sheet.length, 6)}s`);
    // Stepped themes: every frame on the theme's steps lasts a whole number of steps, except the last of a section,
    // which ends with the effect (a part step).
    const lastOf = new Set(Object.values(sheet.sections).map((sec) => sec.from + sec.count - 1));
    const offStep = sheet.stepped ? sheet.frames.filter((f, i) => f.grid && !lastOf.has(i) && Math.abs(f.duration * sheet.fps - Math.round(f.duration * sheet.fps)) > 1e-4) : [];
    add('timing', gaps.length === 0 && offStep.length === 0, gaps.length === 0 && offStep.length === 0 ? `${sheet.frames.length} frames tile ${fmt(sheet.length, 3)}s with no gap${sheet.stepped ? `; stepped at ${sheet.fps} fps` : ''}${sheet.loop?.resampled ? `; the loop is resampled to ${sheet.sections.loop.count} equal frames` : ''}` : [...gaps, ...offStep.map((f) => `${f.name} is not a whole number of steps`)].slice(0, 4).join('; '));
  }

  // Frames equal the live render, the pivot is where the JSON says, nothing is clipped.
  if (live) {
    const { margin, size } = live;
    const crop = (px) => cutCell(px, size, margin, margin, cell);
    let worst = { mad: 0, over16: 0, max: 0, frame: '' };
    const per = [];
    sheet.frames.forEach((f, i) => {
      const s = diffStats(premul[i], crop(live.frames[i]), 4);
      per.push(s);
      if (s.mad > worst.mad || s.over16 > worst.over16) worst = { ...s, frame: f.name };
    });
    const maxDiff = Math.max(...per.map((s) => s.max));
    const pass = per.every((s) => s.mad <= MATCH.mad && s.over16 <= MATCH.over16);
    add('frames-match-live', pass, `premultiplied frames against an independent live render (larger canvas, effect placed elsewhere): worst frame ${worst.frame} mean ${fmt(worst.mad, 3)} levels, ${fmt(worst.over16 * 100, 3)}% of pixels over 16, largest difference ${maxDiff} (tolerance: mean <= ${MATCH.mad}, <= ${MATCH.over16 * 100}% over 16)`);

    // Pivot: the live render put the effect's origin at margin + pivot. Find the shift that best aligns the baked
    // cell with it, on the frame that draws the most; a correct pivot gives (0, 0).
    let busiest = 0;
    premul.forEach((px, i) => { if (energy(px) > energy(premul[busiest])) busiest = i; });
    let best = { dx: 0, dy: 0, sad: Infinity };
    const ref = live.frames[busiest];
    for (let dy = -3; dy <= 3; dy += 1) {
      for (let dx = -3; dx <= 3; dx += 1) {
        let sad = 0;
        for (let y = 0; y < cell; y += 1) {
          for (let x = 0; x < cell; x += 1) {
            const o = (y * cell + x) * 4;
            const r = ((margin + y + dy) * size + margin + x + dx) * 4;
            for (let c = 0; c < 4; c += 1) sad += Math.abs(premul[busiest][o + c] - ref[r + c]);
          }
        }
        if (sad < best.sad) best = { dx, dy, sad };
      }
    }
    const u = 1 / sheet.pixelsPerUnit;
    add('pivot', best.dx === 0 && best.dy === 0, `effect origin at (${sheet.pivot.x}, ${sheet.pivot.y}) px in the cell (u ${fmt(sheet.pivot.u, 4)}, v ${fmt(sheet.pivot.v, 4)}); best alignment with the live render placed by that pivot is a shift of (${best.dx}, ${best.dy}) px on ${sheet.frames[busiest].name}${sheet.framing.center ? `; centre [${sheet.framing.center.join(', ')}] puts the origin ${fmt((sheet.pivot.y - cell / 2) * u)} units below the cell centre` : ''}`);

    // Clipping: what the live render drew outside the cell, and anything touching the cell's border.
    let outside = 0;
    let total = 0;
    for (const px of live.frames) {
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const o = (y * size + x) * 4;
          const e = Math.max(px[o], px[o + 1], px[o + 2], px[o + 3]);
          total += e;
          if (x < margin || y < margin || x >= margin + cell || y >= margin + cell) outside += e;
        }
      }
    }
    let rim = 0;
    let rimFrames = 0;
    for (const px of premul) {
      let here = 0;
      for (let y = 0; y < cell; y += 1) {
        for (let x = 0; x < cell; x += 1) {
          if (x > 1 && y > 1 && x < cell - 2 && y < cell - 2) continue;
          const o = (y * cell + x) * 4;
          here = Math.max(here, px[o], px[o + 1], px[o + 2], px[o + 3]);
        }
      }
      rim = Math.max(rim, here);
      if (here > 8) rimFrames += 1;
    }
    const share = total > 0 ? outside / total : 0;
    add('not-clipped', rim <= 8 && share <= 0.001, `${fmt(share * 100, 3)}% of what the live render draws falls outside the cell (limit 0.1%); brightest pixel on the cell's 2-pixel border ${rim}/255 in ${rimFrames} frame(s) (limit 8)`);

    // Transparency: each export composited over dark, mid and light, against the live render composited the same way.
    const table = {};
    for (const [bgName, bg] of Object.entries(BACKGROUNDS)) {
      const row = { premultiplied: null, straight: null, split: null };
      for (const variant of Object.keys(row)) {
        let w = { mad: 0, max: 0, over16: 0, p99: 0 };
        sheet.frames.forEach((_, i) => {
          const truth = composite(crop(live.frames[i]), bg);
          const got = variant === 'premultiplied' ? composite(premul[i], bg) : variant === 'straight' ? composite(straight[i], bg, 'straight') : composite(normal[i], bg, 'straight', addCells[i]);
          const s = diffStats(truth, got);
          w = { mad: Math.max(w.mad, s.mad), max: Math.max(w.max, s.max), over16: Math.max(w.over16, s.over16), p99: Math.max(w.p99, s.p99) };
        });
        row[variant] = w;
      }
      table[bgName] = row;
    }
    const line = (v) => Object.entries(table).map(([bg, r]) => `${bg} ${fmt(r[v].mad)}/${r[v].max}`).join(', ');
    // The exact exports may differ from the live render only as much as the frames themselves do (see MATCH).
    const exactOk = Object.values(table).every((r) => r.premultiplied.mad <= MATCH.mad && r.premultiplied.over16 <= MATCH.over16 && r.split.mad <= MATCH.mad && r.split.over16 <= MATCH.over16);
    add('transparency-exact', exactOk, `worst-frame mean/largest difference against the live render composited over each background. premultiplied: ${line('premultiplied')}; split (normal + add): ${line('split')}`, 'fail', table);
    add('transparency-straight', true, `straight alpha (approximate by design): ${line('straight')}`, 'info');
  }

  // Loop seam and the joins between sections.
  if (sheet.sections.loop) {
    const { from, count } = sheet.sections.loop;
    const d = (a, b) => diffStats(premul[a], premul[b], 4).mad;
    const steps = [];
    for (let i = from; i < from + count - 1; i += 1) steps.push(d(i, i + 1));
    const wrap = count > 1 ? d(from + count - 1, from) : 0;
    const biggest = Math.max(0, ...steps);
    const median = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)] ?? 0;
    // A loop the planner already declared non-periodic (a simulation, built-in motion, a layer period that does not
    // divide the duration) is told to the user in the sheet's notes; its seam is reported as a warning, not a failure.
    // A seam is a step that stands out from the loop's own steps. Where every step is as large as the next (rain in
    // pixel art, each drawing unlike the last), an exactly repeating loop's wrap step is the largest of them once in
    // every `count` loops by chance alone: so it may pass the largest by as much as the steps vary among themselves.
    const slack = Math.max(0.05, biggest - median);
    const seamOk = wrap <= biggest + slack;
    const declared = sheet.loop?.periodic === false;
    add('loop-seam', seamOk, `last loop frame to first: ${fmt(wrap, 3)} levels mean change, against neighbours' largest ${fmt(biggest, 3)} (median ${fmt(median, 3)})${declared ? `; the sheet declares this loop not exactly periodic (${(sheet.loop.plan ?? []).join('; ')})` : ''}`, seamOk || !declared ? 'fail' : 'warn');
    // The join from intro to loop is where the sheet switches from the plain start to the repeating loop: it must be
    // no bigger a jump than the loop's own steps. The join from loop to outro is the effect's own stop() moment
    // (often a deliberate burst), so it is reported, not judged.
    const out = d(from + count - 1, from + count);
    if (sheet.sections.intro?.count) {
      const into = d(from - 1, from);
      add('intro-to-loop', into <= biggest + slack, `last intro frame to first loop frame: ${fmt(into, 3)} levels mean change, against the loop's largest step ${fmt(biggest, 3)}; loop to outro (the effect's own stop moment): ${fmt(out, 3)}`);
    }
    add('loop-to-outro', true, `last loop frame to first outro frame: ${fmt(out, 3)} levels mean change (the effect's stop() moment; the live effect makes the same change)`, 'info');
  }

  // Ends empty: the last frame holds little of what the busiest frame drew.
  {
    const peak = Math.max(1, ...premul.map(energy));
    const last = energy(premul[premul.length - 1]) / peak;
    add('ends-empty', last <= 0.1, `the last frame draws ${fmt(last * 100, 1)}% of the busiest frame (limit 10%)`);
  }

  // Alpha: straight never has colour under zero alpha; the gutter is clear; the exports agree with each other.
  {
    let colourNoAlpha = 0;
    for (const px of straight) for (let i = 0; i < px.length; i += 4) if (px[i + 3] === 0 && (px[i] | px[i + 1] | px[i + 2]) !== 0) colourNoAlpha += 1;
    let glow = 0;
    let content = 0;
    let disagree = 0;
    premul.forEach((px, f) => {
      const s = straight[f];
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] | px[i] | px[i + 1] | px[i + 2]) content += 1;
        if (Math.max(px[i], px[i + 1], px[i + 2]) > px[i + 3]) glow += 1;
        for (let c = 0; c < 3; c += 1) if (Math.abs(Math.round((s[i + c] * s[i + 3]) / 255) - px[i + c]) > 1) disagree += 1;
      }
    });
    let gutter = 0;
    for (const variant of ['premultiplied', 'straight', 'normal']) {
      pages[variant].forEach((page, p) => {
        const inCell = new Uint8Array(page.width * page.height);
        for (const f of sheet.frames) if (f.page === p) for (let y = 0; y < cell; y += 1) inCell.fill(1, (f.y + y) * page.width + f.x, (f.y + y) * page.width + f.x + cell);
        for (let i = 0; i < inCell.length; i += 1) if (!inCell[i] && (page.data[i * 4] | page.data[i * 4 + 1] | page.data[i * 4 + 2] | page.data[i * 4 + 3])) gutter += 1;
      });
    }
    add('alpha-sane', colourNoAlpha === 0 && gutter === 0 && disagree === 0, `straight: ${colourNoAlpha} pixel(s) with colour but zero alpha; gutters: ${gutter} non-clear pixel(s); straight over black against premultiplied over black: ${disagree} channel(s) off by more than 1; ${fmt(content ? (glow / content) * 100 : 0, 1)}% of drawn premultiplied pixels are light brighter than their alpha (what plain alpha cannot hold)`);
  }

  if (events) add('events-agree', events.ok, events.detail);
  if (events?.byStopCall) add('events-on-stop-call', events.byStopCall.ok, `with the game calling handle.stop() between updates instead of play({ hold }): ${events.byStopCall.detail}`, 'warn');
  return checks;
}
