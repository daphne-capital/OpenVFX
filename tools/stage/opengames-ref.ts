// Runs inside a proof game's page for tools/opengames-check.mjs. It is OpenVFX's own picture of an effect: a
// player and the plain WebGL2 renderer on a canvas of their own, no engine involved, fed the same options, seed,
// clock and camera matrix the engine host used. It also measures the difference from what the engine drew and
// lays out the contact sheets. Bundled from this repository's source, not from the copy inside the game.
import { createVfx } from '../../core/player.ts';
import type { PlayOptions, View } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { BINDINGS } from '../../events/bindings.ts';
import { createGl2Renderer, hasWarp } from '../../render/gl2/renderer.ts';
import type { Gl2Renderer } from '../../render/gl2/renderer.ts';
import { THEMES } from '../../themes/index.ts';

export interface RefJob {
  effect: string;
  theme: string;
  unit: number;
  seed: number;
  density: number;
  reducedMotion: boolean;
  yDown: boolean;
  sceneImage: boolean;
  play: PlayOptions;
  /** The host player's clock when the effect was played, then the game time of every later frame. */
  startTime: number;
  times: number[];
  viewProj: number[];
  width: number;
  height: number;
  dpr: number;
  /** 3D: the camera frame the engine host used. */
  view?: View;
  antialias?: boolean;
  /** 3D: the camera's projection and world matrices, for the three.js reference. */
  projection?: number[];
  world?: number[];
  /**
   * The engine's picture just before the effects were drawn (bottom row first, 0..1, HDR values kept): given to
   * warps exactly as the engine host gave them its own copy, so a bent scene is compared like for like.
   */
  before?: Float32Array;
}

interface Target { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; renderer: Gl2Renderer; scene: WebGLTexture | null }
const targets = new Map<string, Target>();

function target(antialias: boolean): Target {
  const key = antialias ? 'aa' : 'plain';
  const old = targets.get(key);
  if (old) return old;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias, preserveDrawingBuffer: true });
  if (!gl) throw new Error('reference: no WebGL2');
  const made = { canvas, gl, renderer: createGl2Renderer(gl), scene: gl.createTexture() };
  targets.set(key, made);
  return made;
}

/** A player at the moment the engine host showed: the same options, seed and clock steps. */
export function playerAt(job: RefJob): ReturnType<typeof createVfx> {
  const theme = THEMES.find((t) => t.id === job.theme);
  if (!theme) throw new Error(`reference: unknown theme ${job.theme}`);
  const vfx = createVfx({
    theme, effects: EFFECTS, events: BINDINGS, unit: job.unit, seed: job.seed, density: job.density,
    reducedMotion: job.reducedMotion, yDown: job.yDown, sceneImage: job.sceneImage,
  });
  // The same clock steps the engine host took, so every age, stop and stepped-theme frame lands identically.
  vfx.setTime(job.startTime);
  vfx.play(job.effect, job.play);
  for (const t of job.times) if (t > vfx.time) vfx.update(t - vfx.time);
  return vfx;
}

/** The effect alone over transparent black: premultiplied RGBA bytes, bottom row first (as readPixels gives). */
export function reference(job: RefJob): Uint8Array {
  const vfx = playerAt(job);
  const frame = vfx.frame(job.view);
  const t = target(job.antialias === true);
  const { canvas, gl, renderer } = t;
  if (canvas.width !== job.width || canvas.height !== job.height) {
    canvas.width = job.width;
    canvas.height = job.height;
  }
  let scene: WebGLTexture | null = null;
  if (job.sceneImage && job.before && hasWarp(frame)) {
    // Same format, size, orientation and filtering as the engine's copy of its scene target.
    gl.bindTexture(gl.TEXTURE_2D, t.scene);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, job.width, job.height, 0, gl.RGBA, gl.FLOAT, job.before);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    scene = t.scene;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, job.width, job.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  renderer.draw(frame, { viewProj: job.viewProj, width: job.width, height: job.height, pixelRatio: job.dpr, scene });
  const out = new Uint8Array(job.width * job.height * 4);
  gl.readPixels(0, 0, job.width, job.height, gl.RGBA, gl.UNSIGNED_BYTE, out);
  vfx.clear();
  return out;
}

export interface Diff {
  /** Mean absolute difference, 0..255, over the colour channels of the pixels the effect touches. */
  mad: number;
  /** Share of those pixels whose largest channel difference is over 16 of 255. */
  over16: number;
  max: number;
  /** Pixels the effect touches in either picture. */
  footprint: number;
  /** Brightest value the engine's target holds there; over 1 means headroom the bloom and tone mapping receive. */
  peak: number;
}

/** Linear 0..1 colour from an engine picture (float, or bytes / 255), bottom row first. */
export type Pixels = Float32Array;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Compare what the engine drew (`after`, over its own `before`) with the reference composited over that same
 * `before`. Both sides are clamped to 0..1 first, as an 8-bit screen would show them.
 */
export function compare(before: Pixels, after: Pixels, ref: Uint8Array, width: number, height: number): Diff {
  let sum = 0;
  let over = 0;
  let max = 0;
  let footprint = 0;
  let peak = 0;
  const n = width * height;
  for (let p = 0; p < n; p += 1) {
    const i = p * 4;
    const ra = (ref[i + 3] ?? 0) / 255;
    let touched = ra > 0 || (ref[i] ?? 0) > 0 || (ref[i + 1] ?? 0) > 0 || (ref[i + 2] ?? 0) > 0;
    for (let c = 0; c < 3 && !touched; c += 1) if (Math.abs((after[i + c] ?? 0) - (before[i + c] ?? 0)) > 0.5 / 255) touched = true;
    if (!touched) continue;
    footprint += 1;
    let worst = 0;
    for (let c = 0; c < 3; c += 1) {
      const b = before[i + c] ?? 0;
      const a = after[i + c] ?? 0;
      if (a > peak) peak = a;
      const expected = clamp01((ref[i + c] ?? 0) / 255 + (1 - ra) * b);
      const d = Math.abs(clamp01(a) - expected) * 255;
      sum += d;
      if (d > worst) worst = d;
    }
    if (worst > 16) over += 1;
    if (worst > max) max = worst;
  }
  return { mad: footprint > 0 ? sum / (footprint * 3) : 0, over16: footprint > 0 ? over / footprint : 0, max, footprint, peak };
}

// ---------------------------------------------------------------- contact sheets

let sheet: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; cellW: number; cellH: number; left: number; top: number } | null = null;

export function sheetBegin(rows: number, cols: number, cellW: number, cellH: number, title: string): void {
  const left = 170;
  const top = 26;
  const canvas = document.createElement('canvas');
  canvas.width = left + cols * (cellW + 2);
  canvas.height = top + rows * (cellH + 2);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('sheet: no 2d context');
  ctx.fillStyle = '#202228';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '13px sans-serif';
  ctx.fillText(title, 6, 17);
  sheet = { canvas, ctx, cellW, cellH, left, top };
}

export function sheetLabel(row: number, text: string): void {
  if (!sheet) return;
  sheet.ctx.fillStyle = '#e8e8e8';
  sheet.ctx.font = '12px sans-serif';
  const lines = text.split('\n');
  lines.forEach((line, k) => sheet?.ctx.fillText(line, 6, sheet.top + row * (sheet.cellH + 2) + 16 + k * 15));
}

/**
 * Put one picture in a cell. kind 'engine' and 'expected' show the picture, 'diff' shows |engine - expected| x 8.
 * Pictures are bottom row first; `flip` is for ones that are top row first.
 */
export function sheetCell(row: number, col: number, kind: 'engine' | 'expected' | 'diff', before: Pixels, after: Pixels, ref: Uint8Array | null, width: number, height: number): void {
  if (!sheet) return;
  const img = new ImageData(width, height);
  const d = img.data;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const src = ((height - 1 - y) * width + x) * 4;
      const dst = (y * width + x) * 4;
      const ra = ref ? (ref[src + 3] ?? 0) / 255 : 0;
      for (let c = 0; c < 3; c += 1) {
        const b = before[src + c] ?? 0;
        const engine = clamp01(after[src + c] ?? 0);
        const expected = clamp01((ref ? (ref[src + c] ?? 0) / 255 : 0) + (1 - ra) * b);
        const v = kind === 'engine' ? engine : kind === 'expected' ? expected : Math.min(1, Math.abs(engine - expected) * 8);
        d[dst + c] = Math.round(v * 255);
      }
      d[dst + 3] = 255;
    }
  }
  const tmp = document.createElement('canvas');
  tmp.width = width;
  tmp.height = height;
  tmp.getContext('2d')?.putImageData(img, 0, 0);
  sheet.ctx.imageSmoothingEnabled = true;
  sheet.ctx.drawImage(tmp, sheet.left + col * (sheet.cellW + 2), sheet.top + row * (sheet.cellH + 2), sheet.cellW, sheet.cellH);
}

export function sheetEnd(): string {
  const url = sheet ? sheet.canvas.toDataURL('image/png') : '';
  sheet = null;
  return url;
}

/** Bytes (an 8-bit picture) as 0..1 floats, optionally turning a top-row-first picture into bottom-row-first. */
export function toPixels(bytes: Uint8Array | Uint8ClampedArray, width: number, height: number, flip: boolean): Pixels {
  const out = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const from = (flip ? height - 1 - y : y) * width * 4;
    const to = y * width * 4;
    for (let i = 0; i < width * 4; i += 1) out[to + i] = (bytes[from + i] ?? 0) / 255;
  }
  return out;
}

export const effects = EFFECTS.map((e) => ({ id: e.id, duration: e.duration, timing: e.timing, extent: e.extent, release: e.release ?? 0.3 }));
