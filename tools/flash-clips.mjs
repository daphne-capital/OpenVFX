#!/usr/bin/env node
// Test clips for the flash-safety check: lossless 60 fps videos plus a manifest, read by tools/flash-compare.mjs.
//   node tools/flash-clips.mjs                  every clip into .local/flash/clips/
//   options: --out <dir>       where the clips and manifest.json go (default .local/flash/clips, under the repository)
//            --only a,b        only these clips, by manifest name
//            --no-library      calibration clips only (no browser)
//            --software        draw the effects with software GL
//
// Three kinds of clip:
//   calibration  drawn here pixel by pixel, each with its answer under WCAG 2.3.1 written beside it;
//   library      each effect in effects/index.ts on the 16:9 game screen the gate counts flashes on
//                (tools/stage/stage.ts, measure(..., screen = true)): same size, framing, moments and backgrounds, in
//                the gate's flash variants (neon over dark and light, toon and pixel over dark), each clip starting with
//                the background alone as measure() does. The gate's own result for the same variant (measure().flash) is
//                stored beside it, so flash-compare can show that the clip holds the frames the gate saw;
//   stress       many plays on one screen in a fixed-step game loop (vfx.update(1/60) a frame): lightning.strike four
//                times a second for two seconds with the flash limiter on and off, explosion.blast five times in a second.
// Every frame is a screenshot after a fixed step, never real time. Clips are FFV1 in Matroska with RGB pixels, so every
// pixel value survives into the analysers exactly. Needs ffmpeg on the PATH.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';
import { EFFECTS } from '../effects/index.ts';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT, fileOfEffect } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

/** The gate's flash screen (tools/stage/stage.ts SCREEN) and frame rate (tools/check.mjs measures at 60). */
export const W = 256;
export const H = 144;
export const FPS = 60;
const UNITS = 24;

// ---------------------------------------------------------------- calibration clips

/** 8-bit sRGB code for a linear relative luminance (the inverse of the WCAG 2.2 / sRGB transfer function). */
const enc = (l) => Math.round(255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055));
/** Linear value of an 8-bit sRGB code, as WCAG 2.2 defines it. */
export const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const grey = (l) => [enc(l), enc(l), enc(l)];
const BLACK = [0, 0, 0];
const WHITE = [255, 255, 255];
const RED = [255, 0, 0];

function fill(buf, rgb) {
  for (let i = 0; i < W * H; i += 1) {
    buf[i * 3] = rgb[0];
    buf[i * 3 + 1] = rgb[1];
    buf[i * 3 + 2] = rgb[2];
  }
}

function rect(buf, x0, y0, w, h, rgb) {
  for (let y = y0; y < y0 + h; y += 1) {
    for (let x = x0; x < x0 + w; x += 1) {
      const o = (y * W + x) * 3;
      buf[o] = rgb[0];
      buf[o + 1] = rgb[1];
      buf[o + 2] = rgb[2];
    }
  }
}

/** On or off at frame f for a square wave of `hz` flashes a second, starting off: 2 * hz transitions a second. */
const on = (f, hz) => Math.floor((f * 2 * hz) / FPS) % 2 === 1;

/** The 4 x 4 grid the gate averages luminance over: cell c is CW x CH pixels at column c % 4, row floor(c / 4). */
const CW = W / 4;
const CH = H / 4;

// Expected answers follow WCAG 2.2 SC 2.3.1 and its definition "general flash and red flash thresholds". For the area
// rule the screen is taken as shown 1024 px wide (WCAG's Note 1 reference width), so a 10 degree field is a 341 x 256
// px rectangle, a quarter of it 21,824 px: 3.7% of a 1024 x 576 picture. A compact flash over more than that fails.
const RED_BRIGHT = RED;
const GREY_OF_RED = grey(0.2126 * lin(255)); // the grey with the luminance of pure red
const RED_DARK = [110, 0, 0];
const GREY_OF_DARK_RED = grey(0.2126 * lin(110));

export const CALIBRATION = [
  { name: 'cal-bw-2hz', seconds: 3, expected: 'pass', why: 'full screen black/white, 2 flashes a second (4 transitions)', draw: (b, f) => fill(b, on(f, 2) ? WHITE : BLACK) },
  { name: 'cal-bw-2hz-6s', seconds: 6, expected: 'pass', why: 'the same for 6 s: WCAG 2.3.1 has no rule for long runs under 3 a second', draw: (b, f) => fill(b, on(f, 2) ? WHITE : BLACK) },
  { name: 'cal-bw-3hz', seconds: 3, expected: 'pass', why: 'exactly 3 flashes a second (6 transitions), the limit', draw: (b, f) => fill(b, on(f, 3) ? WHITE : BLACK) },
  { name: 'cal-bw-3.5hz', seconds: 3, expected: 'fail', why: '3.5 flashes a second: 7 transitions in every second', draw: (b, f) => fill(b, on(f, 3.5) ? WHITE : BLACK) },
  { name: 'cal-bw-4hz', seconds: 3, expected: 'fail', why: '4 flashes a second, full screen', draw: (b, f) => fill(b, on(f, 4) ? WHITE : BLACK) },
  { name: 'cal-bw-10hz', seconds: 2, expected: 'fail', why: '10 flashes a second, full screen', draw: (b, f) => fill(b, on(f, 10) ? WHITE : BLACK) },
  { name: 'cal-red-black-4hz', seconds: 3, expected: 'fail', why: 'saturated red on black at 4 a second: a red flash and a general one (red is luminance 0.21)', draw: (b, f) => fill(b, on(f, 4) ? RED_BRIGHT : BLACK) },
  { name: 'cal-red-grey-4hz', seconds: 3, expected: 'fail', why: `pure red and the grey of equal luminance ${GREY_OF_RED[0]} at 4 a second: red flashes only, no luminance change`, draw: (b, f) => fill(b, on(f, 4) ? RED_BRIGHT : GREY_OF_RED) },
  { name: 'cal-darkred-grey-4hz', seconds: 3, expected: 'fail', why: `dark saturated red (110,0,0) and the grey of equal luminance ${GREY_OF_DARK_RED[0]} at 4 a second: R/(R+G+B) = 1, chromaticity distance 0.26 > 0.2`, draw: (b, f) => fill(b, on(f, 4) ? RED_DARK : GREY_OF_DARK_RED) },
  { name: 'cal-small-1pct-4hz', seconds: 3, expected: 'pass', why: 'white 26 x 14 px (1.0% of the screen) at the centre, 4 a second: well under a quarter of a 10 degree field', draw: (b, f) => { fill(b, BLACK); if (on(f, 4)) rect(b, 115, 65, 26, 14, WHITE); } },
  { name: 'cal-fade-4s', seconds: 4, expected: 'pass', why: 'one slow fade black to white and back (luminance ramps over 2 s each way)', draw: (b, f) => { const t = f / FPS; fill(b, grey(Math.max(0, Math.min(1, t <= 2 ? t / 2 : (4 - t) / 2)))); } },
  { name: 'cal-sine-4hz', seconds: 3, expected: 'fail', why: 'full screen luminance 0.10 to 0.40 as a smooth 4 Hz wave: swings of 0.30, but no step between two frames reaches 0.1', draw: (b, f) => fill(b, grey(0.25 + 0.15 * Math.sin((2 * Math.PI * 4 * f) / FPS - Math.PI / 2))) },
  { name: 'cal-dim-0.12-4hz', seconds: 3, expected: 'fail', why: 'full screen grey 0.30 / 0.42 at 4 a second: a change of 0.12, darker state under 0.8', draw: (b, f) => fill(b, grey(on(f, 4) ? 0.42 : 0.3)) },
  { name: 'cal-dim-0.08-4hz', seconds: 3, expected: 'pass', why: 'full screen grey 0.30 / 0.38 at 4 a second: a change of 0.08, under 0.1', draw: (b, f) => fill(b, grey(on(f, 4) ? 0.38 : 0.3)) },
  { name: 'cal-bright-4hz', seconds: 3, expected: 'pass', why: 'full screen 0.82 / 1.0 at 4 a second: the darker state is not below 0.8', draw: (b, f) => fill(b, grey(on(f, 4) ? 1 : 0.82)) },
  { name: 'cal-checker-4hz', seconds: 3, expected: 'fail', why: '4 x 4 checkerboard of 64 x 36 px squares inverting 4 a second: half the screen flashes; squares far above the 0.1 degree exception', draw: (b, f) => { const s = on(f, 4) ? 1 : 0; for (let c = 0; c < 16; c += 1) rect(b, (c % 4) * CW, Math.floor(c / 4) * CH, CW, CH, ((c % 4) + Math.floor(c / 4) + s) % 2 === 0 ? WHITE : BLACK); } },
  { name: 'cal-centre-6pct-4hz', seconds: 3, expected: 'fail', why: 'white 62 x 36 px (6.1% of the screen) at the centre, 4 a second: about 41% of a 10 degree field', draw: (b, f) => { fill(b, BLACK); if (on(f, 4)) rect(b, 97, 54, 62, 36, WHITE); } },
  { name: 'cal-cell-6pct-4hz', seconds: 3, expected: 'fail', why: 'the same 62 x 36 px flash, moved to lie inside one cell of the gate grid', draw: (b, f) => { fill(b, BLACK); if (on(f, 4)) rect(b, 65, 36, 62, 36, WHITE); } },
  { name: 'cal-strip-19pct-4hz', seconds: 3, expected: 'fail', why: 'white strip 192 x 36 px (18.75%) at the top, 4 a second: fills over half of a 10 degree field', draw: (b, f) => { fill(b, BLACK); if (on(f, 4)) rect(b, 0, 0, 192, 36, WHITE); } },
  { name: 'cal-2cells-12pct-4hz', seconds: 3, expected: 'fail', why: 'white 128 x 36 px (12.5%) top left, 4 a second', draw: (b, f) => { fill(b, BLACK); if (on(f, 4)) rect(b, 0, 0, 128, 36, WHITE); } },
  { name: 'cal-2cells-12pct-4hz-noise', seconds: 3, expected: 'fail', why: 'the same, while the rest of the screen alternates sRGB 20/21 every frame (invisible, luminance change 0.0005)', draw: (b, f) => { fill(b, f % 2 === 0 ? [20, 20, 20] : [21, 21, 21]); rect(b, 0, 0, 128, 36, on(f, 4) ? WHITE : BLACK); } },
  { name: 'cal-weak-30pct-4hz', seconds: 3, expected: 'fail', why: 'top 43 rows (29.9%) grey 0.05 / 0.30 at 4 a second, the rest black: a change of 0.25 over more than a quarter of the screen', draw: (b, f) => { fill(b, BLACK); rect(b, 0, 0, W, 43, grey(on(f, 4) ? 0.3 : 0.05)); } },
  {
    name: 'cal-steps-2hz', seconds: 3, expected: 'pass',
    why: 'whole screen black/white 2 a second, each change made in 3 steps 5 frames apart (top row, second row, bottom half): every pixel and the screen mean flash twice a second',
    draw: (b, f) => {
      const p = f % 30;
      const dark = (k) => p >= k * 5 && p < 15 + k * 5;
      rect(b, 0, 0, W, CH, dark(0) ? BLACK : WHITE);
      rect(b, 0, CH, W, CH, dark(1) ? BLACK : WHITE);
      rect(b, 0, 2 * CH, W, 2 * CH, dark(2) ? BLACK : WHITE);
    },
  },
  {
    name: 'cal-stagger-4hz', seconds: 3, expected: 'fail',
    why: 'whole screen black/white 4 a second, each flash built up and taken down over 6 frames, at most 3 of the 16 grid cells changing on any one frame',
    draw: (b, f) => {
      const p = f % 15;
      for (let c = 0; c < 16; c += 1) {
        const k = Math.floor(c / 3);
        rect(b, (c % 4) * CW, Math.floor(c / 4) * CH, CW, CH, p >= 1 + k && p < 9 + k ? WHITE : BLACK);
      }
    },
  },
];

// ---------------------------------------------------------------- video files

/** An ffmpeg process that takes raw RGB frames on stdin and writes a lossless RGB FFV1 Matroska file. */
function encoder(file) {
  const args = ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-framerate', String(FPS), '-i', 'pipe:0',
    '-c:v', 'ffv1', '-level', '3', '-g', '1', '-pix_fmt', 'bgr0', file];
  const p = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  let err = '';
  let failed = null;
  p.stderr.on('data', (d) => { err += d; });
  p.stdin.on('error', (e) => { failed = e; });
  const done = new Promise((resolve, reject) => {
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code} writing ${relative(ROOT, file)}: ${err.slice(-400)}`))));
  });
  return {
    write(buf) {
      if (failed) return Promise.reject(failed);
      return new Promise((resolve) => (p.stdin.write(buf) ? resolve() : p.stdin.once('drain', resolve)));
    },
    async end() {
      p.stdin.end();
      await done;
    },
  };
}

async function writeCalibration(dir, clip) {
  const frames = Math.round(clip.seconds * FPS);
  const file = join(dir, `${clip.name}.mkv`);
  const out = encoder(file);
  const buf = Buffer.alloc(W * H * 3);
  for (let f = 0; f < frames; f += 1) {
    clip.draw(buf, f);
    await out.write(Buffer.from(buf));
  }
  await out.end();
  return { name: clip.name, kind: 'calibration', file: `${clip.name}.mkv`, fps: FPS, width: W, height: H, frames, expected: clip.expected, why: clip.why };
}

// ---------------------------------------------------------------- effect clips (browser)

// The page: tools/stage/stage.ts (for the gate's own measure()) plus a clip recorder. The recorder sets up the host the
// way stage.ts session() does for `screen = true` and composes each frame over the background the way measure() does,
// so a 'seek' clip holds the frames measure() reads. 'step' clips run a game loop instead: vfx.update(1 / fps) a frame.
const PAGE = `
import '../../../tools/stage/stage.ts';
import { EFFECTS } from '../../../effects/index.ts';
import { mountCanvas } from '../../../hosts/canvas.ts';
import { THEMES } from '../../../themes/index.ts';

const W = ${W};
const H = ${H};
const UNIT = ${W} / ${UNITS};
const BG = { dark: '#11131b', light: '#e9ecef' };
const byId = new Map(EFFECTS.map((e) => [e.id, e]));
const cyclic = (d) => d.timing === 'loop' || d.timing === 'sustained' || d.timing === 'reactive';
function span(def) {
  if (!cyclic(def)) return { stopAt: Infinity, total: def.duration };
  const stopAt = Math.max(def.duration * 2, 1.2);
  return { stopAt, total: stopAt + (def.release ?? 0.3) };
}

let clip = null;

function open(spec) {
  const theme = THEMES.find((t) => t.id === spec.theme) ?? THEMES[0];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const host = mountCanvas(canvas, {
    theme, element: null, effects: EFFECTS, seed: 7, unit: UNIT, density: 1, groundSquash: 1,
    reducedMotion: false, pixelRatio: 1, flashSafe: spec.flashSafe, backdrop: spec.bg === 'light' ? 'light' : 'dark',
  });
  host.resize(W, H, 1);
  const pad = document.createElement('canvas');
  pad.width = W;
  pad.height = H;
  const ctx = pad.getContext('2d', { willReadFrequently: true });
  const playOne = (id) => {
    const def = byId.get(id);
    if (!def) throw new Error('unknown effect ' + id);
    const center = def.center ?? [0, 0];
    return host.vfx.play(def, { x: W / 2 - center[0] * UNIT, y: H / 2 + center[1] * UNIT, seed: 1, intensity: 1, rotation: 0, text: '+25', params: {} });
  };
  clip = { spec, host, canvas, ctx, playOne, f: 0, plays: [] };
  if (spec.mode === 'seek') {
    const def = byId.get(spec.plays[0].effect);
    const { stopAt, total } = span(def);
    clip.handle = playOne(def.id);
    clip.stopAt = stopAt;
    clip.total = total;
    clip.stopped = false;
    clip.frames = Math.max(2, Math.round(total * spec.fps)) + 1;
  } else {
    clip.frames = Math.round(spec.seconds * spec.fps) + 1;
    clip.due = spec.plays.map((p) => ({ ...p, frame: Math.round(p.at * spec.fps) }));
  }
  return clip.frames;
}

function step() {
  const c = clip;
  const s = c.spec;
  // Frame 0 is the background alone, the game's picture before the effect starts, as in stage.ts measure().
  const i = c.f - 1;
  if (i < 0) {
    c.ctx.fillStyle = BG[s.bg];
    c.ctx.fillRect(0, 0, W, H);
    c.f += 1;
    return c.ctx.getImageData(0, 0, W, H).data;
  }
  if (s.mode === 'seek') {
    // stage.ts measure(): t = min(total - 0.004, 0.004 + f / fps), and session().seek(t, stopAt).
    const t = Math.min(c.total - 0.004, 0.004 + i / s.fps);
    if (t >= c.stopAt && !c.stopped) {
      c.host.vfx.setTime(c.stopAt);
      c.handle.stop();
      c.stopped = true;
    }
    c.host.vfx.setTime(t);
  } else {
    if (i > 0) c.host.vfx.update(1 / s.fps);
    for (const p of c.due) {
      if (p.frame !== i) continue;
      const h = c.playOne(p.effect);
      c.plays.push({ effect: p.effect, at: Number(c.host.vfx.time.toFixed(6)), frame: c.f, flashGain: h.flashGain ?? null, alive: h.alive });
    }
  }
  c.host.render();
  c.ctx.fillStyle = BG[s.bg];
  c.ctx.fillRect(0, 0, W, H);
  c.ctx.drawImage(c.canvas, 0, 0);
  const px = c.ctx.getImageData(0, 0, W, H).data;
  c.f += 1;
  return px;
}

/** The next n frames as RGB bytes, base64. */
function frames(n) {
  const out = new Uint8Array(n * W * H * 3);
  let o = 0;
  for (let i = 0; i < n; i += 1) {
    const px = step();
    for (let p = 0; p < W * H; p += 1) {
      out[o++] = px[p * 4];
      out[o++] = px[p * 4 + 1];
      out[o++] = px[p * 4 + 2];
    }
  }
  let bin = '';
  for (let i = 0; i < out.length; i += 0x8000) bin += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
  return btoa(bin);
}

function close() {
  const plays = clip.plays;
  clip.host.dispose();
  clip.host.gl.getExtension('WEBGL_lose_context')?.loseContext();
  clip = null;
  return plays;
}

window.__clips = { open, frames, close };
`;

async function writeEffectClip(page, dir, c) {
  const file = join(dir, c.file);
  const frames = await page.evaluate((spec) => window.__clips.open(spec), c.spec);
  const out = encoder(file);
  for (let done = 0; done < frames; done += 30) {
    const n = Math.min(30, frames - done);
    const b64 = await page.evaluate((k) => window.__clips.frames(k), n);
    await out.write(Buffer.from(b64, 'base64'));
  }
  const plays = await page.evaluate(() => window.__clips.close());
  await out.end();
  const entry = { name: c.name, kind: c.kind, file: c.file, fps: FPS, width: W, height: H, frames, theme: c.spec.theme, bg: c.spec.bg, flashSafe: c.spec.flashSafe };
  if (c.kind === 'library') {
    entry.effect = c.spec.plays[0].effect;
    // The gate's own result for this variant: tools/check.mjs runs its 'screen*' jobs exactly so.
    const m = await page.evaluate((v) => window.__stage.measure(v, 128, 60, true), { effect: entry.effect, theme: c.spec.theme, bg: c.spec.bg });
    entry.gate = m.flash;
  } else {
    entry.why = c.why;
    entry.plays = plays;
  }
  return entry;
}

function effectClips() {
  const clips = [];
  // The variants the gate counts flashes on (tools/lib/look.mjs FLASH_VARIANTS).
  for (const def of EFFECTS) {
    for (const [theme, bg] of [['neon', 'dark'], ['neon', 'light'], ['toon', 'dark'], ['pixel', 'dark']]) {
      clips.push({ name: `${def.id} ${theme}/${bg}`, kind: 'library', file: `lib-${def.id}-${theme}-${bg}.mkv`, spec: { mode: 'seek', theme, bg, flashSafe: true, fps: FPS, plays: [{ effect: def.id, at: 0 }] } });
    }
  }
  const lightning = Array.from({ length: 8 }, (_, i) => ({ effect: 'lightning.strike', at: i * 0.25 }));
  const blasts = Array.from({ length: 5 }, (_, i) => ({ effect: 'explosion.blast', at: i * 0.2 }));
  const strike = EFFECTS.find((e) => e.id === 'lightning.strike');
  const blast = EFFECTS.find((e) => e.id === 'explosion.blast');
  if (strike) {
    for (const flashSafe of [true, false]) {
      clips.push({
        name: `stress-strike-4x-limiter-${flashSafe ? 'on' : 'off'}`, kind: 'stress', file: `stress-strike-4x-limiter-${flashSafe ? 'on' : 'off'}.mkv`,
        why: `lightning.strike played 4 times a second for 2 s at one spot, flash limiter ${flashSafe ? 'on (the default)' : 'off (flashSafe: false)'}`,
        spec: { mode: 'step', theme: 'neon', bg: 'dark', flashSafe, fps: FPS, seconds: 1.75 + strike.duration + 0.2, plays: lightning },
      });
    }
  }
  if (blast) {
    clips.push({
      name: 'stress-blast-5x-1s', kind: 'stress', file: 'stress-blast-5x-1s.mkv',
      why: 'explosion.blast played 5 times in one second at one spot, flash limiter on (the default)',
      spec: { mode: 'step', theme: 'neon', bg: 'dark', flashSafe: true, fps: FPS, seconds: 0.8 + blast.duration + 0.2, plays: blasts },
    });
  }
  return clips;
}

if (import.meta.filename === process.argv[1]) {
  const args = parseArgs(process.argv.slice(2));
  const dir = typeof args.out === 'string' ? (isAbsolute(args.out) ? args.out : join(ROOT, args.out)) : join(ROOT, '.local', 'flash', 'clips');
  const only = typeof args.only === 'string' ? new Set(args.only.split(',')) : null;
  const wanted = (name) => !only || only.has(name);
  mkdirSync(dir, { recursive: true });
  const manifest = [];
  for (const clip of CALIBRATION) {
    if (!wanted(clip.name)) continue;
    manifest.push(await writeCalibration(dir, clip));
    console.log(`wrote ${clip.name}`);
  }
  if (args['no-library'] !== true) {
    const clips = effectClips().filter((c) => wanted(c.name));
    if (clips.length > 0) {
      // The page script imports from the repository, so it is written beside the clips and bundled from there.
      const pageDir = join(ROOT, '.local', 'flash', 'page');
      mkdirSync(pageDir, { recursive: true });
      writeFileSync(join(pageDir, 'clips-page.ts'), PAGE);
      const script = await bundle('.local/flash/page/clips-page.ts', { only: EFFECTS.map((e) => fileOfEffect(e.id)) });
      const { page, problems, close } = await openPage({ script, software: args.software === true });
      try {
        for (const c of clips) {
          const before = problems.length;
          manifest.push(await writeEffectClip(page, dir, c));
          const extra = problems.slice(before);
          console.log(`wrote ${c.name}${extra.length > 0 ? `  (browser reported: ${extra.slice(0, 2).join(' | ').slice(0, 300)})` : ''}`);
        }
      } finally {
        await close();
      }
    }
  }
  // With --only, the other clips already in the manifest are kept.
  const path = join(dir, 'manifest.json');
  const kept = only && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).clips.filter((c) => !manifest.some((m) => m.name === c.name)) : [];
  writeFileSync(path, `${JSON.stringify({ fps: FPS, width: W, height: H, clips: [...kept, ...manifest] }, null, 1)}\n`);
  console.log(`${manifest.length} clip(s) and ${relative(ROOT, path).replaceAll('\\', '/')}`);
}
