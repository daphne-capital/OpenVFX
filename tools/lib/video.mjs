// What tools/video.mjs works out in plain Node, with no browser: reading and checking a timeline, the order its plays
// and stops happen in, the moments each frame is drawn at, the pixel conversions a video file needs, the WAV file of
// its sound and the ffmpeg command for each kind of output. tools/video.test.mjs tests all of it without drawing.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, effectFiles } from './effects.mjs';
import { validate } from './sheet.mjs';

export const SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema', 'timeline.schema.json'), 'utf8'));

/** What a timeline gets when it leaves a field out. */
export const DEFAULTS = {
  background: 'transparent', theme: 'neon', element: null, backdrop: 'dark', seed: 1, unit: 48, density: 1,
  reducedMotion: false, flashSafe: true,
};

/** The fields of a cue that belong to the timeline. Every other field goes to the player as an option of the play. */
const CUE_ONLY = ['at', 'play', 'cue', 'stopAt', 'label'];
/** Options of a play that JSON cannot hold, with what each is. */
const NOT_JSON = {
  follow: 'a callback', onEnd: 'a callback', onSignal: 'a callback', shared: 'set by the player for chains and groups',
};

const cyclicOf = (timing) => timing === 'loop' || timing === 'sustained' || timing === 'reactive';
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const round = (n, d = 3) => Number(n.toFixed(d));

// ---------------------------------------------------------------- what is installed

/**
 * The effects, themes, elements and event bindings in this checkout, as a timeline is checked against them. Each effect
 * file is loaded by itself, so one that does not load is only a problem for a timeline that plays it.
 */
export async function installed() {
  const load = (path) => import(pathToFileURL(join(ROOT, path)).href);
  const { THEMES } = await load('themes/index.ts');
  const { ELEMENTS } = await load('elements/index.ts');
  const { BINDINGS } = await load('events/bindings.ts');
  const effects = new Map();
  const broken = new Map();
  for (const file of effectFiles()) {
    try {
      const { default: def } = await load(file);
      effects.set(def.id, {
        id: def.id, file, timing: def.timing, duration: def.duration, release: def.release ?? null,
        params: def.params ?? {}, variants: Object.keys(def.variants ?? {}), events: [...(def.events ?? [])],
      });
    } catch (error) {
      broken.set(file, error instanceof Error ? error.message : String(error));
    }
  }
  return {
    effects, broken, bindings: BINDINGS,
    themes: THEMES.map((t) => ({ id: t.id, fps: t.fps, events: t.events ?? {} })),
    elements: ELEMENTS.map((e) => e.id),
  };
}

// ---------------------------------------------------------------- reading a timeline

/** Edit distance, for "did you mean". */
function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let before = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, before + (a[i - 1] === b[j - 1] ? 0 : 1));
      before = keep;
    }
  }
  return row[b.length];
}

/** The names nearest to a wrong one: up to five within a third of its length, else the first few there are. */
function nearest(name, names) {
  const close = names.map((n) => ({ n, d: distance(name, n) })).filter((x) => x.d <= Math.max(2, Math.ceil(name.length / 3))).sort((a, b) => a.d - b.d).slice(0, 5).map((x) => x.n);
  if (close.length > 0) return `Did you mean ${close.join(', ')}?`;
  const shown = names.slice(0, 12);
  return `There ${names.length === 1 ? 'is' : 'are'}: ${shown.join(', ')}${names.length > shown.length ? `, and ${names.length - shown.length} more` : ''}.`;
}

/** The effect an event plays and the binding's hold, by the player's own rule (cue() in core/player.ts). */
function answerOf(event, theme, known) {
  const binding = theme?.events?.[event] ?? known.bindings[event];
  if (binding && known.effects.has(binding.effect)) return { effect: known.effects.get(binding.effect), hold: binding.hold, bound: true };
  for (const def of known.effects.values()) {
    if (def.events.includes(event)) return { effect: def, hold: def.timing === 'loop' || def.timing === 'sustained' ? def.duration : undefined, bound: false };
  }
  return null;
}

/**
 * Check a timeline as read from JSON against the schema and against what is installed (`known`, from installed()).
 * Returns { ok, errors, notes, timeline }: `errors` say what to fix and stop the render, `notes` are things the author
 * may not expect, and `timeline` is the timeline with its defaults filled in, each cue with the effect it plays
 * (`effect`, `file`, `cyclic`) and its place (`x`, `y`). `timeline` is null when there are errors.
 */
export function checkTimeline(raw, known) {
  const errors = [];
  const notes = [];
  if (!isObject(raw)) return { ok: false, errors: ['The timeline must be a JSON object with width, height, fps, duration and cues.'], notes, timeline: null };
  // The schema's own words, with the path as a timeline author writes it: "cues[2].at: below 0". Where the schema
  // can only name a pattern, say what the field takes.
  for (const e of validate(SCHEMA, raw)) {
    const said = e.startsWith('$: ') ? `the timeline: ${e.slice(3)}` : e.replace(/^\$\./, '');
    if (/^background: does not match/.test(said)) errors.push(`background: ${JSON.stringify(raw.background)} is neither "transparent" nor a colour written like "#11131b".`);
    else if (/\.play: does not match/.test(said)) errors.push(`${said.split(': ')[0]}: an effect id is a category, a dot and a name in lower case, such as "explosion.blast".`);
    else errors.push(said);
  }
  const t = { ...DEFAULTS, ...raw };
  const theme = known.themes.find((x) => x.id === t.theme);
  if (typeof t.theme === 'string' && !theme) errors.push(`theme: no theme "${t.theme}". ${nearest(t.theme, known.themes.map((x) => x.id))}`);
  if (typeof t.element === 'string' && !known.elements.includes(t.element)) errors.push(`element: no element "${t.element}". ${nearest(t.element, known.elements)}`);
  if (isObject(t.styles)) {
    for (const [id, style] of Object.entries(t.styles)) {
      if (id !== '*' && !known.effects.has(id)) errors.push(`styles: no effect "${id}". ${nearest(id, [...known.effects.keys()])} Use "*" for every effect.`);
      if (isObject(style) && style.theme !== undefined && !known.themes.some((x) => x.id === style.theme)) errors.push(`styles["${id}"].theme: give a theme's id. ${nearest(String(style.theme), known.themes.map((x) => x.id))}`);
    }
  }
  const cues = [];
  const list = Array.isArray(raw.cues) ? raw.cues : [];
  list.forEach((c, i) => {
    const at = `cues[${i}]`;
    if (!isObject(c)) return;
    const named = [c.play !== undefined, c.cue !== undefined].filter(Boolean).length;
    if (named !== 1) {
      errors.push(`${at}: give exactly one of "play" (an effect id) and "cue" (a game event)${named === 2 ? ', not both' : ''}.`);
      return;
    }
    let def = null;
    let bindingHold;
    if (typeof c.play === 'string') {
      def = known.effects.get(c.play) ?? null;
      if (!def) {
        const file = `effects/${c.play.split('.').join('/')}.ts`;
        errors.push(known.broken.has(file)
          ? `${at}.play: ${file} could not be loaded (${known.broken.get(file)}).`
          : `${at}.play: no effect "${c.play}". ${nearest(c.play, [...known.effects.keys()])}`);
      }
    } else if (typeof c.cue === 'string') {
      const answer = answerOf(c.cue, theme, known);
      if (!answer) {
        const events = [...new Set([...Object.keys(known.bindings), ...[...known.effects.values()].flatMap((e) => e.events)])];
        errors.push(`${at}.cue: no installed effect answers the event "${c.cue}". ${nearest(c.cue, events)}`);
      } else {
        def = answer.effect;
        bindingHold = answer.hold;
      }
    }
    for (const [key, what] of Object.entries(NOT_JSON)) if (c[key] !== undefined) errors.push(`${at}.${key}: ${what}, which a timeline file cannot hold. Leave it out.`);
    if (c.theme !== undefined && typeof c.theme === 'string' && !known.themes.some((x) => x.id === c.theme)) errors.push(`${at}.theme: no theme "${c.theme}". ${nearest(c.theme, known.themes.map((x) => x.id))}`);
    if (typeof c.element === 'string' && !known.elements.includes(c.element)) errors.push(`${at}.element: no element "${c.element}". ${nearest(c.element, known.elements)}`);
    if (c.hold !== undefined && c.stopAt !== undefined) errors.push(`${at}: give "hold" (seconds after it starts) or "stopAt" (a moment of the clip), not both.`);
    if (typeof c.stopAt === 'number' && typeof c.at === 'number' && !(c.stopAt > c.at)) errors.push(`${at}.stopAt: ${c.stopAt} is not after its start at ${c.at}. Give a later moment, or leave it out.`);
    if (!def) return;
    if (c.params !== undefined) {
      if (!isObject(c.params)) errors.push(`${at}.params: give an object of the effect's parameters, such as {"${Object.keys(def.params)[0] ?? 'name'}": 1}.`);
      else {
        const declared = Object.entries(def.params).map(([n, s]) => `${n} (${s.min} to ${s.max})`).join(', ') || 'none';
        for (const [name, value] of Object.entries(c.params)) {
          const spec = Object.hasOwn(def.params, name) ? def.params[name] : undefined;
          if (!spec) errors.push(`${at}.params.${name}: ${def.id} has no parameter "${name}". Its parameters: ${declared}.`);
          else if (typeof value !== 'number' || !Number.isFinite(value)) errors.push(`${at}.params.${name}: give a number from ${spec.min} to ${spec.max}.`);
          else if (value < spec.min || value > spec.max) errors.push(`${at}.params.${name}: ${value} is outside ${spec.min} to ${spec.max}. The player would clamp it, so the clip would not show ${value}.`);
        }
      }
    }
    if (c.variant !== undefined) {
      const names = Array.isArray(c.variant) ? c.variant : [c.variant];
      for (const name of names) {
        if (typeof name !== 'string' || !def.variants.includes(name)) errors.push(`${at}.variant: ${def.id} has no variant "${String(name)}". Its variants: ${def.variants.join(', ') || 'none'}.`);
      }
    }
    const cyclic = cyclicOf(def.timing);
    const stops = c.stopAt !== undefined || c.hold !== undefined || bindingHold !== undefined;
    if (!cyclic && (c.stopAt !== undefined || c.hold !== undefined)) notes.push(`${at}: ${def.id} ends by itself after ${round(def.duration)} s, so its "${c.stopAt !== undefined ? 'stopAt' : 'hold'}" does nothing.`);
    if (cyclic && !stops) notes.push(`${at}: ${def.id} runs until it is stopped and has no "stopAt" or "hold": it runs to the end of the clip and is cut there.`);
    if (typeof c.at === 'number' && typeof t.duration === 'number') {
      if (c.at >= t.duration) notes.push(`${at}: it starts at ${c.at} s, at or after the end of the ${t.duration} s clip, so it is never seen.`);
      else if (!cyclic && typeof c.speed !== 'number' && c.at + (typeof c.delay === 'number' ? c.delay : 0) + def.duration - (typeof c.offset === 'number' ? c.offset : 0) > t.duration + 1e-9) {
        notes.push(`${at}: ${def.id} lasts ${round(def.duration)} s from ${c.at} s, past the end of the ${t.duration} s clip, so its end is cut off.`);
      }
    }
    cues.push({
      ...c, x: typeof c.x === 'number' ? c.x : (t.width ?? 0) / 2, y: typeof c.y === 'number' ? c.y : (t.height ?? 0) / 2,
      effect: def.id, file: def.file, cyclic,
    });
  });
  if (theme && theme.fps > 0 && typeof t.fps === 'number' && t.fps < theme.fps) notes.push(`theme "${theme.id}" redraws ${theme.fps} times a second and the clip has ${t.fps} frames a second, so some of its drawings are skipped.`);
  if (errors.length > 0) return { ok: false, errors, notes, timeline: null };
  return { ok: true, errors, notes, timeline: { ...t, cues } };
}

// ---------------------------------------------------------------- the order things happen in

/**
 * Every play and stop of a timeline in the order they happen: by time, a stop before a play at the same moment, then
 * by the cue's place in the file. The picture and the sound are both made by walking this list, so play number n is the
 * same play in both, and a play without a seed of its own gets the same one from the player's seed every time.
 */
export function scheduleOf(timeline) {
  const events = [];
  timeline.cues.forEach((c, i) => {
    events.push({ t: c.at, kind: 'play', cue: i });
    if (typeof c.stopAt === 'number' && c.cyclic) events.push({ t: c.stopAt, kind: 'stop', cue: i });
  });
  return events.sort((a, b) => a.t - b.t || (a.kind === b.kind ? 0 : a.kind === 'stop' ? -1 : 1) || a.cue - b.cue);
}

/**
 * What the page (tools/stage/video-stage.ts) is given: the look of the clip, each cue's options, and the schedule.
 * `background` is null for a transparent clip, else the colour the page draws over as [r, g, b] bytes.
 */
export function stageSpec(timeline, { scale = 1 } = {}) {
  return {
    width: timeline.width, height: timeline.height, scale,
    background: timeline.background === 'transparent' ? null : rgbOf(timeline.background),
    theme: timeline.theme, element: timeline.element, backdrop: timeline.backdrop, seed: timeline.seed, unit: timeline.unit,
    density: timeline.density, reducedMotion: timeline.reducedMotion, flashSafe: timeline.flashSafe,
    styles: timeline.styles ?? null,
    cues: timeline.cues.map((c) => {
      const options = {};
      for (const [key, value] of Object.entries(c)) if (!CUE_ONLY.includes(key) && !['effect', 'file', 'cyclic'].includes(key)) options[key] = value;
      return { ...(c.play !== undefined ? { play: c.play } : { cue: c.cue }), options };
    }),
    events: scheduleOf(timeline),
  };
}

/** The effect files a timeline plays, for bundling only those. */
export const filesOf = (timeline) => [...new Set(timeline.cues.map((c) => c.file))].sort();

// ---------------------------------------------------------------- frames

/**
 * Which frames to draw and when. Frame k shows the clip at k / fps. With `samples` above 1 a frame is the average of
 * that many drawings spread evenly over its shutter, which opens on the frame and stays open for `shutter` of the
 * frame's length: at k / fps + (j / samples) x (shutter / fps), j from 0. `frames` is { first, last } to draw only
 * part of the clip (frame numbers, both included); a frame's moments never depend on which frames are drawn.
 */
export function framePlan({ fps, duration, samples = 1, shutter = 0.5, frames = null }) {
  const total = Math.max(1, Math.round(duration * fps));
  const first = frames ? frames.first : 0;
  const last = frames ? frames.last : total - 1;
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last < first || last > total - 1) {
    throw new Error(`The clip has frames 0 to ${total - 1}: cannot draw ${first} to ${last}.`);
  }
  if (!Number.isInteger(samples) || samples < 1 || samples > 64) throw new Error(`--samples needs a whole number from 1 to 64, got ${samples}.`);
  if (!(shutter > 0 && shutter <= 1)) throw new Error(`--shutter needs a number above 0 and at most 1 (the share of each frame the shutter is open), got ${shutter}.`);
  return {
    total, first, last, count: last - first + 1, fps, samples, shutter,
    timesOf: (k) => Array.from({ length: samples }, (_, j) => k / fps + (j / samples) * (shutter / fps)),
  };
}

/** "12-40" or "7" as { first, last }. */
export function parseFrames(text) {
  const m = /^(\d+)(?:-(\d+))?$/.exec(String(text).trim());
  if (!m) throw new Error(`--frames needs a frame number or a range such as 0-59, got "${text}".`);
  return { first: Number(m[1]), last: Number(m[2] ?? m[1]) };
}

// ---------------------------------------------------------------- pixels

/** "#rrggbb" as [r, g, b] bytes. */
export function rgbOf(colour) {
  const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(colour);
  if (!m) throw new Error(`"${colour}" is not a colour like #11131b.`);
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

/**
 * A drawn frame laid over an opaque background, as RGB bytes. The frame is what the renderer makes: premultiplied
 * colour plus added light, laid over what is behind it as colour + (1 - alpha) x behind. Integer math, one rounding.
 * A frame the page already drew over a colour is opaque, and comes through as its own RGB.
 */
export function overBackground(px, bg) {
  const n = px.length / 4;
  const out = Buffer.allocUnsafe(n * 3);
  for (let i = 0, o = 0; i < px.length; i += 4, o += 3) {
    const keep = 255 - px[i + 3];
    out[o] = Math.min(255, px[i] + ((keep * bg[0] + 127) / 255 | 0));
    out[o + 1] = Math.min(255, px[i + 1] + ((keep * bg[1] + 127) / 255 | 0));
    out[o + 2] = Math.min(255, px[i + 2] + ((keep * bg[2] + 127) / 255 | 0));
  }
  return out;
}

/**
 * Straight alpha, which video files and PNGs are read as. Light that has colour but little alpha is given
 * alpha = max(a, r, g, b), the least alpha that keeps its colour over black exactly (the same rule as the "straight"
 * sprite sheets, tools/lib/sheet.mjs toStraight). What it costs: over a bright background that light also covers what
 * is behind it a little, so a glow reads as paint there.
 */
export function straightAlpha(px) {
  const out = Buffer.alloc(px.length);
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

/** The bytes one frame is written as: RGB over a background colour, or RGBA with straight or premultiplied alpha. */
export function frameBytes(px, { background, alpha }) {
  if (background) return overBackground(px, background);
  return alpha === 'premultiplied' ? Buffer.from(px.buffer, px.byteOffset, px.byteLength) : straightAlpha(px);
}

/** Straight-alpha RGBA laid over an opaque background, as RGB bytes: how a player shows a clip with alpha. */
export function straightOver(px, bg) {
  const out = Buffer.allocUnsafe((px.length / 4) * 3);
  for (let i = 0, o = 0; i < px.length; i += 4, o += 3) {
    const a = px[i + 3];
    for (let c = 0; c < 3; c += 1) out[o + c] = Math.round((px[i + c] * a + bg[c] * (255 - a)) / 255);
  }
  return out;
}

/** Mean and largest difference between two byte buffers of the same length. */
export function difference(a, b) {
  if (a.length !== b.length) throw new Error(`cannot compare ${a.length} bytes with ${b.length}`);
  let sum = 0;
  let max = 0;
  for (let i = 0; i < a.length; i += 1) {
    const d = Math.abs(a[i] - b[i]);
    sum += d;
    if (d > max) max = d;
  }
  return { mean: a.length > 0 ? sum / a.length : 0, max };
}

export const hashOf = (bytes) => createHash('sha256').update(bytes).digest('hex');

// ---------------------------------------------------------------- sound

/** A 16-bit PCM WAV file from interleaved samples. */
export function wavFile(pcm, rate, channels) {
  const data = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0, 'ascii');
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8, 'ascii');
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(channels, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * channels * 2, 28);
  head.writeUInt16LE(channels * 2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36, 'ascii');
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

/** The samples of a clip's sound that belong to frames `first` to `last`, so part of a clip keeps its own sound. */
export function cutSound(pcm, rate, channels, fps, first, last) {
  const from = Math.round((first / fps) * rate) * channels;
  const to = Math.min(pcm.length, Math.round(((last + 1) / fps) * rate) * channels);
  return pcm.subarray(Math.min(from, pcm.length), Math.max(from, to));
}

// ---------------------------------------------------------------- output files

/** The kinds of output, by what the path given to --out ends in. */
export const KINDS = {
  mp4: { ext: '.mp4', about: 'H.264 in MP4, opaque', alpha: false, video: 'libx264', audio: ['aac'] },
  webm: { ext: '.webm', about: 'VP9 in WebM, with transparency when the background is transparent', alpha: true, video: 'libvpx-vp9', audio: ['libopus', 'libvorbis'] },
  mov: { ext: '.mov', about: 'ProRes 4444 in QuickTime, with transparency when the background is transparent', alpha: true, video: 'prores_ks', audio: ['pcm_s16le'] },
  png: { ext: '', about: 'a folder of PNG frames, which needs no ffmpeg', alpha: true, video: null, audio: [] },
};

/**
 * What a path given to --out asks for, checked against the timeline: { kind, alpha, problems }. A path that ends in
 * .mp4, .webm or .mov is that kind of video; one with no extension (or ending in a slash) is a folder of PNG frames.
 * `alpha` is true when the output keeps transparency: the background is transparent and the kind can hold it.
 */
export function outputOf(path, timeline) {
  const problems = [];
  const ext = /[\\/]$/.test(path) ? '' : extname(path).toLowerCase();
  const kind = Object.keys(KINDS).find((k) => KINDS[k].ext === ext);
  if (!kind) {
    problems.push(`--out ${path}: cannot write "${ext}" files. Give a path ending in .webm, .mp4 or .mov, or a folder name (no extension) for PNG frames.`);
    return { kind: null, alpha: false, problems };
  }
  const transparent = timeline.background === 'transparent';
  if (kind === 'mp4' && transparent) problems.push('An .mp4 cannot hold transparency. Give the timeline a "background" colour such as "#11131b" (or pass --background "#11131b"), or write a .webm or .mov.');
  if (kind !== 'png' && (timeline.width % 2 !== 0 || timeline.height % 2 !== 0)) {
    problems.push(`A video file needs an even width and height: ${timeline.width} x ${timeline.height} is not. Use ${timeline.width + (timeline.width % 2)} x ${timeline.height + (timeline.height % 2)}, or write PNG frames.`);
  }
  return { kind, alpha: transparent && KINDS[kind].alpha, problems };
}

/** The encoders this ffmpeg has, as a set of names; null when there is no ffmpeg on PATH. */
export function ffmpegEncoders() {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 24 });
  if (r.error || r.status !== 0) return null;
  const names = new Set();
  for (const line of r.stdout.split('\n')) {
    const m = /^\s[VAS][.A-Z]{5}\s+(\S+)/.exec(line);
    if (m) names.add(m[1]);
  }
  return names;
}

/** What to say when a video was asked for and there is no ffmpeg. */
export const NO_FFMPEG = 'ffmpeg was not found on PATH, and a video file cannot be written without it. Install ffmpeg (https://ffmpeg.org/download.html), or write PNG frames, which need none: give --out a folder name with no extension.';

/**
 * The sound encoder to use for a kind of output, from the encoders this ffmpeg has (ffmpegEncoders()), or null when it
 * has none of them.
 */
export function audioEncoder(kind, encoders) {
  return KINDS[kind].audio.find((name) => encoders.has(name)) ?? null;
}

// Effect colours are display sRGB. A video file holds Y'CbCr, so the conversion is fixed here and written into the
// file: BT.709, limited range, which every player assumes for HD and reads back when the file says so. The frames are
// marked in the filter chain as well as in the encoder's options: a current ffmpeg takes the marks from the frames, an
// older one from the options.
const COLOUR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
const toYuv = (format) => `scale=out_color_matrix=bt709:out_range=limited:flags=accurate_rnd+full_chroma_int,format=${format},setparams=color_primaries=bt709:color_trc=bt709`;

/**
 * The ffmpeg arguments that read raw frames on stdin and write one kind of video. `alpha`: the frames are RGBA and the
 * file keeps their transparency; else they are RGB. `audio`: { file, encoder } to add a WAV file's sound, or null.
 * `quality`: the encoder's own quality number where it has one (libx264 and libvpx-vp9 CRF: lower is better).
 */
export function ffmpegArgs({ kind, width, height, fps, alpha, audio = null, out, quality = null }) {
  const args = ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', alpha ? 'rgba' : 'rgb24', '-s', `${width}x${height}`, '-framerate', String(fps), '-i', 'pipe:0'];
  if (audio) args.push('-i', audio.file);
  args.push('-map', '0:v:0');
  if (audio) args.push('-map', '1:a:0');
  if (kind === 'mp4') {
    args.push('-vf', toYuv('yuv420p'), '-c:v', 'libx264', '-preset', 'medium', '-crf', String(quality ?? 16), '-pix_fmt', 'yuv420p', ...COLOUR, '-movflags', '+faststart');
  } else if (kind === 'webm') {
    const format = alpha ? 'yuva420p' : 'yuv420p';
    args.push('-vf', toYuv(format), '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(quality ?? 20), '-deadline', 'good', '-cpu-used', '2', '-row-mt', '1', '-pix_fmt', format, ...COLOUR);
    // libvpx keeps the alpha plane only without alternate reference frames; alpha_mode tells players it is there.
    if (alpha) args.push('-auto-alt-ref', '0', '-metadata:s:v:0', 'alpha_mode=1');
  } else if (kind === 'mov') {
    const format = alpha ? 'yuva444p10le' : 'yuv444p10le';
    args.push('-vf', toYuv(format), '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', format, '-vendor', 'apl0', ...COLOUR);
    if (alpha) args.push('-alpha_bits', '16');
  } else throw new Error(`no ffmpeg arguments for "${kind}"`);
  if (audio) {
    args.push('-c:a', audio.encoder);
    if (audio.encoder === 'aac') args.push('-b:a', '192k');
    else if (audio.encoder === 'libopus') args.push('-b:a', '128k');
    else if (audio.encoder === 'libvorbis') args.push('-q:a', '5');
  }
  args.push(out);
  return args;
}

/**
 * What ffprobe says about a written file, having decoded every frame of it: { codec, pixFmt, width, height, frames,
 * fps, duration, alphaMode, colourSpace, colourRange, colourPrimaries, colourTransfer, audio }. A WebM is read with the
 * libvpx decoder where ffprobe has it, because ffmpeg's own VP9 decoder does not see the alpha plane: with libvpx
 * `pixFmt` is yuva420p when the file holds one. `alphaMode` is the stream's alpha_mode tag, which players go by.
 */
export function probe(file) {
  const ask = (decoder) => spawnSync('ffprobe', ['-v', 'error', ...decoder, '-count_frames', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 24 });
  let r = extname(file).toLowerCase() === '.webm' ? ask(['-c:v', 'libvpx-vp9']) : ask([]);
  if ((r.error || r.status !== 0) && extname(file).toLowerCase() === '.webm') r = ask([]);
  if (r.error || r.status !== 0) throw new Error(`ffprobe could not read ${file}: ${r.error ? r.error.message : r.stderr.slice(-300)}`);
  const info = JSON.parse(r.stdout);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  if (!v) throw new Error(`${file} holds no picture`);
  const [num, den] = String(v.r_frame_rate ?? '0/1').split('/').map(Number);
  const tags = Object.fromEntries(Object.entries(v.tags ?? {}).map(([k, val]) => [k.toLowerCase(), val]));
  return {
    codec: v.codec_name, pixFmt: v.pix_fmt, width: v.width, height: v.height, frames: Number(v.nb_read_frames ?? v.nb_frames ?? 0),
    fps: den ? num / den : 0, duration: Number(info.format?.duration ?? v.duration ?? 0), alphaMode: tags.alpha_mode === '1',
    colourSpace: v.color_space ?? null, colourRange: v.color_range ?? null, colourPrimaries: v.color_primaries ?? null, colourTransfer: v.color_transfer ?? null,
    audio: a ? { codec: a.codec_name, rate: Number(a.sample_rate), channels: a.channels, duration: Number(a.duration ?? info.format?.duration ?? 0) } : null,
  };
}

/**
 * One frame of a written video, decoded by ffmpeg to straight-alpha RGBA bytes (opaque files give alpha 255). A WebM
 * is read with the libvpx decoder: ffmpeg's own VP9 decoder drops the alpha plane. The colours are converted by the
 * matrix and range the file itself names, with exact rounding: ffmpeg's quick default conversion rounds down, which
 * would read every colour one or two levels darker than the file holds it.
 */
export function decodeFrame(file, index, width, height) {
  const webm = extname(file).toLowerCase() === '.webm';
  const toRgb = 'scale=flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=rgba';
  const args = ['-v', 'error', ...(webm ? ['-c:v', 'libvpx-vp9'] : []), '-i', file, '-vf', `select=eq(n\\,${index}),${toRgb}`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'];
  const r = spawnSync('ffmpeg', args, { windowsHide: true, maxBuffer: width * height * 4 + (1 << 20) });
  if (r.error || r.status !== 0) throw new Error(`ffmpeg could not decode frame ${index} of ${file}: ${r.error ? r.error.message : String(r.stderr).slice(-300)}`);
  if (r.stdout.length !== width * height * 4) throw new Error(`frame ${index} of ${file} decoded to ${r.stdout.length} bytes, expected ${width * height * 4}`);
  return r.stdout;
}
