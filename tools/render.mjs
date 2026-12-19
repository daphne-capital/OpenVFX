#!/usr/bin/env node
// Render an effect to a contact sheet PNG so it can be looked at.
//   node tools/render.mjs impact.hit-spark                 one row: neon theme, dark background, 8 frames of 320 px
//   node tools/render.mjs impact.hit-spark --matrix        every theme, three elements, light background, reduced motion
//            --elements water,holy|all   with --matrix: which element rows (default the first three in elements/index.ts)
//   options: --theme <id> --element <id> (from themes/index.ts and elements/index.ts; --help lists them)
//            --mix neon~toon@0.5   a style between two named themes (mixThemes in core/mix.ts), t 0 to 1
//            --theme-seed 7        generated style number 7 (themeFrom(7, THEMES))
//            --element-seed 7      generated element number 7 (elementFrom(7)), for an elemental effect
//            --bg dark|mid|light --seed 1 --intensity 1
//            --rotation 0 --reduced --squash 0.45 (ground layers as a side view shows them)
//            --param sparks=24     set one declared parameter; repeat the flag for more. The value is a number from
//                                  the parameter's min to its max, or the word min or max. --params a=1,b=2 also works.
//            --from 0.1 --to 0.4   frames spread evenly over that window of seconds instead of the whole run
//            --extent 3            frame the picture on this half-size in units instead of the effect's own extent
//            --style '{"colors":"#ff2d95","scale":1.5,"parts":{"ring":{"off":true}}}'
//                                  restyle it as a game can (Styling in core/types.ts), as JSON, theme by id. JSON
//                                  holds no picture or callback: no image in shapes, sprite or clip mask, and no
//                                  sounds callback, follow or onEnd.
//            --options file.json  the same as --style, read from a JSON file (a link's settings, for example)
//            --text 123456         the play's text option (a damage number, a word; default +25), in every sheet mode
//            --frames 8 --cell 320 --out file.png --software
//            --scene   draw over a test picture handed to the effect as the scene image, so its warps run
//            --takes 12 --at 0.3 --amount 1
//                      takes by number (Styling.vary) side by side at one moment: take 1 to 12, each parameter
//                      anywhere in its range (amount 1, the default here; a game's vary: n alone is 0.5), framed on
//                      extentMax. --style '{"vary":7}' renders one take over time instead.
// The matrix has 12 frames and picks its own cell size (at least 24 pixels a unit) unless --cell is given.
// A looping or sustained effect is stopped where the standard run stops it; the first line printed says when.
// Without --out the sheet goes to .preview/<id>.<each option that differs from the default>.png, so two different
// sheets never overwrite each other. The last two lines printed are the path of the PNG and of its small copy
// (<same name>.look.jpg, at most 1568 pixels on its longest side): open the copy, not the PNG.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { previewPaths } from './lib/preview-paths.mjs';
import { ROOT, fileOfEffect } from './lib/effects.mjs';

export function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[a.slice(2)] = true;
      else {
        args[a.slice(2)] = next;
        i += 1;
      }
    } else args._.push(a);
  }
  return args;
}

/** Every value given to a flag that may be repeated, such as --param a=1 --param b=2. */
export function allValues(argv, flag) {
  const out = [];
  for (let i = 0; i < argv.length - 1; i += 1) if (argv[i] === `--${flag}` && !argv[i + 1].startsWith('--')) out.push(argv[i + 1]);
  return out;
}

/**
 * Parameter values from name=value pairs, checked against the effect's declared parameters. A value is a number in
 * the parameter's range, or min or max. A value outside the range is refused: the player clamps it, so the sheet
 * would not show what was asked for.
 */
export function readParams(pairs, declared = {}) {
  const list = Object.entries(declared).map(([n, s]) => `${n} (${s.min} to ${s.max}, default ${s.default})`).join(', ') || 'none';
  const params = {};
  for (const pair of pairs) {
    const [name = '', raw = '', ...extra] = pair.split('=').map((s) => s.trim());
    const spec = Object.hasOwn(declared, name) ? declared[name] : undefined;
    if (!spec) throw new Error(`--param ${pair}: this effect has no parameter "${name}". Its parameters: ${list}.`);
    const value = raw === 'min' ? spec.min : raw === 'max' ? spec.max : raw === '' || extra.length > 0 ? NaN : Number(raw);
    if (!Number.isFinite(value)) throw new Error(`--param ${pair}: give name=value, where value is a number, min or max.`);
    if (value < spec.min || value > spec.max) throw new Error(`--param ${pair}: ${name} runs from ${spec.min} to ${spec.max}. The player clamps other values, so the sheet would not show ${value}.`);
    params[name] = value;
  }
  return params;
}

/** A short stable tag for a style, for file names. */
function styleTag(style) {
  const text = JSON.stringify(style);
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/** The file a sheet goes to without --out: each option that makes it differ from the default is in the name. */
export function defaultOut(effect, o) {
  const parts = [effect];
  if (o.matrix) parts.push('matrix', ...(o.elementRows ? [`elements-${o.elementRows}`] : []));
  else {
    parts.push(o.themeName ?? o.theme, ...(o.elementName ?? o.element ? [o.elementName ?? o.element] : []), o.bg);
    if (o.seed !== 1) parts.push(`seed${o.seed}`);
    if (o.reduced) parts.push('reduced');
    if (o.scene) parts.push('scene');
  }
  if (o.intensity !== 1) parts.push(`intensity${o.intensity}`);
  if (o.rotation !== 0) parts.push(`rotation${o.rotation}`);
  if (o.squash !== 1) parts.push(`squash${o.squash}`);
  for (const name of Object.keys(o.params).sort()) parts.push(`${name}=${o.params[name]}`);
  if (o.extent !== undefined) parts.push(`extent${o.extent}`);
  if (o.style !== undefined) parts.push(`style-${styleTag(o.style)}`);
  if (o.overlay) parts.push('overlay');
  if (o.hdr) parts.push(`hdr${o.hdr}`);
  if (o.sheets) parts.push('sheets');
  if (o.text !== undefined) parts.push(`text-${styleTag(o.text)}`);
  if (o.from !== undefined) parts.push(`${o.from}s-${o.to}s`);
  if (o.takes !== undefined) parts.push(`takes${o.takes}`, `amount${o.amount}`, `at${o.at}s`);
  if (o.frames !== o.defaultFrames) parts.push(`${o.frames}frames`);
  if (o.cell !== o.defaultCell) parts.push(`${o.cell}px`);
  return join(ROOT, '.preview', `${parts.join('.')}.png`);
}

/** A row label in the stage's own words, plus what only this tool sets (rotation, framing, a time window). */
export function labelOf(v, extra = '') {
  const params = Object.entries(v.params ?? {}).map(([k, n]) => `${k}=${n}`).join(' ');
  // A style or element made in this tool rides in the style as an object: it is named by its id instead.
  const made = (k) => (typeof v.style?.[k] === 'object' && v.style[k] !== null ? v.style[k].id : undefined);
  const style = v.style === undefined ? undefined : Object.fromEntries(Object.entries(v.style).filter(([k]) => made(k) === undefined));
  const element = made('element') ?? v.element;
  // A theme named inside --style is the one the row is drawn in, whatever --theme says.
  const named = typeof v.style?.theme === 'string' ? v.style.theme : undefined;
  return [
    v.effect, `theme=${made('theme') ?? named ?? v.theme ?? 'neon'}`, element ? `element=${element}` : '', `bg=${v.bg ?? 'dark'}`,
    v.reduced ? 'reduced-motion' : '', `seed=${v.seed ?? 1}`, v.intensity && v.intensity !== 1 ? `intensity=${v.intensity}` : '',
    v.rotation ? `rotation=${v.rotation}` : '', v.squash && v.squash !== 1 ? `side-view(squash ${v.squash})` : '',
    v.scene ? 'scene-image' : '', v.hdr ? `hdr=${v.hdr}` : '', v.sheets ? 'sheets' : '', params, v.extent !== undefined ? `extent=${v.extent}` : '', v.text !== undefined ? `text=${JSON.stringify(v.text)}` : '',
    style !== undefined && Object.keys(style).length > 0 ? `style=${JSON.stringify(style)}` : '', extra,
  ].filter(Boolean).join('  ');
}

/**
 * The run of one play as it is styled, from the standard run (tools/lib/behave.mjs span, from the effect as
 * declared): core/player.ts plays the effect's own seconds `speed` times as fast, starts it `delay` seconds late,
 * and halts a loop at `hold`. So a burst runs from the delay to the delay plus its duration over the speed, and a
 * loop is stopped where the standard run stops it (or at its hold) and fades over its release over the speed. No
 * parameter changes a play's length: the core ends it at the duration the effect declares.
 */
export function styledRun(def, run, { speed = 1, delay = 0, hold } = {}) {
  const start = Math.max(0, delay);
  if (!Number.isFinite(run.stopAt)) return { start, stopAt: Infinity, total: start + def.duration / speed };
  const stopAt = Number.isFinite(hold) && hold >= 0 ? Math.min(run.stopAt, start + hold) : run.stopAt;
  return { start, stopAt, total: Math.max(stopAt, start) + (def.release ?? 0.3) / speed };
}

/**
 * The moments a sheet shows for a run, laid out as tools/stage/stage.ts lays out its own (the same times for the
 * standard run): spread from the start, and for a loop the last third of the columns after it is stopped.
 */
export function timelineOf(run, frames) {
  const spread = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));
  if (!Number.isFinite(run.stopAt) || frames < 6 || run.start >= run.stopAt) return spread(run.start + 0.012, run.total - 0.008, frames);
  const tail = Math.max(3, Math.round(frames / 3));
  const head = spread(run.start + 0.012, run.stopAt - 0.018, frames - tail);
  return [...head, ...Array.from({ length: tail }, (_, i) => run.stopAt + ((run.total - run.stopAt - 0.008) * (i + 0.5)) / tail)];
}

/**
 * The standard matrix a reviewer looks at, from the lists: every theme (over dark and mid in turn), the first soft and
 * the first flat theme over light, the elements asked for (each in the next theme), a second seed, reduced motion.
 * `themes` are the themes themselves (their edge, solid and pixel pick the rows); `elements` are element ids.
 */
export function matrix(effect, meta, themes, elements = []) {
  const ids = themes.map((t) => t.id);
  const first = ids[0] ?? 'neon';
  const soft = themes.find((t) => t.edge > 0.2 && !(t.solid > 0))?.id;
  const flat = themes.find((t) => t.solid > 0 && !(t.pixel > 0))?.id ?? themes.find((t) => t.solid > 0)?.id;
  const pixel = themes.find((t) => t.pixel > 0)?.id;
  const rows = ids.map((theme, i) => ({ effect, theme, bg: i % 2 === 1 ? 'mid' : 'dark' }));
  for (const theme of new Set([soft, flat].filter(Boolean))) rows.push({ effect, theme, bg: 'light' });
  if (meta?.elemental) elements.forEach((element, i) => rows.push({ effect, theme: ids[i % ids.length] ?? first, element, bg: i % 2 === 1 ? 'mid' : 'dark' }));
  rows.push({ effect, theme: first, bg: 'dark', seed: 2 }, { effect, theme: first, bg: 'dark', reduced: true });
  // Ground layers are circles from above and flat ellipses from the side: show the side view too.
  if (meta?.ground) rows.push({ effect, theme: flat ?? first, bg: 'mid', squash: 0.45 });
  // Every other row is what hosts without a scene image draw. These two show the warps themselves.
  if (meta?.warps) for (const theme of new Set([first, pixel].filter(Boolean))) rows.push({ effect, theme, scene: true });
  return rows;
}

/**
 * Runs in the page. A sheet at the given times, built from the stage's raw frames (window.__stage.pixels), which are
 * premultiplied, laid over the same background colours as the stage's own sheets. Each frame is labelled with its time.
 */
function windowSheet([variants, times, cell, labels]) {
  const BG = { dark: [17, 19, 27], mid: [109, 117, 128], light: [233, 236, 239] };
  const labelH = 18;
  const out = document.createElement('canvas');
  out.width = times.length * cell;
  out.height = variants.length * (cell + labelH);
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.font = '12px Consolas, monospace';
  ctx.textBaseline = 'middle';
  variants.forEach((v, row) => {
    const y = row * (cell + labelH);
    ctx.fillStyle = '#1d2230';
    ctx.fillRect(0, y, out.width, labelH);
    ctx.fillStyle = '#cfd6e4';
    // A multiply or screen blend is drawn exact, as in an engine, unless --overlay asked for the see-through canvas.
    const shot = window.__stage.pixels({ ...v, overlay: v.overlay ?? false }, times, cell);
    ctx.fillText(shot.blendCase ? `${labels[row]}  [${shot.blendCase}]` : labels[row], 6, y + labelH / 2);
    const bg = BG[v.bg ?? 'dark'] ?? [0, 0, 0];
    shot.frames.forEach((f, col) => {
      const bin = atob(f.rgba);
      const img = ctx.createImageData(shot.width, shot.height);
      const d = img.data;
      for (let o = 0; o < d.length; o += 4) {
        const keep = 1 - bin.charCodeAt(o + 3) / 255;
        d[o] = bin.charCodeAt(o) + bg[0] * keep;
        d[o + 1] = bin.charCodeAt(o + 1) + bg[1] * keep;
        d[o + 2] = bin.charCodeAt(o + 2) + bg[2] * keep;
        d[o + 3] = 255;
      }
      const x = col * cell;
      ctx.putImageData(img, x, y + labelH);
      ctx.fillStyle = v.bg === 'light' ? '#333' : '#8b93a5';
      ctx.fillText(`${f.t.toFixed(3)}s`, x + 4, y + labelH + 10);
      ctx.strokeStyle = 'rgba(128,128,128,0.25)';
      ctx.strokeRect(x + 0.5, y + labelH + 0.5, cell - 1, cell - 1);
    });
  });
  return out.toDataURL('image/png');
}

/**
 * Runs in the page. One moment of each variant, in a grid of `columns` cells, each with its own label (`take 7`),
 * under one title line: takes of an effect side by side.
 */
function gridSheet([variants, time, cell, title, labels, columns]) {
  const BG = { dark: [17, 19, 27], mid: [109, 117, 128], light: [233, 236, 239] };
  const titleH = 18;
  const labelH = 16;
  const rows = Math.ceil(variants.length / columns);
  const out = document.createElement('canvas');
  out.width = Math.min(columns, variants.length) * cell;
  out.height = titleH + rows * (cell + labelH);
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.font = '12px Consolas, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1d2230';
  ctx.fillRect(0, 0, out.width, titleH);
  ctx.fillStyle = '#cfd6e4';
  ctx.fillText(title, 6, titleH / 2);
  variants.forEach((v, i) => {
    const x = (i % columns) * cell;
    const y = titleH + Math.floor(i / columns) * (cell + labelH);
    ctx.fillStyle = '#262c3b';
    ctx.fillRect(x, y, cell, labelH);
    ctx.fillStyle = '#cfd6e4';
    const shot = window.__stage.pixels({ ...v, overlay: v.overlay ?? false }, [Array.isArray(time) ? time[i] : time], cell);
    const label = shot.blendCase ? `${labels[i]} [${shot.blendCase}]` : labels[i];
    if (Array.isArray(time)) ctx.fillText(label, x + 4, y + labelH / 2, cell - 8);
    else ctx.fillText(label, x + 4, y + labelH / 2);
    const bg = BG[v.bg ?? 'dark'] ?? [0, 0, 0];
    const bin = atob(shot.frames[0].rgba);
    const img = ctx.createImageData(shot.width, shot.height);
    const d = img.data;
    for (let o = 0; o < d.length; o += 4) {
      const keep = 1 - bin.charCodeAt(o + 3) / 255;
      d[o] = bin.charCodeAt(o) + bg[0] * keep;
      d[o + 1] = bin.charCodeAt(o + 1) + bg[1] * keep;
      d[o + 2] = bin.charCodeAt(o + 2) + bg[2] * keep;
      d[o + 3] = 255;
    }
    ctx.putImageData(img, x, y + labelH);
    ctx.strokeStyle = 'rgba(128,128,128,0.25)';
    ctx.strokeRect(x + 0.5, y + labelH + 0.5, cell - 1, cell - 1);
  });
  return out.toDataURL('image/png');
}

/**
 * Render variants to a PNG. With `times`, every row shows exactly those moments (ascending seconds). With `grid`
 * ({ time, columns, title }), each variant is one cell at that moment, side by side.
 */
/** The small copy of every sheet: longest side in pixels, and JPEG quality. A viewer scales pictures over about
 * 1568 pixels down before looking at them, so the copy loses nothing an agent would see. */
export const LOOK = { edge: 1568, quality: 0.82 };

/** Where the small copy of the sheet at `out` goes: next to it, `.look.jpg` in place of `.png`. */
export const lookOf = (out) => out.replace(/\.png$/i, '') + '.look.jpg';

/** Runs in the page. The sheet at `url`, scaled so its longest side is at most `edge`, as a JPEG over black. */
async function lookCopy([url, edge, quality]) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const k = Math.min(1, edge / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}

export async function renderSheet(variants, { frames = 12, cell = 192, software = false, out, times, grid, sheets, blockSamples = false }) {
  // Loaded here, not at the top: many tools import parseArgs from this file and never draw.
  const { bundle } = await import('./lib/bundle.mjs');
  const { openPage } = await import('./lib/browser.mjs');
  const only = [...new Set(variants.map((v) => fileOfEffect(v.effect)))];
  const script = await bundle('tools/stage/stage.ts', { only, blockSamples });
  const { page, problems, warnings, close } = await openPage({ script, software });
  try {
    await previewPaths(page);
    if (sheets) {
      const { previewSheets } = await import('./lib/preview-sheets.mjs');
      await previewSheets(page, sheets.directory, sheets.theme);
    }
    const url = grid
      ? await page.evaluate(gridSheet, [variants, grid.time, cell, grid.title, variants.map((v) => v.label ?? labelOf(v)), grid.columns])
      : times
      ? await page.evaluate(windowSheet, [variants, times, cell, variants.map((v) => v.label ?? labelOf(v))])
      : await page.evaluate(([v, f, c]) => window.__stage.sheet(v, f, c), [variants, frames, cell]);
    if (problems.length > 0) throw new Error(`Browser reported problems:\n${problems.join('\n')}`);
    // An option the library ignored is not in the picture: say so, or the picture is taken for what was asked.
    for (const w of warnings) console.error(`warning  ${w}`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
    // The copy an agent opens: a viewer scales anything larger down anyway, and every picture an agent has opened
    // is sent again with each later step it takes, so a full-size PNG costs many times its size in upload.
    const jpg = await page.evaluate(lookCopy, [url, LOOK.edge, LOOK.quality]);
    writeFileSync(lookOf(out), Buffer.from(jpg.split(',')[1], 'base64'));
    return out;
  } finally {
    await close();
  }
}

/**
 * Many small strips with one browser: each item is { rows: [{ effect, style, theme?, bg?, label? }], out } and
 * becomes a JPEG at `out` (no PNG), `frames` moments of the play as styled, each row one effect. The JPEG quality
 * steps down until the file is at most `maxBytes`. Returns [{ out, bytes, warnings }] in the order given.
 */
export async function renderStrips(items, { frames = 4, cell = 192, software = false, maxBytes = 60000 } = {}) {
  const { bundle } = await import('./lib/bundle.mjs');
  const { openPage } = await import('./lib/browser.mjs');
  const { span } = await import('./lib/behave.mjs');
  const { resolveStyle } = await import('../core/resolve.ts');
  const ids = [...new Set(items.flatMap((it) => it.rows.map((r) => r.effect)))];
  const defs = new Map();
  for (const id of ids) defs.set(id, (await import(`../${fileOfEffect(id)}`)).default);
  const script = await bundle('tools/stage/stage.ts', { only: ids.map(fileOfEffect) });
  const { page, problems, warnings, close } = await openPage({ script, software });
  const done = [];
  try {
    await previewPaths(page);
    for (const it of items) {
      // One set of moments for the strip: from its first row's play as styled.
      const def = defs.get(it.rows[0].effect);
      const st = resolveStyle(def, [it.rows[0].style ?? {}], () => {});
      const played = styledRun(def, span(def), { speed: st.speed, delay: st.delay, hold: Number(it.rows[0].style?.hold) });
      // A loop is shown while it runs: its fade after stop() would take one of the few moments.
      const times = Number.isFinite(played.stopAt) && played.stopAt > played.start
        ? Array.from({ length: frames }, (_, i) => played.start + 0.012 + ((played.stopAt - 0.018 - played.start - 0.012) * i) / Math.max(1, frames - 1))
        : timelineOf(played, frames);
      const before = warnings.length;
      const url = await page.evaluate(windowSheet, [it.rows, times, cell, it.rows.map((r) => r.label ?? r.effect)]);
      if (problems.length > 0) throw new Error(`Browser reported problems:\n${problems.join('\n')}`);
      let jpg;
      for (const q of [0.8, 0.7, 0.6, 0.5, 0.4]) {
        jpg = Buffer.from((await page.evaluate(lookCopy, [url, LOOK.edge, q])).split(',')[1], 'base64');
        if (jpg.length <= maxBytes) break;
      }
      mkdirSync(dirname(it.out), { recursive: true });
      writeFileSync(it.out, jpg);
      done.push({ out: it.out, bytes: jpg.length, warnings: warnings.slice(before) });
    }
    return done;
  } finally {
    await close();
  }
}

if (import.meta.filename === process.argv[1]) {
  const argv = process.argv.slice(2);
  const args = parseArgs(argv);
  const effect = args._[0];
  const stop = (message) => {
    console.error(message);
    process.exit(2);
  };
  if (!effect) {
    // The theme and element ids from their lists, which grow; the help still prints if one cannot be read.
    const ids = async (file, name) => {
      try {
        return (await import(file))[name].map((x) => x.id).join('|');
      } catch {
        return `<an id from ${file.slice(3)}>`;
      }
    };
    const themeIds = await ids('./stage/themes.ts', 'previewThemes');
    const elementIds = await ids('../elements/index.ts', 'ELEMENTS');
    stop([
      'Usage: node tools/render.mjs <effect id> [options]',
      '  --matrix                     every theme, three elements, light backgrounds, a second seed, reduced motion',
      '  --elements a,b|all           with --matrix: the element rows (default the first three in elements/index.ts)',
      `  --theme ${themeIds}`,
      '  --sheets dir                 load the selected theme’s baked particles from this directory, with point lights',
      `  --element ${elementIds}`,
      '  --mix a~b@t                  a style between two themes (mixThemes): --mix neon~toon@0.5, t from 0 (a) to 1 (b)',
      '  --theme-seed n               generated style number n (themeFrom(n, THEMES)), as a game makes it',
      '  --element-seed n             generated element number n (elementFrom(n)); only an elemental effect takes one',
      '  --bg dark|mid|light',
      '  --seed n  --intensity n  --rotation radians  --squash n (0.45 is a side view of ground layers)',
      '  --reduced                    the reduced-motion version',
      '  --scene                      over a test picture handed over as the scene image, so warps run',
      '  --hdr n                      through the canvas host\'s light path at strength n, 0 to 2 (1 is the look it was tuned',
    '                               for): light gathered in a half-float buffer, bloomed and rolled off. Default: theme.hdr or 0',
    '  --overlay                    a multiply or screen blend as on a see-through canvas over the page (the overlay',
      '                               host), where it is approximate; default: exact, as an engine draws it',
      '  --param name=value           one declared parameter (a number in its range, min or max); repeatable',
      '  --params a=1,b=2             the same, comma separated',
      '  --from s  --to s             frames spread evenly over that window of seconds',
      '  --extent units               frame the picture on this half-size instead of the effect\'s extent',
      '  --style json                 restyle it as a game can: any option every effect takes (Styling in core/types.ts),',
      '                               with theme given by id. Example: --style \'{"colors":["#ff2d95","#7a00ff"],"speed":0.5}\'',
      '                               Colour stops, variant lists, blend, floor, a clip box or circle and every part',
      '                               option are JSON. A picture and a callback are not, so these cannot be given here:',
      '                               the game\'s own pictures (an image in shapes, a part\'s picture sprite, a clip mask),',
      '                               sounds callbacks, follow and onEnd.',
      '  --options file.json          the same as --style, read from a JSON file',
      '  --takes n                    takes 1 to n by number (Styling.vary) side by side at one moment, framed on extentMax:',
      '                               look for any that does not look right. One take over time: --style \'{"vary":7}\'',
      '  --at s  --amount a           with --takes: the moment (default 0.3 of a burst\'s run, or a loop once running),',
      '                               and how far each parameter may move, 0 to 1 (default 1, anywhere in its range;',
      '                               a game\'s vary: 7 alone is 0.5)',
      '  --text string                the play\'s text option (a damage number, a word; default +25): --text 1234567, --text 暴击',
      '  --frames n  --cell px        default 8 frames of 320 px; the matrix 12 frames, cell from the extent',
      '  --out file.png  --software',
    ].join('\n'));
  }
  if (!existsSync(join(ROOT, fileOfEffect(effect)))) stop(`No file ${fileOfEffect(effect)} for effect "${effect}".`);
  const { default: def } = await import(`../${fileOfEffect(effect)}`);
  const { describeEffect } = await import('../core/index.ts');
  const { THEMES } = await import('../themes/index.ts');
  const { previewThemes } = await import('./stage/themes.ts');
  const { ELEMENTS } = await import('../elements/index.ts');
  const { span } = await import('./lib/behave.mjs');
  const summary = describeEffect(def, THEMES[0]);
  const meta = { elemental: def.elemental === true, ground: summary.layers.some((l) => l.ground), warps: summary.warps > 0 };

  const num = (name, fallback, ok, what) => {
    if (args[name] === undefined) return fallback;
    const n = Number(args[name]);
    if (args[name] === true || args[name].trim() === '' || !Number.isFinite(n) || !ok(n)) stop(`--${name} needs ${what}, got "${args[name]}".`);
    return n;
  };
  const oneOf = (name, fallback, allowed) => {
    const value = args[name] ?? fallback;
    if (value !== undefined && !allowed.includes(value)) stop(`--${name} must be one of ${allowed.join(', ')}, got "${value}".`);
    return value;
  };
  const theme = oneOf('theme', 'neon', previewThemes.map((t) => t.id));
  const element = oneOf('element', undefined, ELEMENTS.map((e) => e.id));
  // A style or element made as a game makes one (core/mix.ts). The stage takes a theme by id, so a made one rides in
  // the play's style as the object itself, as a game passes it: theme for one play, and element beside it.
  const mixing = await import('../core/mix.ts');
  for (const flag of ['mix', 'theme-seed', 'element-seed', 'elements']) if (args[flag] === true) stop(`--${flag} needs a value; --help shows one.`);
  if (args.mix !== undefined && args['theme-seed'] !== undefined) stop('--mix and --theme-seed each make the style: give one.');
  for (const flag of ['mix', 'theme-seed']) if (args[flag] !== undefined && args.theme !== undefined) stop(`--${flag} makes the style: it cannot be combined with --theme.`);
  if (args['element-seed'] !== undefined && args.element !== undefined) stop('--element-seed makes the element: it cannot be combined with --element.');
  for (const flag of ['mix', 'theme-seed', 'element-seed']) if (args[flag] !== undefined && args.matrix !== undefined) stop(`--${flag} draws one look: it cannot be combined with --matrix.`);
  if (args.elements !== undefined && args.matrix === undefined) stop('--elements picks the element rows of --matrix.');
  let madeTheme;
  if (args.mix !== undefined) {
    const m = /^([\w-]+)~([\w-]+)(?:@([\d.]+))?$/.exec(String(args.mix));
    const a = m && previewThemes.find((t) => t.id === m[1]);
    const b = m && previewThemes.find((t) => t.id === m[2]);
    const t = m?.[3] === undefined ? 0.5 : Number(m[3]);
    if (!a || !b || !(t >= 0 && t <= 1)) stop(`--mix needs two theme ids and a point between them from 0 to 1, as neon~toon@0.5 (themes: ${previewThemes.map((x) => x.id).join(', ')}), got "${args.mix}".`);
    madeTheme = mixing.mixThemes(a, b, t);
  }
  const themeSeed = num('theme-seed', undefined, () => true, 'a number');
  if (themeSeed !== undefined) madeTheme = mixing.themeFrom(themeSeed, THEMES);
  const elementSeed = num('element-seed', undefined, () => true, 'a number');
  const madeElement = elementSeed === undefined ? undefined : mixing.elementFrom(elementSeed);
  let elementRows = ELEMENTS.slice(0, 3).map((e) => e.id);
  if (args.elements !== undefined) {
    const asked = String(args.elements) === 'all' ? ELEMENTS.map((e) => e.id) : String(args.elements).split(',').map((s) => s.trim()).filter(Boolean);
    const unknown = asked.filter((id) => !ELEMENTS.some((e) => e.id === id));
    if (asked.length === 0 || unknown.length > 0) stop(`--elements takes element ids, comma separated, or all (elements: ${ELEMENTS.map((e) => e.id).join(', ')}), got "${args.elements}".`);
    elementRows = asked;
  }
  const r2 = (n) => Number(n.toFixed(2));
  const lookNotes = [];
  if (madeTheme) lookNotes.push(`Style ${madeTheme.id} "${madeTheme.title}": ${madeTheme.edge > 0.2 ? 'soft' : 'flat'} (edge ${r2(madeTheme.edge)}, solid ${r2(madeTheme.solid ?? 0)}), outline ${r2(madeTheme.outline)}, glow ${r2(madeTheme.glow)}, ${madeTheme.fps > 0 ? `${madeTheme.fps} pictures a second` : 'smooth'}, art pixels ${madeTheme.pixel}.`);
  if (madeElement) lookNotes.push(`Element ${madeElement.id} "${madeElement.title}": lift ${r2(madeElement.lift)}, jitter ${r2(madeElement.jitter)}.${def.elemental === true ? '' : ` ${effect} is not elemental: an element changes nothing in it.`}`);
  const bg = oneOf('bg', 'dark', ['dark', 'mid', 'light']);
  const seed = num('seed', 1, () => true, 'a number');
  const intensity = num('intensity', 1, (n) => n > 0, 'a number above 0');
  const rotation = num('rotation', 0, () => true, 'a number of radians');
  const squash = num('squash', 1, (n) => n > 0, 'a number above 0');
  const extent = num('extent', undefined, (n) => n > 0, 'a half-size in units above 0');
  if (args.sheets === true || (args.sheets && args.matrix)) stop('--sheets needs a directory and a single theme, not a matrix.');
  if (args.param === true) stop('--param needs name=value, for example --param radius=max.');
  if (args.text === true) stop('--text needs the text, for example --text 1234567.');
  const text = args.text === undefined ? undefined : String(args.text);
  if (args.out === true) stop('--out needs a file name.');
  let params = {};
  try {
    params = readParams([...allValues(argv, 'param'), ...(typeof args.params === 'string' ? args.params.split(',').filter(Boolean) : [])], def.params);
  } catch (error) {
    stop(error instanceof Error ? error.message : String(error));
  }
  let style;
  if (args.options === true) stop('--options needs the path of a JSON file holding the style.');
  if (args.options !== undefined && args.style !== undefined) stop('--options and --style each give the style: give one.');
  if (args.options !== undefined) {
    try {
      args.style = readFileSync(String(args.options), 'utf8');
    } catch {
      stop(`--options: cannot read ${args.options}.`);
    }
  }
  if (args.style !== undefined) {
    try {
      style = JSON.parse(String(args.style));
    } catch {
      stop('--style needs JSON, for example --style \'{"colors":"#ff2d95","scale":1.5}\'.');
    }
    if (typeof style !== 'object' || style === null || Array.isArray(style)) stop('--style needs a JSON object.');
    if (madeTheme && style.theme !== undefined) stop('--style names a theme and --mix or --theme-seed makes one: give one.');
  }
  const asked = style;
  if (madeTheme || madeElement) style = { ...(style ?? {}), ...(madeTheme ? { theme: madeTheme } : {}), ...(madeElement ? { element: madeElement } : {}) };
  const selected = typeof style?.theme === 'object' ? style.theme : previewThemes.find(t => t.id === (style?.theme ?? theme));
  const hdr = num('hdr', args.matrix ? 0 : selected?.hdr ?? 0, (n) => n >= 0 && n <= 2, 'a number from 0 to 2');
  if (args.sheets && !selected?.sheets) stop('--sheets needs a theme that names sheets, such as --theme cinematic.');
  // Only fetch extra matter for layers this play uses. A theme may remap a slot to its own preset.
  const extras = args.sheets && (describeEffect(def, selected, { params, reduced: args.reduced === true }).sheetSlots ?? [])
    .map(slot => [slot, slot]);
  const sheets = args.sheets && { directory: args.sheets, theme: { ...selected, sheets: { ...Object.fromEntries(extras), ...selected.sheets } } };
  const names = { themeName: madeTheme?.id, elementName: madeElement?.id, style: asked, sheets };

  const takes = num('takes', undefined, (n) => Number.isInteger(n) && n >= 1 && n <= 64, 'a whole number of takes from 1 to 64');
  if (takes !== undefined) {
    for (const flag of ['matrix', 'from', 'to', 'frames', 'scene']) if (args[flag] !== undefined) stop(`--takes draws one moment of each take: it cannot be combined with --${flag}. Pick the moment with --at.`);
  } else for (const flag of ['at', 'amount']) if (args[flag] !== undefined) stop(`--${flag} goes with --takes n.`);
  const amount = num('amount', 1, (n) => n >= 0 && n <= 1, 'a number from 0 to 1');

  const defaultFrames = args.matrix ? 12 : 8;
  const defaultCell = args.matrix ? Math.min(320, Math.max(192, Math.round((extent ?? def.extent) * 2.16 * 24))) : takes !== undefined ? 240 : 320;
  const frames = num('frames', defaultFrames, (n) => Number.isInteger(n) && n >= 1 && n <= 64, 'a whole number from 1 to 64');
  const cell = num('cell', defaultCell, (n) => Number.isInteger(n) && n >= 32 && n <= 1024, 'a whole number of pixels from 32 to 1024');

  const run = span(def);
  const cyclic = Number.isFinite(run.stopAt);
  // The sheet follows the play as styled. tools/stage/stage.ts times its own sheets from the effect as declared, so
  // a speed, a delay or a hold (in --style, or in a variant it names) gets times worked out here instead.
  const { resolveStyle } = await import('../core/resolve.ts');
  const st = resolveStyle(def, [style], () => {});
  const played = styledRun(def, run, { speed: st.speed, delay: st.delay, hold: Number(style?.hold) });
  const styledTimes = played.start !== 0 || played.total !== run.total || played.stopAt !== run.stopAt;
  // As styled, the line under this one gives the times, so this one only says what the effect declares.
  console.log(styledTimes
    ? `${effect}: ${def.timing}, ${cyclic ? 'period ' : ''}${def.duration} s as declared.`
    : cyclic
      ? `${effect}: ${def.timing}, period ${def.duration} s. The sheet calls stop() at ${run.stopAt.toFixed(2)} s and runs to ${run.total.toFixed(2)} s.`
      : `${effect}: ${def.timing}, ${def.duration} s. The sheet runs to ${run.total.toFixed(2)} s.`);
  if (styledTimes) {
    const follows = args.from === undefined && args.to === undefined ? ': the sheet follows it' : '';
    console.log(`As styled (speed ${r2(st.speed)}, delay ${r2(st.delay)} s) it plays from ${played.start.toFixed(2)} s${cyclic ? `, is stopped at ${played.stopAt.toFixed(2)} s` : ''} and ends at ${played.total.toFixed(2)} s${follows}.`);
  }
  for (const line of lookNotes) console.log(line);
  if (text !== undefined && !(def.needs ?? []).includes('text')) console.log(`${effect} draws no text: --text changes nothing in it.`);

  let times;
  let from;
  let to;
  if (args.from !== undefined || args.to !== undefined) {
    from = num('from', 0, (n) => n >= 0, 'a number of seconds, 0 or more');
    to = num('to', Number(played.total.toFixed(3)), (n) => n > 0, 'a number of seconds above 0');
    if (!(to > from)) stop(`--to (${to}) must be later than --from (${from}).`);
    if (args.scene === true) stop('--scene cannot be combined with --from/--to: tools/stage/stage.ts draws its scene picture only inside its own sheet, which picks its own times.');
    times = Array.from({ length: frames }, (_, i) => (frames === 1 ? from : from + ((to - from) * i) / (frames - 1)));
    if (!cyclic && to > played.total) console.log(`A ${def.timing} effect${styledTimes ? ', as styled,' : ''} ends at ${Number(played.total.toFixed(3))} s: frames after that should be empty.`);
  } else if (styledTimes && takes === undefined) times = timelineOf(played, frames);

  if (takes !== undefined) {
    // A take can reach anywhere in each range, so the cells are framed on the effect's largest reach.
    // By default a burst is caught early in its run, near its fullest, and a loop once it is running.
    const at = num('at', Number(Math.min(played.total, cyclic ? played.stopAt : played.start + (played.total - played.start) * 0.3).toFixed(3)), (n) => n >= 0, 'a number of seconds, 0 or more');
    const reach = extent ?? def.extentMax ?? def.extent;
    const base = { effect, params, intensity, rotation, squash, extent: reach, theme, element, bg, seed, reduced: args.reduced === true, ...(text !== undefined ? { text } : {}), ...(args.overlay === true ? { overlay: true } : {}), ...(hdr || args.hdr !== undefined ? { hdr } : {}), ...(sheets ? { sheets: true } : {}) };
    const list = Array.from({ length: takes }, (_, i) => ({
      ...base, style: { ...(style ?? {}), vary: { seed: i + 1, amount } }, label: `take ${i + 1}`,
    }));
    const title = labelOf({ ...base, ...(style !== undefined ? { style } : {}) }, `takes 1-${takes} (vary amount ${amount}) at ${at} s`);
    const out = args.out ?? defaultOut(effect, {
      theme, element, bg, seed, reduced: args.reduced === true, scene: false, intensity, rotation, squash, params, extent,
      style, takes, amount, at, frames: defaultFrames, cell, defaultFrames, defaultCell, text, overlay: args.overlay === true, hdr, ...names,
    });
    const file = await renderSheet(list, { cell, software: args.software === true, out, sheets, grid: { time: at, columns: Math.min(takes, 6), title } });
    if (Object.keys(params).length > 0) console.log(`Given by name, ${Object.keys(params).join(', ')} stay${Object.keys(params).length > 1 ? '' : 's'} the same in every take.`);
    console.log(file);
    console.log(lookOf(file));
    process.exit(0);
  }

  const one = { effect, params, intensity, rotation, squash, ...(extent !== undefined ? { extent } : {}), ...(style !== undefined ? { style } : {}), ...(text !== undefined ? { text } : {}), ...(args.overlay === true ? { overlay: true } : {}), ...(hdr || args.hdr !== undefined ? { hdr } : {}), ...(sheets ? { sheets: true } : {}) };
  let variants = args.matrix
    ? matrix(effect, meta, THEMES, elementRows).map((row) => ({ ...one, ...row }))
    : [{ ...one, theme, element, bg, seed, reduced: args.reduced === true, scene: args.scene === true }];
  if (times && variants.some((v) => v.scene)) {
    variants = variants.filter((v) => !v.scene);
    console.log(`The scene-image rows are left out: they cannot be drawn at chosen times. Render them with --matrix alone${from === undefined ? ' and no speed, delay or hold' : ''}.`);
  }
  if (times || extent !== undefined || style !== undefined || text !== undefined || hdr > 0) variants = variants.map((v) => ({ ...v, label: labelOf(v, from !== undefined ? `window ${from}-${to} s` : '') }));

  const out = args.out ?? defaultOut(effect, {
    matrix: args.matrix === true, theme, element, bg, seed, reduced: args.reduced === true, scene: args.scene === true,
    intensity, rotation, squash, params, extent, style, from, to, frames, cell, defaultFrames, defaultCell, text, overlay: args.overlay === true, hdr, ...names,
    elementRows: args.elements !== undefined ? String(args.elements).replace(/,/g, '+') : undefined,
  });
  const file = await renderSheet(variants, { frames, cell, software: args.software === true, out, times, sheets });
  if (times) console.log(`Frame times (s): ${times.map((t) => t.toFixed(3)).join(' ')}`);
  if (Object.keys(params).length > 0 && extent === undefined && def.extentMax > def.extent) console.log(`Framed on the extent ${def.extent}; with parameters moved this effect may reach ${def.extentMax}: add --extent ${def.extentMax} before judging whether it is cut off.`);
  console.log(file);
  console.log(lookOf(file));
}
