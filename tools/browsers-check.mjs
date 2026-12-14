#!/usr/bin/env node
// Do OpenVFX effects draw the same frames in different browsers and renderers on this machine?
//   node tools/browsers-check.mjs                        every installed effect x neon, toon, pixel x three moments
//   node tools/browsers-check.mjs slash.arc --themes toon one effect, one theme
//   options: --json <file>  write the full table (configurations, every frame, causes) as JSON
//            --configs chrome-gpu,edge-gpu,chrome-software,firefox   run only some configurations (the first is the reference)
// Exit code 0 when every configuration that could run passes, 1 when any fails, 2 on a usage error.
//
// Every effect is a pure function of (effect, options, seed, time), so the same frame can be asked of any browser.
// Each frame is read straight from the effect's own WebGL canvas (stage.ts `pixels`): the premultiplied RGBA the
// renderer produced, before any page or 2D-canvas compositing, so a difference is the renderer's and not this tool's.
// Configurations, all headless, all compared with the first:
//   chrome-gpu       Chrome on the GPU (ANGLE over Direct3D 11 on Windows): the reference
//   edge-gpu         Edge on the GPU
//   chrome-software  Chrome with SwiftShader, the CPU renderer CI machines without a GPU have
//   firefox          Firefox, driven over WebDriver BiDi by the playwright-core already installed; skipped when no
//                    Firefox is on the machine. Nothing is ever installed by this tool.
// What it proves, honestly: Chrome and Edge are the same engine (Chromium, with the same ANGLE, the same shader
// translator and the same V8), so their agreement says almost nothing about other engines; it only shows the two
// builds and their versions agree. Chrome software against Chrome GPU tests the GPU and its driver, still inside
// Chromium. Only the Firefox row compares a different engine, and on Windows Firefox also draws WebGL through its
// own copy of ANGLE over Direct3D 11. Safari/WebKit is not covered here.
//
// Moments, measured once in the reference (coverage per 1/60 s frame over the mid grey) and then asked of every
// configuration at exactly the same times: a one-shot effect at early (first frame at least a tenth as covered as
// its peak), busiest (peak coverage) and late (last frame at least a tenth as covered, and at least 3 frames after
// the peak); an effect that runs until stopped at two moments while running (early and busiest, before stop()) and
// one halfway through its ending. An effect that bursts (nothing visible two frames before its peak) has no early
// moment to show, so its second moment is 'after peak', a third of the way from the peak towards late (or towards
// stop()). Moments that fall on the same frame are compared once.
//
// Pass and fail. Each frame is compared over all four channels; per frame: mean absolute difference (0 to 255),
// largest single-channel difference (0 to 255) and the share of pixels where some channel differs by more than 16.
//   GPU against GPU (Edge): the same engine on the same GPU and driver should produce the same bytes. Allowed: no
//     channel off by more than 2 (the last bits of 8-bit rounding, should two ANGLE builds order the same float
//     operations differently) and a frame mean under 0.05. Anything more is a real difference, not noise.
//   Software, and another engine (SwiftShader, Firefox): the same GL semantics computed by different hardware or a
//     different shader translator. sin, exp, pow and divisions are approximated differently, so soft edges
//     (smoothstep, falloffs, glows) move by a few levels, and a pixel sitting exactly on a hard threshold (pixel-art
//     steps, outlines) may flip all the way, so the largest single difference is not bounded. Allowed: a frame mean
//     under 0.5 (an edge band a few levels off across a fifth of the frame comes to about 0.4) and at most 0.25% of
//     pixels (1 in 400: isolated threshold flips, not a shape) off by more than 16. A difference you can see as a
//     shape, a colour or a missing part fails, and is pictured and traced to the draw item that causes it.
//   Text in another engine (Firefox): a text layer's glyphs are drawn by the browser's own font engine, not by the
//     renderer, and two font engines never agree on a glyph's edge pixels. A frame that breaks the rule above only
//     through its text still passes when everything else in it keeps the rule and each text is the same text in the
//     same place: the box it covers within 2 pixels on every side, and the amount drawn (the sum of its alpha)
//     within 15%. It is listed as 'text', with the numbers. Chrome in software has Chrome's font engine: no allowance.
// Pictures (reference | configuration | difference x8, over the dark background) go to .preview/browsers/<config>/.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { firefox } from 'playwright-core';
import { findBrowser, openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const OUT = join(ROOT, '.preview', 'browsers');
const RULES = {
  gpu: { name: 'GPU vs GPU, same engine', maxChannel: 2, maxMean: 0.05, maxOver16: 0 },
  near: { name: 'software or another engine', maxChannel: 255, maxMean: 0.5, maxOver16: 0.0025 },
};
/** Text drawn by another browser's font engine: how far its box (pixels a side) and its ink (share) may differ. */
const TEXT = { box: 2, ink: 0.15 };
const isText = (what) => /^text /.test(String(what));
const CONFIGS = [
  { id: 'chrome-gpu', label: 'Chrome, GPU (reference)', engine: 'chromium', software: false, rule: null },
  { id: 'edge-gpu', label: 'Edge, GPU', engine: 'chromium', prefer: 'edge', software: false, rule: 'gpu' },
  { id: 'chrome-software', label: 'Chrome, software (SwiftShader)', engine: 'chromium', software: true, rule: 'near' },
  { id: 'firefox', label: 'Firefox', engine: 'firefox', rule: 'near' },
];
const DARK = [17, 19, 27];
// Software GL prints a performance notice whenever a WebGL canvas is read back: that is this tool reading its own
// canvases, not the renderer, so it is listed but does not fail (as in tools/compare3.mjs).
const READBACK = /GPU stall due to ReadPixels/;

const args = parseArgs(process.argv.slice(2));
if (args.json === true) {
  console.error('Usage: --json <file>');
  process.exit(2);
}
const installed = installedEffects();
const ids = args._.length > 0 ? args._ : installed.map((e) => e.id);
const unknown = ids.filter((id) => !installed.some((e) => e.id === id));
if (unknown.length > 0) {
  console.error(`Not in effects/index.ts (run node tools/registry.mjs after adding an effect): ${unknown.join(', ')}`);
  process.exit(2);
}
const themes = String(args.themes ?? 'neon,toon,pixel').split(',');
const wanted = String(args.configs ?? CONFIGS.map((c) => c.id).join(',')).split(',');
const configs = CONFIGS.filter((c) => wanted.includes(c.id));
if (configs[0]?.id !== 'chrome-gpu') {
  console.error('The first configuration must be chrome-gpu, the reference.');
  process.exit(2);
}

/** The installed effects, from the generated list every tool imports. */
function installedEffects() {
  const text = readFileSync(join(ROOT, 'effects', 'index.ts'), 'utf8');
  return [...text.matchAll(/^import \w+ from '\.\/([\w-]+)\/([\w-]+)\.ts';$/gm)].map((m) => ({ id: `${m[1]}.${m[2]}`, file: `effects/${m[1]}/${m[2]}.ts` }));
}

/** A Firefox already on the machine: a normal install, or the build playwright keeps in its browser folder. */
function findFirefox() {
  const plain = [
    process.env.OPENVFX_FIREFOX,
    'C:/Program Files/Mozilla Firefox/firefox.exe',
    'C:/Program Files (x86)/Mozilla Firefox/firefox.exe',
    '/usr/bin/firefox',
    '/Applications/Firefox.app/Contents/MacOS/firefox',
  ].filter(Boolean);
  const hit = plain.find((p) => existsSync(p));
  if (hit) return { path: hit, source: 'installed Firefox' };
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH
    || (process.platform === 'win32' ? join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright')
      : process.platform === 'darwin' ? join(homedir(), 'Library', 'Caches', 'ms-playwright') : join(homedir(), '.cache', 'ms-playwright'));
  if (!existsSync(cache)) return null;
  const builds = readdirSync(cache).filter((d) => /^firefox-\d+$/.test(d)).sort((a, b) => Number(b.slice(8)) - Number(a.slice(8)));
  for (const dir of builds) {
    for (const exe of ['firefox/firefox.exe', 'firefox/firefox', 'firefox/Nightly.app/Contents/MacOS/firefox']) {
      const path = join(cache, dir, exe);
      if (existsSync(path)) return { path, source: `playwright's Firefox build (${dir})` };
    }
  }
  return null;
}

/** Open one configuration headless with the stage loaded. Returns null with a reason when it is not on this machine. */
async function open(config, script) {
  if (config.engine === 'firefox') {
    const found = findFirefox();
    if (!found) return { missing: 'no Firefox on this machine (nothing is installed by this tool)' };
    // channel moz-*: playwright drives Firefox over WebDriver BiDi, which any recent Firefox speaks. Playwright's own
    // protocol needs the exact build this playwright-core expects.
    const browser = await firefox.launch({ executablePath: found.path, channel: 'moz-firefox', headless: true, timeout: 60000 });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const problems = [];
    page.on('pageerror', (error) => problems.push(String(error)));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await page.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111"></body>');
    await page.addScriptTag({ content: script });
    return { page, problems, close: () => browser.close(), browser, executable: found.source };
  }
  let executable;
  try {
    executable = basename(findBrowser(config.prefer));
  } catch {
    return { missing: `no ${config.prefer === 'edge' ? 'Edge' : 'Chrome or Edge'} on this machine` };
  }
  if (config.prefer !== 'edge' && /edge/i.test(executable)) return { missing: 'Chrome is not installed (findBrowser picked Edge)' };
  const opened = await openPage({ script, software: config.software, prefer: config.prefer });
  return { ...opened, browser: opened.page.context().browser(), executable };
}

/** Moments to compare, from the reference's coverage per frame. Ascending, as the stage needs them. */
function pickMoments(timing, m, stopAt, total) {
  const cyclic = timing === 'loop' || timing === 'sustained' || timing === 'reactive';
  const tOf = (f) => Math.min(total - 0.004, 0.004 + f * m.dt);
  const frames = m.coverage.map((_, f) => f).filter((f) => !cyclic || tOf(f) < stopAt);
  const last = frames[frames.length - 1];
  const cov = (f) => m.coverage[f] ?? 0;
  const busy = frames.reduce((a, f) => (cov(f) > cov(a) ? f : a), frames[0]);
  const peak = cov(busy);
  const out = [];
  if (peak <= 0) {
    // Nothing measurable over the mid grey: fall back to fixed shares of the run.
    if (cyclic) out.push(['early', stopAt * 0.25], ['busiest', stopAt * 0.75]);
    else out.push(['early', total * 0.15], ['busiest', total * 0.5], ['late', total * 0.85]);
  } else {
    const seen = frames.filter((f) => cov(f) >= 0.1 * peak);
    let late = null;
    if (!cyclic) {
      late = seen[seen.length - 1];
      if (late < busy + 3) late = Math.min(last, busy + Math.max(3, Math.round((last - busy) / 2)));
    }
    let early = seen[0];
    let name = 'early';
    if (early > busy - 2) {
      // A burst: nothing is visible well before the peak, so the second moment is taken after it instead.
      const end = late ?? last;
      early = Math.min(end, busy + Math.max(1, Math.round((end - busy) / 3)));
      name = 'after peak';
    }
    out.push([name, tOf(early)], ['busiest', tOf(busy)]);
    if (late !== null) out.push(['late', tOf(late)]);
  }
  if (cyclic) out.push(['after stop', stopAt + 0.5 * (total - stopAt)]);
  const sorted = out.map(([moment, t]) => ({ moment, t: Number(t.toFixed(4)) })).sort((a, b) => a.t - b.t);
  return sorted.filter((mo, i) => i === 0 || mo.t !== sorted[i - 1].t);
}

/** Per frame: mean absolute difference over all channels, largest channel difference, share of pixels off by > 16. */
function diff(a, b) {
  let sum = 0;
  let max = 0;
  let over16 = 0;
  let differ = 0;
  let drawn = 0;
  for (let p = 0; p < a.length; p += 4) {
    let m = 0;
    for (let c = 0; c < 4; c += 1) {
      const d = Math.abs(a[p + c] - b[p + c]);
      sum += d;
      if (d > m) m = d;
    }
    if (m > max) max = m;
    if (m > 16) over16 += 1;
    if (m > 0) differ += 1;
    if (a[p + 3] > 0) drawn += 1;
  }
  const px = a.length / 4;
  return { mean: sum / a.length, max, over16: over16 / px, differ: differ / px, drawn: drawn / px };
}

/** Where one draw item's pixels lie and how much it draws: the box of alpha above zero, and the sum of alpha. */
function inkOf(px, w) {
  const box = { x0: Infinity, y0: Infinity, x1: -1, y1: -1, ink: 0 };
  for (let p = 0; p * 4 < px.length; p += 1) {
    const a = px[p * 4 + 3];
    if (a === 0) continue;
    const x = p % w; const y = (p - x) / w;
    box.x0 = Math.min(box.x0, x); box.y0 = Math.min(box.y0, y); box.x1 = Math.max(box.x1, x); box.y1 = Math.max(box.y1, y);
    box.ink += a;
  }
  return box;
}

/** How one text item differs between two engines: the furthest its box moved on any side, and its ink apart. */
function textApart(a, b, w) {
  const p = inkOf(a, w); const q = inkOf(b, w);
  if (p.ink === 0 || q.ink === 0) return { box: Infinity, ink: 1 };
  return { box: Math.max(Math.abs(p.x0 - q.x0), Math.abs(p.y0 - q.y0), Math.abs(p.x1 - q.x1), Math.abs(p.y1 - q.y1)), ink: +(Math.abs(p.ink - q.ink) / Math.max(p.ink, q.ink)).toFixed(4) };
}

/**
 * A frame that breaks the rule only through its text: the two engines drew the same items, everything but the text
 * keeps the rule between them, and each text is in the same place with the same amount drawn. Returns what to
 * print, or null when the frame fails for another reason.
 */
function onlyText(tr, rule) {
  const r = RULES[rule];
  const texts = tr.items.filter((x) => isText(x.what));
  const rest = tr.items.filter((x) => !isText(x.what));
  if (!tr.sameItems || texts.length === 0) return null;
  const sum = (k) => rest.reduce((n, x) => n + x[k], 0);
  if (sum('mean') > r.maxMean || sum('over16Pct') / 100 > r.maxOver16) return null;
  if (texts.some((x) => x.text.box > TEXT.box || x.text.ink > TEXT.ink)) return null;
  return texts.map((x) => `${x.what}: box within ${x.text.box} px, ink within ${(x.text.ink * 100).toFixed(1)}%`).join('; ');
}

function judge(rule, d) {
  const r = RULES[rule];
  return d.max <= r.maxChannel && d.mean <= r.maxMean && d.over16 <= r.maxOver16;
}

function writePng(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const chunk = (type, data) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc32(body));
    return Buffer.concat([head, body, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  return file;
}

/** reference | configuration | difference x8, each premultiplied frame laid over the dark background. */
function picture(file, w, h, a, b) {
  const gap = 4;
  const W = w * 3 + gap * 2;
  const rgb = new Uint8Array(W * h * 3).fill(64);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = (y * w + x) * 4;
      let m = 0;
      for (let c = 0; c < 4; c += 1) m = Math.max(m, Math.abs(a[p + c] - b[p + c]));
      for (let c = 0; c < 3; c += 1) {
        rgb[(y * W + x) * 3 + c] = Math.min(255, a[p + c] + Math.round((DARK[c] * (255 - a[p + 3])) / 255));
        rgb[(y * W + x + w + gap) * 3 + c] = Math.min(255, b[p + c] + Math.round((DARK[c] * (255 - b[p + 3])) / 255));
      }
      const o = (y * W + x + 2 * (w + gap)) * 3;
      const v = Math.min(255, m * 8);
      rgb[o] = v;
      rgb[o + 1] = m > 16 ? 0 : v;
      rgb[o + 2] = m > 16 ? 0 : v;
    }
  }
  return writePng(file, W, h, rgb);
}

const decode = (frame) => new Uint8Array(Buffer.from(frame.rgba, 'base64'));
const cellOf = (extent) => Math.min(384, Math.max(128, Math.round(extent * 2.16 * 24)));
const pixelsIn = (page, v, times, cell, only = -1) => page.evaluate(([vv, tt, c, o]) => window.__stage.pixels(vv, tt, c, o), [v, times, cell, only]);

/** Which draw item of one frame carries the difference: each item drawn alone in both configurations. */
async function trace(ref, other, job, mo) {
  const first = await pixelsIn(ref.page, job.variant, [mo.t], job.cell, 0);
  const items = first.frames[0].items;
  const out = [];
  for (let k = 0; k < items.length; k += 1) {
    const a = k === 0 ? first : await pixelsIn(ref.page, job.variant, [mo.t], job.cell, k);
    const b = await pixelsIn(other.page, job.variant, [mo.t], job.cell, k);
    const pa = decode(a.frames[0]); const pb = decode(b.frames[0]);
    const d = diff(pa, pb);
    out.push({
      item: k, what: items[k], otherWhat: b.frames[0].items[k] ?? '(missing)', mean: +d.mean.toFixed(4), max: d.max, over16Pct: +(d.over16 * 100).toFixed(3),
      ...(isText(items[k]) ? { text: textApart(pa, pb, a.width) } : {}),
    });
  }
  return { items: out, sameItems: JSON.stringify(items) === JSON.stringify((await pixelsIn(other.page, job.variant, [mo.t], job.cell, 0)).frames[0].items) };
}

mkdirSync(OUT, { recursive: true });
// Pictures from an earlier run would read as this run's: each configuration's folder starts empty.
for (const c of configs) rmSync(join(OUT, c.id), { recursive: true, force: true });
const files = installed.filter((e) => ids.includes(e.id)).map((e) => e.file);
const script = await bundle('tools/stage/stage.ts', { only: files });

const started = Date.now();
const ref = await open(configs[0], script);
if (ref.missing) {
  console.error(`The reference cannot run: ${ref.missing}.`);
  process.exit(1);
}
const results = [];
const frameRows = [];
let failed = false;
try {
  const meta = new Map((await ref.page.evaluate(() => window.__stage.effects())).map((e) => [e.id, e]));
  const describe = async (o) => ({
    executable: o.executable,
    version: o.browser?.version() ?? '?',
    userAgent: await o.page.evaluate(() => navigator.userAgent),
    renderer: await o.page.evaluate(() => window.__stage.gpu()),
  });
  // The plan and the reference frames, measured once.
  const jobs = [];
  for (const id of ids) {
    const e = meta.get(id);
    for (const theme of themes) {
      const variant = { effect: id, theme, bg: 'mid' };
      const cell = cellOf(e.extent);
      const { stopAt, total } = await pixelsIn(ref.page, variant, [], cell);
      const m = await ref.page.evaluate(([v, c]) => window.__stage.measure(v, c, 60), [variant, cell]);
      const moments = pickMoments(e.timing, m, stopAt, total);
      const got = await pixelsIn(ref.page, variant, moments.map((mo) => mo.t), cell);
      jobs.push({ id, theme, variant, cell, moments, width: got.width, height: got.height, frames: got.frames.map(decode) });
    }
  }
  const refInfo = await describe(ref);
  results.push({ id: configs[0].id, label: configs[0].label, ...refInfo, reference: true, frames: jobs.reduce((n, j) => n + j.frames.length, 0) });
  console.log(`reference ${configs[0].label}: ${refInfo.version}, ${refInfo.renderer} (${jobs.length} effect x theme runs, ${((Date.now() - started) / 1000).toFixed(1)} s)`);
  if (/swiftshader/i.test(refInfo.renderer)) console.log('WARNING: the reference is not drawing on a GPU (OPENVFX_SOFTWARE set, or no usable GPU).');

  for (const config of configs.slice(1)) {
    const t0 = Date.now();
    let other;
    try {
      other = await open(config, script);
    } catch (error) {
      failed = true;
      results.push({ id: config.id, label: config.label, error: String(error instanceof Error ? error.message : error).split('\n')[0], pass: false });
      console.log(`${config.label}: could not start: ${results.at(-1).error}`);
      continue;
    }
    if (other.missing) {
      results.push({ id: config.id, label: config.label, skipped: other.missing });
      console.log(`${config.label}: skipped, ${other.missing}`);
      continue;
    }
    try {
      const info = await describe(other);
      if (config.rule === 'gpu' && /swiftshader/i.test(info.renderer)) console.log(`WARNING: ${config.label} is not drawing on a GPU.`);
      const rows = [];
      for (const job of jobs) {
        const got = await pixelsIn(other.page, job.variant, job.moments.map((mo) => mo.t), job.cell);
        if (got.width !== job.width || got.height !== job.height) throw new Error(`${job.id} ${job.theme}: frame size ${got.width}x${got.height}, reference ${job.width}x${job.height}`);
        job.moments.forEach((mo, i) => {
          const d = diff(job.frames[i], decode(got.frames[i]));
          const row = {
            config: config.id, effect: job.id, theme: job.theme, moment: mo.moment, t: mo.t, size: `${job.width}x${job.height}`,
            mean: +d.mean.toFixed(4), max: d.max, over16Pct: +(d.over16 * 100).toFixed(3), differPct: +(d.differ * 100).toFixed(2), drawnPct: +(d.drawn * 100).toFixed(1),
            ok: judge(config.rule, d), job, i, pixels: got.frames[i],
          };
          rows.push(row);
        });
      }
      const worst = rows.reduce((a, r) => (r.mean > a.mean || (r.mean === a.mean && r.max > a.max) ? r : a), rows[0]);
      const bad = rows.filter((r) => !r.ok);
      // Picture the worst frame always, and every failing frame; trace the cause of each failure to a draw item.
      const show = [...new Set([worst, ...bad])].slice(0, 24);
      for (const r of show) {
        r.picture = picture(join(OUT, config.id, `${r.effect}.${r.theme}.${r.moment.replace(' ', '-')}.png`), r.job.width, r.job.height, r.job.frames[r.i], decode(r.pixels));
        if (!r.ok || r.mean > 0) r.trace = await trace(ref, other, r.job, r.job.moments[r.i]);
        // Another engine draws glyphs with its own font engine: a frame that fails only there is judged as text.
        const text = !r.ok && config.rule === 'near' && config.engine !== 'chromium' ? onlyText(r.trace, config.rule) : null;
        if (text !== null) { r.ok = true; r.textOnly = text; }
      }
      const failing = rows.filter((r) => !r.ok);
      const problems = [...new Set(other.problems)];
      const notices = problems.filter((p) => READBACK.test(p));
      const real = problems.filter((p) => !READBACK.test(p));
      const pass = failing.length === 0 && real.length === 0;
      if (!pass) failed = true;
      const mean = rows.reduce((n, r) => n + r.mean, 0) / rows.length;
      results.push({
        id: config.id, label: config.label, ...info, rule: RULES[config.rule], pass,
        frames: rows.length, identical: rows.filter((r) => r.max === 0).length, failing: failing.length, textOnly: bad.length - failing.length,
        meanAbs: +mean.toFixed(4), maxChannel: Math.max(...rows.map((r) => r.max)), worstMean: worst.mean,
        worstOver16Pct: Math.max(...rows.map((r) => r.over16Pct)),
        worst: { effect: worst.effect, theme: worst.theme, moment: worst.moment, t: worst.t, mean: worst.mean, max: worst.max, over16Pct: worst.over16Pct, picture: worst.picture },
        problems: real, readbackNotices: notices.length, seconds: +((Date.now() - t0) / 1000).toFixed(1),
      });
      for (const r of rows) {
        const { job, i, pixels, ...keep } = r;
        if (keep.picture) keep.picture = keep.picture.slice(ROOT.length + 1).replaceAll('\\', '/');
        frameRows.push(keep);
      }
      console.log(`${config.label}: ${info.version}, ${info.renderer}: ${rows.length} frames, ${failing.length} failing${bad.length > failing.length ? `, ${bad.length - failing.length} differing only in how the browser draws text` : ''} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } finally {
      await other.close();
    }
  }
} finally {
  await ref.close();
}

const rel = (p) => (p ? p.slice(ROOT.length + 1).replaceAll('\\', '/') : p);
console.log('');
console.table(results.map((r) => ({
  configuration: r.id, version: r.version ?? '', frames: r.frames ?? 0, identical: r.identical ?? '', meanAbs: r.meanAbs ?? '', maxChannel: r.maxChannel ?? '',
  worstFrame: r.worst ? `${r.worst.effect} ${r.worst.theme} ${r.worst.moment} t=${r.worst.t} mean=${r.worst.mean} max=${r.worst.max} >16=${r.worst.over16Pct}%` : '',
  result: r.reference ? 'reference' : r.skipped ? `skipped: ${r.skipped}` : r.error ? `error: ${r.error}` : r.pass ? 'pass' : 'FAIL',
})));
for (const r of results) {
  if (r.reference || r.skipped || r.error) continue;
  console.log(`${r.id}: ${r.executable}, ${r.userAgent}\n  renderer: ${r.renderer}\n  rule (${r.rule.name}): every frame max <= ${r.rule.maxChannel}, mean <= ${r.rule.maxMean}, >16 <= ${(r.rule.maxOver16 * 100).toFixed(2)}%`);
  if (r.problems.length > 0) console.log(`  console problems: ${r.problems.slice(0, 5).join(' | ').slice(0, 600)}`);
}
console.log(`reference chrome-gpu: ${results[0].executable}, ${results[0].userAgent}\n  renderer: ${results[0].renderer}`);
const shown = frameRows.filter((r) => r.picture);
for (const r of shown) {
  const tr = r.trace;
  console.log(`${r.textOnly ? 'text ' : r.ok ? 'worst' : 'FAIL '} ${r.config} ${r.effect} ${r.theme} ${r.moment} t=${r.t}: mean ${r.mean}, max ${r.max}, >16 ${r.over16Pct}%, differing ${r.differPct}% -> ${r.picture}`);
  if (tr) {
    const top = [...tr.items].sort((a, b) => b.mean - a.mean).slice(0, 3).filter((x) => x.mean > 0);
    if (r.textOnly) console.log(`      passes as text drawn by the browser's own font engine: ${r.textOnly}; everything else keeps the rule`);
    console.log(`      draw items ${tr.sameItems ? 'identical in both' : 'DIFFER between the two'}; largest: ${top.map((x) => `#${x.item} ${x.what}: mean ${x.mean} max ${x.max} >16 ${x.over16Pct}%`).join('; ') || 'none differs alone'}`);
  }
}
if (args.json) {
  const file = resolve(String(args.json));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({
    tool: 'tools/browsers-check.mjs', date: new Date().toISOString(), effects: ids, themes, rules: RULES,
    configurations: results.map((r) => ({ ...r, worst: r.worst ? { ...r.worst, picture: rel(r.worst.picture) } : undefined })),
    frames: frameRows,
  }, null, 2)}\n`);
  console.log(`JSON: ${file.startsWith(ROOT) ? rel(file) : basename(file)}`);
}
console.log(failed ? 'Result: FAIL' : 'Result: pass');
process.exit(failed ? 1 : 0);
