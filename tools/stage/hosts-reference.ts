// Runs in headless Chrome for tools/hosts-check.mjs. Two jobs:
//   render:  the reference drawing, hosts/canvas.ts (the WebGL2 canvas host) over the plain background, for an effect
//            at a time, seed and screen position, so the checker can screenshot it beside the same moment in a game;
//            and `script`, the same for chains, groups, live restyles, follow(), floors and clip areas;
//   images:  arithmetic on screenshots the checker passes in as PNG base64: differences, effect footprints, the
//            marker's position, the draw-order share, and the contact sheets.
import { createVfx } from '../../core/player.ts';
import type { Vfx } from '../../core/player.ts';
import type { Handle } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { mountCanvas } from '../../hosts/canvas.ts';
import type { CanvasHost } from '../../hosts/canvas.ts';
import { createCanvas2dBridge } from '../../hosts/canvas2d.ts';
import type { Canvas2dBridge } from '../../hosts/canvas2d.ts';
import { cameraMatrix, screenViewProj, transformFrame } from '../../hosts/overlay.ts';
import type { Camera2d } from '../../hosts/overlay.ts';
import { createGl2Renderer } from '../../render/gl2/renderer.ts';
import type { Gl2Renderer } from '../../render/gl2/renderer.ts';
import { THEMES } from '../../themes/index.ts';
import { PLAIN_BG } from './hosts-proof.ts';
import { Script } from './hosts-script.ts';
import type { Action, ScriptResult } from './hosts-script.ts';

export interface RefSpec {
  effect: string;
  theme: string;
  seed: number;
  text: string;
  x: number;
  y: number;
  unit: number;
  groundSquash: number;
  reduced: boolean;
  /** Seconds after the effect starts. */
  t: number;
  /** Cyclic effects: when stop() is called. */
  stopAt: number;
  width: number;
  height: number;
}

const box = document.createElement('div');
box.style.cssText = `position:absolute;left:0;top:0;background:${PLAIN_BG};`;
const canvas = document.createElement('canvas');
canvas.style.cssText = 'display:block;';
box.appendChild(canvas);
document.body.appendChild(box);
const hosts = new Map<string, CanvasHost>();

/** The reference host for a theme and player options, sized to the view; its player is cleared and its script ended. */
function hostFor(s: Pick<RefSpec, 'theme' | 'unit' | 'groundSquash' | 'reduced' | 'width' | 'height'>): CanvasHost {
  const theme = THEMES.find((t) => t.id === s.theme);
  if (!theme) throw new Error(`Unknown theme: ${s.theme}`);
  box.style.width = `${s.width}px`;
  box.style.height = `${s.height}px`;
  canvas.style.width = `${s.width}px`;
  canvas.style.height = `${s.height}px`;
  const key = `${s.theme}|${s.unit}|${s.groundSquash}|${s.reduced}`;
  let host = hosts.get(key);
  if (!host) {
    host = mountCanvas(canvas, {
      theme, effects: EFFECTS, unit: s.unit, groundSquash: s.groundSquash, reducedMotion: s.reduced, seed: 7, flashSafe: true,
      // This page compares pictures: no warm-up of the whole library's programs in each context.
      warm: false,
    });
    hosts.set(key, host);
  }
  host.resize(s.width, s.height, Math.min(2, devicePixelRatio || 1));
  host.vfx.clear();
  scripted = null;
  return host;
}

/** A fresh start on the reference clock. Time only moves forward between renders, exactly as in the games' proof
 * mode, so the flash limiter's history from an earlier render has always expired. */
function freshBase(vfx: Vfx): number {
  const base = Math.ceil(vfx.time) + 50;
  vfx.setTime(base);
  return base;
}

function render(s: RefSpec): { x: number; y: number; width: number; height: number } {
  const def = EFFECTS.find((e) => e.id === s.effect);
  if (!def) throw new Error(`Unknown effect: ${s.effect}`);
  const host = hostFor(s);
  const vfx = host.vfx;
  const base = freshBase(vfx);
  const h: Handle = vfx.play(def, { x: s.x, y: s.y, seed: s.seed, text: s.text, rotation: 0 });
  if (s.t > s.stopAt) {
    vfx.setTime(base + s.stopAt);
    h.stop();
  }
  vfx.setTime(base + s.t);
  host.render();
  const r = canvas.getBoundingClientRect();
  return { x: r.left, y: r.top, width: r.width, height: r.height };
}

// ---------------------------------------------------------------- scripts: chains, groups, restyles, follow, floor, clip

export interface ScriptSpec extends Pick<RefSpec, 'theme' | 'unit' | 'groundSquash' | 'reduced' | 'width' | 'height'> {
  actions: Action[];
  /** Go on with the script the last call began, instead of starting a new one. */
  more?: boolean;
}

let scripted: { script: Script; host: CanvasHost } | null = null;

/** Run a script (tools/stage/hosts-script.ts) in the reference host, in screen pixels, and draw the result. */
function script(s: ScriptSpec): { x: number; y: number; width: number; height: number; result: ScriptResult } {
  let run = s.more ? scripted : null;
  if (!run) {
    const host = hostFor(s);
    run = { script: new Script(host.vfx, freshBase(host.vfx)), host };
    scripted = run;
  }
  const result = run.script.run(s.actions);
  run.host.render();
  const r = canvas.getBoundingClientRect();
  return { x: r.left, y: r.top, width: r.width, height: r.height, result };
}

// ---------------------------------------------------------------- the camera, two ways

/**
 * The Canvas 2D bridge has no camera, so hosts/overlay.ts moves the frame instead (transformFrame). The overlay puts
 * the camera in the projection. Both must draw the same picture: this draws one effect both ways with the same WebGL2
 * renderer and compares the two drawing buffers, which isolates transformFrame from everything else.
 */
interface CameraSpec extends Omit<RefSpec, 'x' | 'y'> {
  /** The camera, in the overlay's convention (Phaser's). */
  camera: Camera2d;
  /** Where on the screen the effect's origin lands. */
  sx: number;
  sy: number;
}

const eqCanvas = document.createElement('canvas');
let eq: { gl: WebGL2RenderingContext; renderer: Gl2Renderer; bridge: Canvas2dBridge } | null = null;
const flatA = document.createElement('canvas');
const flatB = document.createElement('canvas');

type Stats = { mad: number; over16: number; max: number; footprint: number };
/** Per-pixel difference of two RGBA buffers of the same size; the footprint is where `a` is not transparent. */
function diffOf(a: ArrayLike<number>, b: ArrayLike<number>): Stats {
  let sum = 0;
  let over = 0;
  let max = 0;
  let seen = 0;
  for (let i = 0; i < a.length; i += 4) {
    let worst = 0;
    for (let c = 0; c < 4; c += 1) {
      const d = Math.abs((a[i + c] ?? 0) - (b[i + c] ?? 0));
      sum += d;
      if (d > worst) worst = d;
    }
    if (worst > 16) over += 1;
    if (worst > max) max = worst;
    if ((a[i + 3] ?? 0) > 8) seen += 1;
  }
  const n = a.length / 4;
  return { mad: sum / (n * 4), over16: over / n, max, footprint: seen / n };
}

function context2d(c: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
const eqPlayers = new Map<string, Vfx>();

/**
 * `frame`: transformFrame against the camera in the projection. `bridge`: hosts/canvas2d.ts drawing inside a context
 * transform holding the same camera, against the projection picture copied into a 2D canvas the same way.
 */
function cameraTwoWays(s: CameraSpec): { frame: Stats; bridge: Stats } {
  const theme = THEMES.find((t) => t.id === s.theme);
  const def = EFFECTS.find((e) => e.id === s.effect);
  if (!theme || !def) throw new Error(`Unknown theme or effect: ${s.theme} ${s.effect}`);
  if (!eq) {
    const gl = eqCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('no WebGL2');
    eq = { gl, renderer: createGl2Renderer(gl), bridge: createCanvas2dBridge() };
  }
  const { gl, renderer, bridge } = eq;
  eqCanvas.width = s.width;
  eqCanvas.height = s.height;
  const key = `${s.theme}|${s.unit}|${s.groundSquash}|${s.reduced}`;
  let vfx = eqPlayers.get(key);
  if (!vfx) {
    vfx = createVfx({ theme, effects: EFFECTS, unit: s.unit, groundSquash: s.groundSquash, reducedMotion: s.reduced, seed: 7, flashSafe: true, yDown: true });
    eqPlayers.set(key, vfx);
  }
  // The world point the camera puts at (sx, sy).
  const m = cameraMatrix(s.camera, s.width, s.height, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
  const det = m.a * m.d - m.b * m.c;
  const px = s.sx - m.e;
  const py = s.sy - m.f;
  const wx = (m.d * px - m.c * py) / det;
  const wy = (-m.b * px + m.a * py) / det;
  vfx.clear();
  const base = Math.ceil(vfx.time) + 50;
  vfx.setTime(base);
  const h = vfx.play(def, { x: wx, y: wy, seed: s.seed, text: s.text, rotation: 0 });
  if (s.t > s.stopAt) {
    vfx.setTime(base + s.stopAt);
    h.stop();
  }
  vfx.setTime(base + s.t);
  const draw = (viewProj: Float32Array, moved: boolean): Uint8Array => {
    const frame = vfx.frame();
    if (moved) transformFrame(frame, m);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, s.width, s.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    renderer.draw(frame, { viewProj, width: s.width, height: s.height, pixelRatio: 1 });
    const out = new Uint8Array(s.width * s.height * 4);
    gl.readPixels(0, 0, s.width, s.height, gl.RGBA, gl.UNSIGNED_BYTE, out);
    return out;
  };
  const inProjection = draw(screenViewProj(m, s.width, s.height), false);
  const a = context2d(flatA, s.width, s.height);
  a.drawImage(eqCanvas, 0, 0);
  const inFrame = draw(screenViewProj({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, s.width, s.height), true);
  const b = context2d(flatB, s.width, s.height);
  b.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
  bridge.draw(b, vfx);
  const pa = a.getImageData(0, 0, s.width, s.height).data;
  const pb = b.getImageData(0, 0, s.width, s.height).data;
  return { frame: diffOf(inProjection, inFrame), bridge: diffOf(pa, pb) };
}

// ---------------------------------------------------------------- images

async function decode(b64: string): Promise<ImageData> {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, c.width, c.height);
}

const toCanvas = (img: ImageData): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  c.getContext('2d')?.putImageData(img, 0, 0);
  return c;
};

/** Largest channel difference at pixel i. */
const delta = (a: ImageData, b: ImageData, i: number): number =>
  Math.max(Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0)), Math.abs((a.data[i + 1] ?? 0) - (b.data[i + 1] ?? 0)), Math.abs((a.data[i + 2] ?? 0) - (b.data[i + 2] ?? 0)));

export interface DiffStats {
  /** Mean absolute difference per channel (r, g, b), 0..255, over the whole view. */
  mad: [number, number, number];
  /** Share of pixels where any channel differs by more than 16. */
  over16: number;
  /** Largest channel difference anywhere. */
  max: number;
  /** Pixels the effect changed in the reference (differs from the plain background by more than 16). */
  footprint: number;
  width: number;
  height: number;
}

const SHEET_SCALE = 4;
const stored = new Map<string, { ref: HTMLCanvasElement; eng: HTMLCanvasElement; diff: HTMLCanvasElement; caption: string }>();

const small = (src: HTMLCanvasElement): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(src.width / SHEET_SCALE));
  c.height = Math.max(1, Math.round(src.height / SHEET_SCALE));
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, c.width, c.height);
  }
  return c;
};

/** Compare a game screenshot with the reference screenshot of the same moment; keep small copies for the sheet. */
async function compare(o: { ref: string; eng: string; key?: string; label?: string }): Promise<DiffStats> {
  const a = await decode(o.ref);
  const b = await decode(o.eng);
  if (a.width !== b.width || a.height !== b.height) throw new Error(`size mismatch ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  const bg = [0x11, 0x13, 0x1b];
  const out = new ImageData(a.width, a.height);
  const sum = [0, 0, 0];
  let over = 0;
  let max = 0;
  let footprint = 0;
  const n = a.width * a.height;
  for (let p = 0; p < n; p += 1) {
    const i = p * 4;
    let big = false;
    let fp = false;
    for (let c = 0; c < 3; c += 1) {
      const d = Math.abs((a.data[i + c] ?? 0) - (b.data[i + c] ?? 0));
      sum[c] = (sum[c] ?? 0) + d;
      if (d > 16) big = true;
      if (d > max) max = d;
      if (Math.abs((a.data[i + c] ?? 0) - (bg[c] ?? 0)) > 16) fp = true;
      out.data[i + c] = Math.min(255, d * 8);
    }
    out.data[i + 3] = 255;
    if (big) over += 1;
    if (fp) footprint += 1;
  }
  const mad: [number, number, number] = [(sum[0] ?? 0) / n, (sum[1] ?? 0) / n, (sum[2] ?? 0) / n];
  const caption = `${o.label ?? ''} mad ${Math.max(...mad).toFixed(2)} >16 ${((over / n) * 100).toFixed(2)}%`;
  if (o.key) stored.set(o.key, { ref: small(toCanvas(a)), eng: small(toCanvas(b)), diff: small(toCanvas(out)), caption });
  return { mad, over16: over / n, max, footprint: footprint / n, width: a.width, height: a.height };
}

/** Are two screenshots the same, pixel for pixel? */
async function same(o: { a: string; b: string }): Promise<{ identical: boolean; differing: number; max: number; width: number; height: number }> {
  const a = await decode(o.a);
  const b = await decode(o.b);
  if (a.width !== b.width || a.height !== b.height) return { identical: false, differing: -1, max: 255, width: b.width, height: b.height };
  let differing = 0;
  let max = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const d = delta(a, b, i);
    if (d > 0) differing += 1;
    if (d > max) max = d;
  }
  return { identical: differing === 0, differing, max, width: a.width, height: a.height };
}

export interface Footprint { count: number; cx: number; cy: number; minX: number; maxX: number; minY: number; maxY: number }

const emptyFootprint = (): Footprint => ({ count: 0, cx: NaN, cy: NaN, minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });

/**
 * Where the effect is (pixels that differ between a shot with it and the same shot without it) and where the
 * magenta marker is (in the shot without it). Positions in screenshot pixels.
 */
async function measure(o: { with: string; without: string; threshold?: number }): Promise<{ effect: Footprint; marker: Footprint }> {
  const a = await decode(o.with);
  const b = await decode(o.without);
  const t = o.threshold ?? 24;
  const effect = emptyFootprint();
  const marker = emptyFootprint();
  let ex = 0;
  let ey = 0;
  let mx = 0;
  let my = 0;
  const add = (f: Footprint, x: number, y: number): void => {
    f.count += 1;
    if (x < f.minX) f.minX = x;
    if (x > f.maxX) f.maxX = x;
    if (y < f.minY) f.minY = y;
    if (y > f.maxY) f.maxY = y;
  };
  for (let y = 0; y < a.height; y += 1) {
    for (let x = 0; x < a.width; x += 1) {
      const i = (y * a.width + x) * 4;
      if (delta(a, b, i) > t) {
        add(effect, x, y);
        ex += x;
        ey += y;
      }
      const r = b.data[i] ?? 0;
      const g = b.data[i + 1] ?? 0;
      const bl = b.data[i + 2] ?? 0;
      if (r > 200 && bl > 200 && g < 60) {
        add(marker, x, y);
        mx += x;
        my += y;
      }
    }
  }
  if (effect.count > 0) { effect.cx = ex / effect.count + 0.5; effect.cy = ey / effect.count + 0.5; }
  if (marker.count > 0) { marker.cx = mx / marker.count + 0.5; marker.cy = my / marker.count + 0.5; }
  return { effect, marker };
}

/**
 * Draw-order check. `sprites`: the game with a big crate, no effect; `noBlock`: the same with the crate hidden;
 * `both`: crate and effect; `plain`: the effect over the plain background. Of the pixels that are crate and strongly
 * effect, the share where `both` differs from `sprites`: about 1 when the effect is drawn above the crate, about 0
 * when the crate hides it.
 */
async function above(o: { sprites: string; noBlock: string; both: string; plain: string }): Promise<{ share: number; pixels: number }> {
  const s = await decode(o.sprites);
  const nb = await decode(o.noBlock);
  const c = await decode(o.both);
  const p = await decode(o.plain);
  const bg = [0x11, 0x13, 0x1b];
  let pixels = 0;
  let changed = 0;
  for (let i = 0; i < s.data.length; i += 4) {
    // The crate's own pixels: where the game looks different with the crate hidden.
    if (delta(s, nb, i) <= 30) continue;
    const strong = Math.max(Math.abs((p.data[i] ?? 0) - (bg[0] ?? 0)), Math.abs((p.data[i + 1] ?? 0) - (bg[1] ?? 0)), Math.abs((p.data[i + 2] ?? 0) - (bg[2] ?? 0))) > 64;
    if (!strong) continue;
    pixels += 1;
    if (delta(c, s, i) > 16) changed += 1;
  }
  return { share: pixels > 0 ? changed / pixels : 0, pixels };
}

/** Compose the stored comparisons into one sheet: a row per entry, `ref | game | diff x8` per moment. */
function sheet(o: { title: string; rows: { label: string; keys: string[] }[] }): string {
  const first = stored.values().next().value;
  const cw = first?.ref.width ?? 150;
  const ch = first?.ref.height ?? 100;
  const per = Math.max(1, ...o.rows.map((r) => r.keys.length));
  const labelW = 210;
  const capH = 14;
  const rowH = ch + capH + 4;
  const c = document.createElement('canvas');
  c.width = labelW + per * (cw * 3 + 8);
  c.height = 40 + o.rows.length * rowH;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#05060a';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#e6ebf5';
  ctx.font = '600 15px Consolas, monospace';
  ctx.fillText(o.title, 8, 18);
  ctx.font = '12px Consolas, monospace';
  ctx.fillStyle = '#9aa6bc';
  ctx.fillText('each moment: reference (hosts/canvas.ts) | in the game | difference x8', 8, 34);
  o.rows.forEach((row, r) => {
    const y = 40 + r * rowH;
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '12px Consolas, monospace';
    ctx.fillText(row.label, 8, y + ch / 2 + 4);
    row.keys.forEach((key, k) => {
      const s = stored.get(key);
      if (!s) return;
      const x = labelW + k * (cw * 3 + 8);
      ctx.drawImage(s.ref, x, y);
      ctx.drawImage(s.eng, x + cw, y);
      ctx.drawImage(s.diff, x + cw * 2, y);
      ctx.strokeStyle = 'rgba(128,128,128,0.4)';
      for (let j = 0; j < 3; j += 1) ctx.strokeRect(x + j * cw + 0.5, y + 0.5, cw - 1, ch - 1);
      ctx.fillStyle = '#9aa6bc';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(s.caption, x + 2, y + ch + 11);
    });
  });
  return c.toDataURL('image/png');
}

const api = {
  render,
  script,
  cameraTwoWays,
  compare,
  same,
  measure,
  above,
  sheet,
  clear: (): void => stored.clear(),
  effects: (): string[] => EFFECTS.map((e) => e.id),
};

declare global {
  interface Window { __ref: typeof api }
}
window.__ref = api;
