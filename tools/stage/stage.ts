// Runs inside headless Chrome for the factory tools: renders any effect at any time, composes contact sheets and
// measures what was drawn (coverage, white share, brightness swings, a small signature, render time).
import { fieldPaths, loadPaths } from './field-paths.ts';
import { describeEffect } from '../../core/describe.ts';
import { EFFECTS } from '../../effects/index.ts';
import { ELEMENTS } from '../../elements/index.ts';
import { loadThemeSheets, mountCanvas } from '../../hosts/canvas.ts';
import type { CanvasHost } from '../../hosts/canvas.ts';
import { MARK_FLOATS } from '../../core/glsl.ts';
import { createSceneTexture, ortho2d } from '../../render/gl2/renderer.ts';
import { THEMES } from '../../themes/index.ts';
import { previewThemes } from './themes.ts';
import type { EffectDef, Handle, PlayOptions, Styling, Theme } from '../../core/types.ts';
import { flashGrid, flashSeries, measureFlashes, measureFrame } from './flash.ts';
import type { FlashResult } from './flash.ts';

export interface Variant {
  effect: string;
  theme?: string;
  element?: string;
  bg?: 'dark' | 'mid' | 'light' | 'clear';
  seed?: number;
  reduced?: boolean;
  density?: number;
  intensity?: number;
  rotation?: number;
  /** Vertical squash of ground layers: 1 is top-down (default), 0.45 a side view. */
  squash?: number;
  text?: string;
  params?: Record<string, number>;
  label?: string;
  /** Draw over a test picture and hand it to the effect as the scene image, so warps run instead of their fallbacks. */
  scene?: boolean;
  /** Frame the picture for this reach in units instead of the effect's declared `extent` (to look past its edge). */
  extent?: number;
  /** Keep comparison sheets framed on a common point, regardless of the effect's own centre. */
  center?: EffectDef['center'];
  /**
   * What a game may change about any effect (Styling in core/types.ts): colours, scale, speed, opacity, parts...
   * Given as JSON by the tools, so `theme` may be a theme's id ('pixel') in place of the theme itself.
   */
  style?: Omit<Styling, 'theme'> & { theme?: Styling['theme'] | string; element?: PlayOptions['element'] | string };
  /**
   * How a play that asks for blend 'multiply' or 'screen' (its style, one of its parts or a named variant) is shown.
   * Left out, sheets and measurements draw its background into the WebGL buffer first, so the blend is the exact one an
   * engine drawing effects in its own WebGL context gets; pixels() hands back the see-through canvas as always. true
   * shows the overlay case everywhere: a see-through canvas laid over the background, as on a page, where those blends
   * are approximated (see BLEND in core/glsl.ts). false asks pixels() for the exact case too. With bg 'clear' there is
   * no background to draw, so it is always the overlay case.
   */
  overlay?: boolean;
  /** Draw it through the canvas host's light path at this strength (CanvasHostOptions.hdr). 0 overrides a theme default. */
  hdr?: number;
  /** Use the matter pictures loaded by loadSheets() for this preview. */
  sheets?: boolean;
}

let loadedSheets: Styling['shapes'];
async function loadSheets(theme: Theme, directory: string): Promise<string[]> {
  loadedSheets = await loadThemeSheets(theme, directory, (name, error) => {
    throw new Error(`Cannot load sheet ${name}: ${error}`);
  });
  return Object.keys(loadedSheets);
}

/** A style as the player takes it: a theme or element named by id becomes that one (an unknown id is an error, not a silent default). */
function styleOf(style: Variant['style']): Styling & Pick<PlayOptions, 'element'> {
  if (!style) return {};
  const out = { ...style } as Record<string, unknown>;
  if (typeof style.theme === 'string') {
    out.theme = previewThemes.find((t) => t.id === style.theme);
    if (!out.theme) throw new Error(`style.theme: no theme "${style.theme}" (there are: ${previewThemes.map((t) => t.id).join(', ')})`);
  }
  if (typeof style.element === 'string') {
    out.element = ELEMENTS.find((e) => e.id === style.element);
    if (!out.element) throw new Error(`style.element: no element "${style.element}" (there are: ${ELEMENTS.map((e) => e.id).join(', ')})`);
  }
  return out as Styling & Pick<PlayOptions, 'element'>;
}

const pictures = new Map<string, HTMLCanvasElement>();

/** The test picture for warps: a checked floor with lines and a few coloured blocks, so a shift in any direction shows. */
function picture(w: number, h: number): HTMLCanvasElement {
  const key = `${w}x${h}`;
  const hit = pictures.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  const step = Math.max(8, Math.round(Math.min(w, h) / 12));
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      ctx.fillStyle = (x / step + y / step) % 2 === 0 ? '#26304a' : '#3a4868';
      ctx.fillRect(x, y, step, step);
    }
  }
  ctx.fillStyle = '#9fb0d0';
  for (let x = 0; x < w; x += step * 3) ctx.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += step * 3) ctx.fillRect(0, y, w, 1);
  const blocks: [number, number, string][] = [[0.2, 0.25, '#c8553d'], [0.72, 0.3, '#3d9c6a'], [0.3, 0.75, '#d0a13a'], [0.78, 0.72, '#7a5cc0']];
  for (const [fx, fy, colour] of blocks) {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(w * fx - step * 0.6), Math.round(h * fy - step * 0.6), Math.round(step * 1.2), Math.round(step * 1.2));
  }
  pictures.set(key, c);
  return c;
}

export const BG = { dark: '#11131b', mid: '#6d7580', light: '#e9ecef', clear: '' } as const;
export const BG_RGB = { dark: [17, 19, 27], mid: [109, 117, 128], light: [233, 236, 239], clear: [0, 0, 0] } as const;
const byId = new Map<string, EffectDef>(EFFECTS.map((e) => [e.id, e]));
const cyclicOf = (def: EffectDef): boolean => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

/** When a cyclic effect is stopped in the standard run, and the run's length. The same rule as tools/lib/behave.mjs. */
function span(def: EffectDef): { stopAt: number; total: number } {
  if (!cyclicOf(def)) return { stopAt: Infinity, total: def.duration };
  const stopAt = Math.max(def.duration * 2, 1.2);
  return { stopAt, total: stopAt + (def.release ?? 0.3) };
}

/** Moments to show. A cyclic effect gets the last third of its columns for what happens after stop(). */
function timeline(def: EffectDef, frames: number): { times: number[]; stopAt: number } {
  const { stopAt, total } = span(def);
  const times: number[] = [];
  if (!cyclicOf(def) || frames < 6) {
    for (let i = 0; i < frames; i += 1) times.push(0.012 + ((total - 0.02) * i) / Math.max(1, frames - 1));
    return { times, stopAt };
  }
  const tail = Math.max(3, Math.round(frames / 3));
  const head = frames - tail;
  for (let i = 0; i < head; i += 1) times.push(0.012 + ((stopAt - 0.03) * i) / Math.max(1, head - 1));
  for (let i = 0; i < tail; i += 1) times.push(stopAt + ((total - stopAt - 0.008) * (i + 0.5)) / tail);
  return { times, stopAt };
}

interface Session {
  canvas: HTMLCanvasElement; def: EffectDef; host: CanvasHost; seek(t: number, stopAt: number): void; close(): void;
  /** For a play with a multiply or screen blend, which case is drawn, for its row label; '' for any other play. */
  blendCase: string;
}

const OWN_BLEND = new Set(['multiply', 'screen']);
/** The multiply and screen blends a play asks for, in its style, its parts or the named variants it picks. */
function ownBlends(def: EffectDef, style: Variant['style']): string[] {
  const found = new Set<string>();
  const picked = style?.variant === undefined ? [] : typeof style.variant === 'string' ? [style.variant] : style.variant;
  const layers: { blend?: unknown; parts?: Readonly<Record<string, { blend?: unknown }>> }[] = [style ?? {}];
  for (const name of picked) {
    const own = def.variants?.[name];
    if (own) layers.push(own);
  }
  for (const layer of layers) {
    if (typeof layer.blend === 'string' && OWN_BLEND.has(layer.blend)) found.add(layer.blend);
    for (const part of Object.values(layer.parts ?? {})) if (typeof part.blend === 'string' && OWN_BLEND.has(part.blend)) found.add(part.blend);
  }
  return [...found].sort();
}

/** A 16:9 game screen 24 units wide: the framing for flash measurements, where 1 unit is one character's width. */
const SCREEN = { width: 256, height: 144, units: 24 };

/**
 * `exact`: this caller lays the canvas over the background itself (sheets, measurements), so a play with a multiply
 * or screen blend may get its background drawn into the buffer, where the blend is exact (Variant.overlay).
 */
export function session(v: Variant, cell: number, screen = false, room = 1.08, exact = false): Session {
  const def = byId.get(v.effect);
  if (!def) throw new Error(`Unknown effect "${v.effect}"`);
  const theme = previewThemes.find((t) => t.id === (v.theme ?? 'neon')) ?? THEMES[0];
  if (!theme) throw new Error('No themes');
  const element = ELEMENTS.find((e) => e.id === v.element) ?? null;
  const canvas = document.createElement('canvas');
  const width = screen ? SCREEN.width : cell;
  const height = screen ? SCREEN.height : cell;
  canvas.width = width;
  canvas.height = height;
  const unit = screen ? SCREEN.width / SCREEN.units : cell / 2 / ((v.extent ?? def.extent) * room);
  const blends = ownBlends(def, v.style);
  const bgColor = BG[v.bg ?? 'dark'];
  const scene = v.scene ? (): HTMLCanvasElement => picture(width, height) : null;
  // Only a play that asks for multiply or screen: any other play is drawn see-through exactly as it always was.
  const inBuffer = blends.length > 0 && (exact ? v.overlay !== true : v.overlay === false) && (scene !== null || bgColor !== '');
  const blendCase = blends.length === 0 ? ''
    : inBuffer ? `${blends.join('+')}: exact, as in an engine` : `${blends.join('+')}: overlay, approximate`;
  // Only the effect drawn is installed, so the host's warm-up builds its programs and not the whole library's.
  const host = mountCanvas(canvas, {
    governor: 10,
    fieldPaths, theme, element, effects: [def], seed: 7, unit, density: v.density ?? 1, groundSquash: v.squash ?? 1,
    // The run-time flash limiter is off: the gate and the pictures judge the effect as written. An effect that
    // flashes too often must fail here, not be rescued by a limiter that exists for many effects playing at once.
    reducedMotion: v.reduced === true, pixelRatio: 1, flashSafe: false, backdrop: v.bg === 'light' ? 'light' : 'dark',
    ...(scene ? { scene } : {}),
    ...(inBuffer ? { background: scene ?? bgColor } : {}),
    hdr: v.hdr,
    ...(v.sheets ? { lights: true, styles: { '*': { shapes: loadedSheets } } } : {}),
  });
  host.resize(width, height, 1);
  const center = v.center ?? def.center ?? [0, 0];
  const handle: Handle = host.vfx.play(def, {
    x: width / 2 - center[0] * unit, y: height / 2 + center[1] * unit, seed: v.seed ?? 1, intensity: v.intensity ?? 1,
    ...styleOf(v.style), rotation: v.rotation ?? 0, text: v.text ?? '+25', params: { ...(v.style?.params ?? {}), ...(v.params ?? {}) },
  });
  let stopped = false;
  return {
    canvas, def, host, blendCase,
    seek(t, stopAt) {
      if (t >= stopAt && !stopped) {
        host.vfx.setTime(stopAt);
        handle.stop();
        stopped = true;
      }
      host.vfx.setTime(t);
      host.render();
    },
    // Browsers keep only a handful of WebGL contexts alive; give this one back at once.
    close() {
      host.dispose();
      host.gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

function labelOf(v: Variant): string {
  const params = Object.entries(v.params ?? {}).map(([k, n]) => `${k}=${n}`).join(' ');
  return v.label ?? [
    v.effect, `theme=${v.theme ?? 'neon'}`, v.element ? `element=${v.element}` : '', `bg=${v.bg ?? 'dark'}`,
    v.reduced ? 'reduced-motion' : '', `seed=${v.seed ?? 1}`, v.intensity && v.intensity !== 1 ? `intensity=${v.intensity}` : '',
    v.squash && v.squash !== 1 ? `side-view(squash ${v.squash})` : '', v.scene ? 'scene-image' : '', v.hdr ? `hdr=${v.hdr}` : '', params,
  ].filter(Boolean).join('  ');
}

/** A contact sheet: one row per variant, one column per moment. Returns a PNG data URL. */
function sheet(variants: Variant[], frames = 12, cell = 192): string {
  const labelH = 18;
  const out = document.createElement('canvas');
  out.width = frames * cell;
  out.height = variants.length * (cell + labelH);
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  variants.forEach((v, row) => {
    const s = session(v, cell, false, 1.08, true);
    const { times, stopAt } = timeline(s.def, frames);
    const y = row * (cell + labelH);
    ctx.fillStyle = '#1d2230';
    ctx.fillRect(0, y, out.width, labelH);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '12px Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.blendCase ? `${labelOf(v)}  [${s.blendCase}]` : labelOf(v), 6, y + labelH / 2);
    times.forEach((t, col) => {
      const x = col * cell;
      const bg = BG[v.bg ?? 'dark'];
      if (v.scene) ctx.drawImage(picture(cell, cell), x, y + labelH);
      else if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(x, y + labelH, cell, cell);
      }
      s.seek(t, stopAt);
      ctx.drawImage(s.canvas, x, y + labelH);
      ctx.fillStyle = v.bg === 'light' ? '#333' : '#8b93a5';
      ctx.fillText(`${t.toFixed(2)}s`, x + 4, y + labelH + 10);
      ctx.strokeStyle = 'rgba(128,128,128,0.25)';
      ctx.strokeRect(x + 0.5, y + labelH + 0.5, cell - 1, cell - 1);
    });
    s.close();
  });
  return out.toDataURL('image/png');
}

export interface Measured {
  /** Seconds between measured frames. */
  dt: number;
  /** Share of pixels that differ visibly from the background, per frame. */
  coverage: number[];
  /** Share of pixels that are blown out to white, per frame. */
  white: number[];
  /**
   * With `screen` only: general and red flashes counted after WCAG 2.3.1 by tools/stage/flash.ts, over the background
   * alone (the game's picture before the effect starts) and then every measured frame.
   */
  flash?: FlashResult;
  /** Eight moments, each an 8x8 grid of brightness above the background: what the effect looks like, in 512 numbers. */
  signature: number[];
  /** Beside the signature: how much each of its cells changed since the frame before, at the same moments. */
  motion: number[];
  peakCoverage: number;
  peakAt: number;
}

/**
 * Play one variant frame by frame over its background and measure every frame. With `screen` the effect is drawn at
 * game scale in the middle of a 16:9 screen instead of filling a square cell.
 */
function measure(v: Variant, cell = 128, fps = 60, screen = false): Measured {
  const s = session(v, cell, screen, 1.08, true);
  const w = screen ? SCREEN.width : cell;
  const h = screen ? SCREEN.height : cell;
  const { stopAt, total } = span(s.def);
  const bgName = v.bg ?? 'dark';
  const bg = BG_RGB[bgName];
  const pad = document.createElement('canvas');
  pad.width = w;
  pad.height = h;
  const ctx = pad.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  const n = Math.max(2, Math.round(total * fps));
  const out: Measured = { dt: 1 / fps, coverage: [], white: [], signature: [], motion: [], peakCoverage: 0, peakAt: 0 };
  const sigAt = new Set(Array.from({ length: 8 }, (_, i) => Math.round(((i + 0.5) / 8) * (n - 1))));
  // Flashes: frame 0 of the series is the background alone, so a flash already on in the first frame is a change too.
  const flashes = screen ? flashSeries(flashGrid(w, h), n + 1) : null;
  if (flashes) {
    ctx.fillStyle = BG[bgName] || '#000';
    ctx.fillRect(0, 0, w, h);
    measureFrame(flashes, 0, ctx.getImageData(0, 0, w, h).data, 4);
  }
  const sx = w / 8;
  const sy = h / 8;
  let before: Uint8ClampedArray | null = null;
  for (let f = 0; f < n; f += 1) {
    const t = Math.min(total - 0.004, 0.004 + f / fps);
    s.seek(t, stopAt);
    ctx.fillStyle = BG[bgName] || '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(s.canvas, 0, 0);
    const px = ctx.getImageData(0, 0, w, h).data;
    if (flashes) measureFrame(flashes, f + 1, px, 4);
    let seen = 0;
    let white = 0;
    const sig = sigAt.has(f) ? new Float32Array(64) : null;
    const mov = sig ? new Float32Array(64) : null;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const o = (y * w + x) * 4;
        const r = px[o] ?? 0;
        const gr = px[o + 1] ?? 0;
        const b = px[o + 2] ?? 0;
        const diff = Math.max(Math.abs(r - bg[0]), Math.abs(gr - bg[1]), Math.abs(b - bg[2]));
        if (diff > 24) seen += 1;
        if (r >= 245 && gr >= 245 && b >= 245) white += 1;
        if (sig) {
          const si = Math.min(7, Math.floor(y / sy)) * 8 + Math.min(7, Math.floor(x / sx));
          sig[si] = (sig[si] ?? 0) + diff / 255;
          if (mov && before) {
            const change = Math.max(Math.abs(r - (before[o] ?? 0)), Math.abs(gr - (before[o + 1] ?? 0)), Math.abs(b - (before[o + 2] ?? 0)));
            mov[si] = (mov[si] ?? 0) + change / 255;
          }
        }
      }
    }
    const area = w * h;
    out.coverage.push(Number((seen / area).toFixed(4)));
    out.white.push(Number((white / area).toFixed(4)));
    if (sig) for (let i = 0; i < 64; i += 1) out.signature.push(Number(((sig[i] ?? 0) / (sx * sy)).toFixed(3)));
    if (mov) for (let i = 0; i < 64; i += 1) out.motion.push(Number(((mov[i] ?? 0) / (sx * sy)).toFixed(4)));
    before = px;
    if (seen / area > out.peakCoverage) {
      out.peakCoverage = seen / area;
      out.peakAt = t;
    }
  }
  s.close();
  if (flashes) out.flash = measureFlashes(flashes, fps);
  return out;
}

/**
 * Several plays of one effect, `gap` seconds apart, on the game screen with the run-time flash limiter ON, as a game
 * that fires the same event quickly shows them. The limiter holds back only layers marked `flash: true`; bright
 * layers that are not marked add up across plays, and this counts what they add up to.
 */
function stacked(v: Variant, plays = 5, gap = 0.2, fps = 60): FlashResult {
  const def = byId.get(v.effect);
  if (!def) throw new Error(`Unknown effect "${v.effect}"`);
  const theme = previewThemes.find((th) => th.id === (v.theme ?? 'neon')) ?? THEMES[0];
  if (!theme) throw new Error('No themes');
  const w = SCREEN.width;
  const h = SCREEN.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const unit = SCREEN.width / SCREEN.units;
  const bgName = v.bg ?? 'dark';
  const host = mountCanvas(canvas, {
    governor: 10,
    theme, element: null, effects: [def], seed: 7, unit, density: 1, reducedMotion: v.reduced === true, pixelRatio: 1,
    flashSafe: true, backdrop: bgName === 'light' ? 'light' : 'dark',
  });
  host.resize(w, h, 1);
  const pad = document.createElement('canvas');
  pad.width = w;
  pad.height = h;
  const ctx = pad.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  const center = def.center ?? [0, 0];
  const { stopAt, total } = span(def);
  const n = Math.max(2, Math.round((gap * (plays - 1) + total) * fps));
  // Frame 0 is the background alone, as in measure().
  const series = flashSeries(flashGrid(w, h), n + 1);
  ctx.fillStyle = BG[bgName] || '#000';
  ctx.fillRect(0, 0, w, h);
  measureFrame(series, 0, ctx.getImageData(0, 0, w, h).data, 4);
  const playing: { handle: Handle; at: number; stopped: boolean }[] = [];
  for (let f = 0; f < n; f += 1) {
    const t = 0.004 + f / fps;
    // Each play starts at its own moment, so time only ever moves forward.
    while (playing.length < plays && playing.length * gap <= t) {
      const at = playing.length * gap;
      host.vfx.setTime(at);
      const handle = host.vfx.play(def, { x: w / 2 - center[0] * unit, y: h / 2 + center[1] * unit, seed: 1 + playing.length, text: '+25' });
      playing.push({ handle, at, stopped: false });
    }
    for (const p of playing) {
      if (!p.stopped && t - p.at >= stopAt) {
        p.handle.stop();
        p.stopped = true;
      }
    }
    host.vfx.setTime(t);
    host.render();
    ctx.fillStyle = BG[bgName] || '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0);
    measureFrame(series, f + 1, ctx.getImageData(0, 0, w, h).data, 4);
  }
  host.dispose();
  host.gl.getExtension('WEBGL_lose_context')?.loseContext();
  return measureFlashes(series, fps);
}

/**
 * How much of what an effect draws on screen follows a recolour: the same play drawn twice, recoloured `a` and then
 * `b`, frame by frame over its background. Each pixel counts by how far it is from the background in either picture;
 * it changed when the two pictures differ there, in some channel, by more than RECOLOURED of that. Relative, because
 * faint light (glow tails, soft edges) can never differ by much in absolute terms: with a fixed 48 of 255, an effect
 * painted only in roles measured 49%, most of the rest being such faint light. The frame data cannot see a shader that
 * ignores the colours it is given; the picture can.
 */
const RECOLOURED = 0.3;
function recolour(v: Variant, a: string, b: string, cell = 128, frames = 16): { share: number; seen: number } {
  const sa = session({ ...v, style: { ...(v.style ?? {}), colors: a } }, cell);
  const sb = session({ ...v, style: { ...(v.style ?? {}), colors: b } }, cell);
  const { times, stopAt } = timeline(sa.def, frames);
  const pad = document.createElement('canvas');
  pad.width = cell;
  pad.height = cell * 2;
  const ctx = pad.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  const bgName = v.bg ?? 'dark';
  const bg = BG_RGB[bgName];
  let all = 0;
  let changed = 0;
  for (const t of times) {
    sa.seek(t, stopAt);
    sb.seek(t, stopAt);
    ctx.fillStyle = BG[bgName] || '#000';
    ctx.fillRect(0, 0, cell, cell * 2);
    ctx.drawImage(sa.canvas, 0, 0);
    ctx.drawImage(sb.canvas, 0, cell);
    const px = ctx.getImageData(0, 0, cell, cell * 2).data;
    const half = cell * cell * 4;
    for (let o = 0; o < half; o += 4) {
      const w = Math.max(differs(px, o, bg), differs(px, o + half, bg));
      if (w < 8) continue;
      all += w;
      const d = Math.max(Math.abs((px[o] ?? 0) - (px[o + half] ?? 0)), Math.abs((px[o + 1] ?? 0) - (px[o + half + 1] ?? 0)), Math.abs((px[o + 2] ?? 0) - (px[o + half + 2] ?? 0)));
      if (d > RECOLOURED * w) changed += w;
    }
  }
  sa.close();
  sb.close();
  return { share: all > 0 ? Number((changed / all).toFixed(4)) : 1, seen: Number((all / (255 * cell * cell * times.length)).toFixed(5)) };
}

/**
 * Milliseconds the frame at time `t` costs to draw, GPU work included, at one density. Two things keep a busy machine
 * (other browsers and agents sharing the CPU and GPU) from making an effect look slower than it is: the fastest tenth
 * of the runs is taken, not the median, and the wait for the GPU with nothing drawn, taken beside each draw, is
 * subtracted, because on a loaded machine most of a sample is that wait and not the effect.
 */
function timing(v: Variant, t: number, cell = 512, runs = 40): { ms: number; calls: number; marks: number } {
  const s = session(v, cell);
  const { stopAt } = span(s.def);
  s.seek(t, stopAt);
  const gl = s.host.gl;
  const samples: number[] = [];
  const idle: number[] = [];
  const one = new Uint8Array(4);
  // One draw first, uncounted: programs and buffers are made on it.
  s.host.render();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
  for (let i = 0; i < runs; i += 1) {
    let t0 = performance.now();
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
    idle.push(performance.now() - t0);
    t0 = performance.now();
    s.host.render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
    samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);
  idle.sort((a, b) => a - b);
  const fast = (list: number[]): number => list[Math.floor(list.length / 10)] ?? 0;
  const result = { ms: Number(Math.max(0, fast(samples) - fast(idle)).toFixed(3)), calls: s.host.renderer.calls, marks: s.host.vfx.frame().markCount };
  s.close();
  return result;
}

export interface Spill {
  /** Share of the picture's change that lies outside the declared square (in pixels on the canvas). */
  outside: number;
  worst: number;
  worstAt: number;
  /** Share of what is drawn (area x alpha, from the frame data) whose centre is off the canvas altogether. */
  far: number;
  farAt: number;
  /** The largest change from the background on the border of a shape's own quad, 0 to 1, and which shape and when. */
  clipped: number;
  clippedShape: string;
  clippedAt: number;
}

/** How far a pixel is from the background, 0 to 255: the largest of its three channels' differences. */
export function differs(px: Uint8ClampedArray, o: number, bg: readonly number[]): number {
  return Math.max(Math.abs((px[o] ?? 0) - (bg[0] ?? 0)), Math.abs((px[o + 1] ?? 0) - (bg[1] ?? 0)), Math.abs((px[o + 2] ?? 0) - (bg[2] ?? 0)));
}

/**
 * How much of what an effect draws falls outside its declared square: `extent` around `center`, plus the 8% of room
 * every preview and sprite sheet gives it. Drawn with half as much room again, without its whole-screen layers.
 * The canvas shows only what lands on it, so the frame data is read too: particles and shapes whose centre is off the
 * canvas altogether count in `far`. And every shape is drawn alone at a few moments to read the border of its own
 * quad: a glow or shape sized smaller than what it draws is cut off there in a hard straight edge.
 */
function spill(v: Variant, cell = 192, frames = 24): Spill {
  const room = 1.5;
  const s = session(v, cell, false, 1.08 * room);
  const { stopAt, total } = span(s.def);
  const pad = document.createElement('canvas');
  pad.width = cell;
  pad.height = cell;
  const ctx = pad.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  const bg = BG_RGB.mid;
  const gl = s.host.gl;
  const viewProj = ortho2d(cell, cell);
  const lo = cell / 2 - cell / 2 / room;
  const hi = cell / 2 + cell / 2 / room;
  const off = (x: number, y: number): boolean => x < 0 || y < 0 || x > cell || y > cell;
  const draw = (frame: ReturnType<typeof s.host.vfx.frame>): Uint8ClampedArray => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    s.host.renderer.draw(frame, { viewProj, width: cell, height: cell, pixelRatio: 1 });
    ctx.fillStyle = BG.mid;
    ctx.fillRect(0, 0, cell, cell);
    ctx.drawImage(s.canvas, 0, 0);
    return ctx.getImageData(0, 0, cell, cell).data;
  };
  let all = 0;
  let out = 0;
  let worst = 0;
  let worstAt = 0;
  let energy = 0;
  let farEnergy = 0;
  let farWorst = 0;
  let farAt = 0;
  let clipped = 0;
  let clippedShape = '';
  let clippedAt = 0;
  for (let f = 0; f < frames; f += 1) {
    const t = 0.012 + ((total - 0.02) * f) / Math.max(1, frames - 1);
    s.seek(t, stopAt);
    const frame = s.host.vfx.frame();
    const items = frame.items.slice();
    let here = 0;
    let hereFar = 0;
    const m = frame.marks;
    for (let i = 0; i < frame.markCount; i += 1) {
      const o = i * MARK_FLOATS;
      const e = Math.hypot(m[o + 4] ?? 0, m[o + 5] ?? 0, m[o + 6] ?? 0) * Math.hypot(m[o + 8] ?? 0, m[o + 9] ?? 0, m[o + 10] ?? 0) * 4 * (m[o + 15] ?? 0);
      here += e;
      if (off(m[o] ?? 0, m[o + 1] ?? 0)) hereFar += e;
    }
    const shapes = items.filter((item) => item.kind === 'shape' && !item.screen);
    for (const item of shapes) {
      if (item.kind !== 'shape') continue;
      const e = Math.hypot(...item.u) * Math.hypot(...item.v) * 4 * item.t[3];
      here += e;
      if (off(item.pos[0], item.pos[1])) hereFar += e;
    }
    energy += here;
    farEnergy += hereFar;
    if (here > 0 && hereFar / here > farWorst) {
      farWorst = hereFar / here;
      farAt = t;
    }

    frame.items.length = 0;
    for (const item of items) if (!(item.kind === 'shape' && item.screen)) frame.items.push(item);
    const px = draw(frame);
    let seen = 0;
    let seenOut = 0;
    for (let y = 0; y < cell; y += 1) {
      for (let x = 0; x < cell; x += 1) {
        const diff = differs(px, (y * cell + x) * 4, bg);
        if (diff < 3) continue;
        seen += diff;
        if (x < lo || y < lo || x >= hi || y >= hi) seenOut += diff;
      }
    }
    all += seen;
    out += seenOut;
    if (seen > 0 && seenOut / seen > worst) {
      worst = seenOut / seen;
      worstAt = t;
    }

    // Every third moment, each shape alone: the border of its quad, just inside, must have faded to the background.
    if (f % 3 !== 1) continue;
    for (const item of shapes) {
      if (item.kind !== 'shape' || item.t[3] < 0.05) continue;
      frame.items.length = 0;
      frame.items.push(item);
      const alone = draw(frame);
      const [ux, uy] = item.u;
      const [vx, vy] = item.v;
      const [cx, cy] = item.pos;
      for (let k = 0; k <= 32; k += 1) {
        const along = -0.94 + (1.88 * k) / 32;
        for (const side of [-0.97, 0.97]) {
          for (const [x, y] of [[cx + side * ux + along * vx, cy + side * uy + along * vy], [cx + along * ux + side * vx, cy + along * uy + side * vy]]) {
            const px2 = Math.floor(x ?? -1);
            const py2 = Math.floor(y ?? -1);
            if (px2 < 0 || py2 < 0 || px2 >= cell || py2 >= cell) continue;
            const d = differs(alone, (py2 * cell + px2) * 4, bg) / 255;
            if (d > clipped) {
              clipped = d;
              clippedShape = item.def.name;
              clippedAt = t;
            }
          }
        }
      }
    }
  }
  s.close();
  return {
    outside: all > 0 ? Number((out / all).toFixed(5)) : 0, worst: Number(worst.toFixed(4)), worstAt: Number(worstAt.toFixed(3)),
    far: energy > 0 ? Number((farEnergy / energy).toFixed(5)) : 0, farAt: Number(farAt.toFixed(3)),
    clipped: Number(clipped.toFixed(4)), clippedShape, clippedAt: Number(clippedAt.toFixed(3)),
  };
}

export interface Warped {
  times: number[];
  /** Warp items in the frame, per moment. */
  items: number[];
  /** Share of the picture the warps redrew, per moment. */
  redrawn: number[];
  /** Share of the picture that visibly moved, per moment. */
  moved: number[];
}

/**
 * Play one variant over the test picture with the scene image handed over, and measure what its warps alone do:
 * the other layers are left out, so a pixel that changed was moved by a warp.
 */
function warps(v: Variant, cell = 192, frames = 16): Warped {
  const s = session({ ...v, scene: true }, cell);
  const { times, stopAt } = timeline(s.def, frames);
  const base = picture(cell, cell);
  const pad = document.createElement('canvas');
  pad.width = cell;
  pad.height = cell;
  const ctx = pad.getContext('2d', { willReadFrequently: true });
  const baseCtx = base.getContext('2d', { willReadFrequently: true });
  if (!ctx || !baseCtx) throw new Error('no 2d context');
  const plain = baseCtx.getImageData(0, 0, cell, cell).data;
  const out: Warped = { times, items: [], redrawn: [], moved: [] };
  const gl = s.host.gl;
  const scene = createSceneTexture(gl);
  const sceneTexture = scene.upload(base);
  const viewProj = ortho2d(cell, cell);
  for (const t of times) {
    s.seek(t, stopAt);
    const frame = s.host.vfx.frame();
    const all = frame.items.slice();
    frame.items.length = 0;
    for (const item of all) if (item.kind === 'shape' && item.def.warp === true) frame.items.push(item);
    out.items.push(frame.items.length);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    s.host.renderer.draw(frame, { viewProj, width: cell, height: cell, pixelRatio: 1, scene: sceneTexture });
    ctx.clearRect(0, 0, cell, cell);
    ctx.drawImage(s.canvas, 0, 0);
    const px = ctx.getImageData(0, 0, cell, cell).data;
    let redrawn = 0;
    let moved = 0;
    for (let o = 0; o < px.length; o += 4) {
      if ((px[o + 3] ?? 0) < 250) continue;
      redrawn += 1;
      if (Math.max(Math.abs((px[o] ?? 0) - (plain[o] ?? 0)), Math.abs((px[o + 1] ?? 0) - (plain[o + 1] ?? 0)), Math.abs((px[o + 2] ?? 0) - (plain[o + 2] ?? 0))) > 12) moved += 1;
    }
    out.redrawn.push(Number((redrawn / (cell * cell)).toFixed(4)));
    out.moved.push(Number((moved / (cell * cell)).toFixed(4)));
  }
  scene.dispose();
  s.close();
  return out;
}

/**
 * Raw pixels, for tools/browsers-check.mjs: the variant drawn at each of `times` (ascending; a cyclic effect is
 * stopped at the standard moment, as in sheet and measure), read straight from the effect's own WebGL canvas. Each
 * frame is the premultiplied RGBA the renderer produced, top row first, in base64. With `only` set, just that one draw
 * item of each frame is drawn, to find which part of an effect a difference comes from, and `items` names them all.
 */
export function pixels(v: Variant, times: number[], cell = 192, only = -1): {
  width: number; height: number; stopAt: number; total: number; frames: { t: number; rgba: string; items: string[] }[];
  /** Only for a play with a multiply or screen blend: which case the frames show, for the row's label (Variant.overlay). */
  blendCase?: string;
} {
  const s = session(v, cell, false, 1.08, false);
  const { stopAt, total } = span(s.def);
  const gl = s.host.gl;
  const w = s.canvas.width;
  const h = s.canvas.height;
  const raw = new Uint8Array(w * h * 4);
  const rows = new Uint8Array(w * h * 4);
  const frames: { t: number; rgba: string; items: string[] }[] = [];
  for (const t of times) {
    s.seek(t, stopAt);
    let items: string[] = [];
    if (only >= 0) {
      const frame = s.host.vfx.frame();
      items = frame.items.map((it) => (it.kind === 'shape' ? `shape ${it.def.name}${it.screen ? ' (screen)' : ''}` : it.kind === 'text' ? `text "${it.text}"` : it.kind === 'volume' ? `volume ${it.fallback.def.name}` : `${it.kind} x${it.count}`));
      const keep = frame.items[only];
      frame.items.length = 0;
      if (keep) frame.items.push(keep);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      s.host.renderer.draw(frame, { viewProj: ortho2d(w, h), width: w, height: h, pixelRatio: 1, scene: null });
    }
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    for (let y = 0; y < h; y += 1) rows.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    let bin = '';
    for (let i = 0; i < rows.length; i += 0x8000) bin += String.fromCharCode(...rows.subarray(i, i + 0x8000));
    frames.push({ t, rgba: btoa(bin), items });
  }
  s.close();
  return { width: w, height: h, stopAt, total, frames, ...(s.blendCase ? { blendCase: s.blendCase } : {}) };
}

function gpu(): string {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'no WebGL2';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}

const api = {
  effects: () => EFFECTS.map((e) => ({ id: e.id, title: e.title, timing: e.timing, duration: e.duration, extent: e.extent, elemental: e.elemental === true })),
  themes: () => THEMES.map((t) => t.id),
  elements: () => ELEMENTS.map((e) => e.id),
  sheet,
  loadSheets,
  loadPaths,
  pathNames: () => [...new Set(EFFECTS.flatMap(def => describeEffect(def, THEMES[0]!).fieldPaths ?? []))],
  measure,
  timing,
  warps,
  spill,
  stacked,
  recolour,
  gpu,
  pixels,
};

declare global {
  interface Window { __stage: typeof api }
}
window.__stage = api;
