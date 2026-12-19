// Runs inside headless Chrome for tools/bake.mjs and tools/bake-check.mjs. Plays one effect in its own WebGL2 canvas
// and hands back the raw framebuffer of any moment: premultiplied RGBA exactly as the library's renderer leaves it in
// a transparent canvas (read with gl.readPixels, so glow whose colour exceeds its alpha survives; a 2D canvas or
// toDataURL would un-premultiply it and lose that light). With a `background`, it draws over that colour instead, as
// the play would be drawn over a game's picture. A job may name a combo (VfxOptions.combos) in place of an effect:
// the stage then plays it with vfx.play(name), stepping the player 240 times a second so its chains move on as in a
// game, and draws every effect of it into the one canvas.
import { fieldPaths, loadPaths } from './field-paths.ts';
import type { LightItem } from '../../core/frame.ts';
import { resolveStyle } from '../../core/resolve.ts';
import type { Combo, EffectDef, Handle, Theme } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { ELEMENTS } from '../../elements/index.ts';
import { MAX_SHEET_LIGHTS } from '../../core/flipbook-glsl.ts';
import { mountCanvas } from '../../hosts/canvas.ts';
import type { CanvasHost } from '../../hosts/canvas.ts';
import { ortho2d } from '../../render/gl2/renderer.ts';
import { THEMES } from '../../themes/index.ts';
import { heldAge, wrapForSheet } from './bake-plan.ts';
import type { LayerRecord, SheetClock } from './bake-plan.ts';
import { UPDATE_STEP, artOf, comboPlay, partClocks, playOptions, stageCombo, withPictures } from './bake-style.ts';
import type { SheetCombo, SheetStyle } from './bake-style.ts';

const round = (n: number): number => Number(n.toFixed(6));

export interface BakeJob {
  layer?: number;
  effect: string;
  theme: string;
  element: string | null;
  backdrop: 'dark' | 'light';
  seed: number;
  intensity: number;
  params: Record<string, number>;
  text: string;
  /** Canvas size in pixels (square) and where the effect's origin goes, in canvas pixels from the top left. */
  size: number;
  originX: number;
  originY: number;
  /** Pixels per effect unit. */
  unit: number;
  /**
   * The game's restyle (Styling, as JSON: `theme` may be a theme id), handed to play() as a game hands it
   * (bake-style.ts playOptions); null or left out for none. `intensity` and `params` above are the command line's
   * own, which the player multiplies and merges with the style's and its variants'. Times below are the game's
   * seconds: with a `speed`, the effect's own age is speed times them.
   */
  style?: SheetStyle | null;
  /** The game's units per effect unit, which a style's floor is measured in (tools/bake.mjs --unit); null for none. */
  gameUnit?: number | null;
  /** Draw over this opaque colour (0..1 RGB) instead of a transparent canvas: the play laid over a game's picture. */
  background?: readonly [number, number, number] | null;
  /**
   * A combo to play in place of `effect`: its name and the combo as JSON gives it (every step an effect of this
   * bundle). `style` is then the play's own options, laid over the combo's style; `params` are not used.
   */
  combo?: { name: string; combo: SheetCombo } | null;
  /** The game's own pictures the styles name by file: each PNG's size and straight RGBA pixels, base64. */
  pictures?: Readonly<Record<string, { width: number; height: number; data: string }>> | null;
  /** Seconds at which stop() is called, for cyclic effects. */
  stopAt: number | null;
  /** Ask the core to compute point lights alongside the sprite pixels. */
  lights?: boolean;
  /** The player's seamless mode, which sheets of cyclic effects use. */
  seamless: boolean;
  /** Keep the theme's own stepped frame rate (true), or draw any age asked for (false: the theme with fps 0). */
  stepped: boolean;
}

interface Session {
  job: BakeJob;
  host: CanvasHost;
  handle: Handle;
  clock: SheetClock;
  fps: number;
  /** Effect seconds per game second (Styling.speed), as the player works it out. */
  speed: number;
  stopped: boolean;
  record: LayerRecord[];
  sheetLighting?: boolean;
  buffer: Uint8Array;
  /** Snapshot of the lights from the last draw, in cell pixels relative to the pivot. */
  lights?: LightItem[];
  /** Combos: play it again from the start, and how many update steps the player has taken since. */
  replay: (() => Handle) | null;
  steps: number;
}

const sessions = new Map<number, Session>();
let next = 1;

function theme(id: string): Theme {
  const t = THEMES.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown theme "${id}"`);
  return t;
}

/**
 * The game's pictures named by file in a job, each made once into a canvas (a Picture's image may be a canvas): drawn
 * from the PNG's own pixels, synchronously, so open() needs no waiting.
 */
function picturesOf(job: BakeJob): (file: string) => HTMLCanvasElement {
  const made = new Map<string, HTMLCanvasElement>();
  return (file) => {
    let c = made.get(file);
    if (!c) {
      const p = job.pictures?.[file];
      if (!p) throw new Error(`The picture ${file} was not given to the stage`);
      c = document.createElement('canvas');
      c.width = p.width;
      c.height = p.height;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('no 2D canvas for a picture');
      const bin = atob(p.data);
      const px = new Uint8ClampedArray(bin.length);
      for (let i = 0; i < bin.length; i += 1) px[i] = bin.charCodeAt(i);
      ctx.putImageData(new ImageData(px, p.width, p.height), 0, 0);
      made.set(file, c);
    }
    return c;
  };
}

/** A combo: its effects, wrapped for the sheet, played together or in turn with vfx.play(name). */
function openCombo(job: BakeJob & { combo: { name: string; combo: SheetCombo } }, look: Theme, element: BakeHostElement, canvas: HTMLCanvasElement): Session {
  const clock: SheetClock = { age: Infinity, stopAge: Infinity };
  const record: LayerRecord[] = [];
  const ids = [...new Set(job.combo.combo.steps.map((s) => s.effect))];
  const wrapped = ids.map((id) => {
    const def = EFFECTS.find((e) => e.id === id);
    if (!def) throw new Error(`Effect "${id}" of combo "${job.combo.name}" is not in this bundle`);
    // Its effects play once each (tools/bake.mjs refuses others): nothing is drawn from before a start, so the
    // wrapper's clock never hides a particle (age Infinity).
    return wrapForSheet(def, clock, record);
  });
  const image = picturesOf(job);
  const units = job.gameUnit ? { game: job.gameUnit, host: job.unit } : null;
  const combo: Combo = stageCombo(job.combo.combo, image, units, !job.stepped);
  const host = mountCanvas(canvas, {
    governor: 10,
    budget: { sheetLights: MAX_SHEET_LIGHTS }, fieldPaths, theme: look, element, effects: wrapped, combos: { [job.combo.name]: combo }, seed: 7, unit: job.unit, density: 1,
    reducedMotion: false, pixelRatio: 1, flashSafe: false, backdrop: job.backdrop, lights: job.lights,
  });
  host.resize(job.size, job.size, 1);
  const options = comboPlay(job.style, job, image, units, !job.stepped);
  const replay = (): Handle => host.vfx.play(job.combo.name, { ...options, x: job.originX, y: job.originY });
  const handle = replay();
  if (!handle.alive) throw new Error(`Combo "${job.combo.name}" did not start`);
  return { job, host, handle, clock, fps: 0, speed: 1, stopped: false, record, buffer: new Uint8Array(job.size * job.size * 4), replay, steps: 0 };
}

type BakeHostElement = (typeof ELEMENTS)[number] | null;

export function open(job: BakeJob): number {
  const base = theme(job.theme);
  // With fps 0 the player draws exactly the age it is given; the baker then chooses ages on the theme's own steps.
  const look: Theme = job.stepped ? base : { ...base, fps: 0 };
  const element = job.element ? (ELEMENTS.find((e) => e.id === job.element) ?? null) : null;
  if (job.element && !element) throw new Error(`Unknown element "${job.element}"`);
  const canvas = document.createElement('canvas');
  canvas.width = job.size;
  canvas.height = job.size;
  if (job.combo) {
    const id = next;
    next += 1;
    sessions.set(id, openCombo(job as BakeJob & { combo: { name: string; combo: SheetCombo } }, look, element, canvas));
    return id;
  }
  const def: EffectDef | undefined = EFFECTS.find((e) => e.id === job.effect);
  if (!def) throw new Error(`Effect "${job.effect}" is not in this bundle`);
  const clock: SheetClock = { age: 0, stopAge: Infinity };
  const record: LayerRecord[] = [];
  // The style goes to play() as a game gives it (bake-style.ts playOptions): a smooth session draws at fps 0 whatever
  // art style it picks, pictures named by file are made, and a floor is brought from the game's units into this
  // canvas's.
  const style = withPictures(job.style, picturesOf(job));
  const options = playOptions(def, style, job, !job.stepped, job.gameUnit ? { game: job.gameUnit, host: job.unit } : null);
  // The speed, the drawing's own frame rate and the parts on their own clock, as the player merges them for this play.
  const st = resolveStyle(def, [options], () => undefined);
  const sheetLighting = job.layer !== undefined && (Object.values(st.pictures ?? {}).some(pic => pic?.sixWay)
    || Object.values(st.parts ?? {}).some(p => typeof p.sprite === 'object' && p.sprite?.sixWay));
  const wrapped = wrapForSheet(def, clock, record, job.layer === undefined ? undefined : { layer: job.layer, sheetLighting });
  const parts = partClocks(st);
  if (parts) clock.parts = parts;
  const host = mountCanvas(canvas, {
    governor: 10,
    budget: { sheetLights: MAX_SHEET_LIGHTS }, fieldPaths, theme: look, element, effects: [wrapped], seed: 7, unit: job.unit, density: 1, reducedMotion: false, pixelRatio: 1,
    flashSafe: false, backdrop: job.backdrop, lights: job.lights,
  });
  host.resize(job.size, job.size, 1);
  const handle = host.vfx.play(wrapped, { ...options, x: job.originX, y: job.originY });
  if (!handle.alive) throw new Error(`Effect "${job.effect}" did not start`);
  const id = next;
  next += 1;
  sessions.set(id, { job, host, handle, clock, fps: artOf(look, st).fps, speed: st.speed, stopped: false, record, sheetLighting, buffer: new Uint8Array(job.size * job.size * 4), replay: null, steps: 0 });
  return id;
}

/**
 * A combo's player at game time `t`: stepped by update() on the grid of UPDATE_STEP from its start (so a chain's next
 * step starts on the same update as in Node), then set to `t` itself to draw, and set back to the grid. An earlier
 * time than it has reached plays the combo again from the start.
 */
function comboAt(s: Session, t: number): void {
  const vfx = s.host.vfx;
  const target = Math.max(0, Math.floor(t / UPDATE_STEP + 1e-6));
  if (target < s.steps && s.replay) {
    vfx.clear();
    vfx.setTime(0);
    s.handle = s.replay();
    s.steps = 0;
  }
  while (s.steps < target) {
    s.steps += 1;
    vfx.update(s.steps * UPDATE_STEP - vfx.time);
  }
  vfx.setTime(t);
}

function session(id: number): Session {
  const s = sessions.get(id);
  if (!s) throw new Error(`No session ${id}`);
  return s;
}

/**
 * Draw raw time `t` (game seconds since the play) into the session's canvas (left there: the canvas keeps its drawing
 * buffer). The wrapper's clock holds the effect's own age, which the player works out as `t * speed`.
 */
export function draw(id: number, t: number): HTMLCanvasElement | OffscreenCanvas {
  const s = session(id);
  const { job, host } = s;
  if (s.replay) comboAt(s, t);
  else {
    if (job.stopAt !== null && t >= job.stopAt && !s.stopped) {
      host.vfx.setTime(job.stopAt);
      s.handle.stop();
      s.stopped = true;
      s.clock.stopAge = job.stopAt * s.speed;
    }
    host.vfx.setTime(t);
    s.clock.age = heldAge(t * s.speed, s.fps);
  }
  const gl = host.gl;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, job.size, job.size);
  const bg = job.background;
  if (bg) gl.clearColor(bg[0], bg[1], bg[2], 1);
  else gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const frame = host.vfx.frame(undefined, job.seamless);
  // In a layer export these points are shader inputs only. Never attach their
  // tracks to the image, or illuminate a sibling that has no directional panel.
  if (s.sheetLighting && s.record.filter(r => r.kind !== 'motion')[job.layer!]?.kind !== 'light') {
    frame.sheetLights = frame.lights.splice(0);
  }
  if (job.lights) {
    // The canvas view already scales positions and radii to pixels, with +y down. The core reuses its Frame.
    s.lights = frame.lights.map((l) => ({
      x: round(l.x - job.originX), y: round(l.y - job.originY), z: round(l.z),
      r: round(l.r), g: round(l.g), b: round(l.b), radius: round(l.radius), intensity: round(l.intensity),
    }));
  }
  host.renderer.draw(frame, { viewProj: ortho2d(job.size, job.size), width: job.size, height: job.size, pixelRatio: 1 });
  // A combo's player goes back to its grid, where the next update() starts from.
  if (s.replay) host.vfx.setTime(s.steps * UPDATE_STEP);
  return host.canvas;
}

/** Draw raw time `t` and return the framebuffer as premultiplied RGBA, top row first. */
export function read(id: number, t: number): Uint8Array {
  draw(id, t);
  const s = session(id);
  const { job, host } = s;
  const gl = host.gl;
  const raw = s.buffer;
  gl.readPixels(0, 0, job.size, job.size, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  // readPixels starts at the bottom row; flip to top first.
  const row = job.size * 4;
  const out = new Uint8Array(raw.length);
  for (let y = 0; y < job.size; y += 1) out.set(raw.subarray((job.size - 1 - y) * row, (job.size - y) * row), y * row);
  return out;
}

/** read(), as base64 for page.evaluate. */
function frame(id: number, t: number): string {
  const out = read(id, t);
  let bin = '';
  for (let i = 0; i < out.length; i += 0x8000) bin += String.fromCharCode(...out.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function close(id: number): void {
  const s = sessions.get(id);
  if (!s) return;
  s.host.dispose();
  // Browsers keep only a handful of WebGL contexts alive; give this one back at once.
  s.host.gl.getExtension('WEBGL_lose_context')?.loseContext();
  sessions.delete(id);
}

function gpu(): string {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'no WebGL2';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}

function frameWithLights(id: number, t: number) {
  const pixels = frame(id, t);
  return { pixels, lights: session(id).lights };
}

const api = { loadPaths, open, frame, frameWithLights, close, gpu, effects: () => EFFECTS.map((e) => e.id) };

declare global {
  interface Window { __bake: typeof api }
}
window.__bake = api;
