// Runs inside headless Chrome for tools/video.mjs: plays a timeline of effects and hands back any frame of it as
// pixels, and its sound as samples. A frame is a pure function of the timeline and the moment asked for: the page keeps
// one player, starts each play and makes each stop when the clock reaches it, and only ever moves the clock forwards.
// Asked for an earlier moment, it throws the player away and walks a new one there from the start, so a frame drawn
// alone is drawn exactly as the same frame drawn after all the ones before it.
import { createVfx } from '../../core/player.ts';
import type { VfxPlayer } from '../../core/player.ts';
import type { Element, Handle, PlayOptions, SoundEvent, Styling, Theme, VfxOptions } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { ELEMENTS } from '../../elements/index.ts';
import { BINDINGS } from '../../events/bindings.ts';
import { createSynth } from '../../hosts/sound.ts';
import { createGl2Renderer, ortho2d } from '../../render/gl2/renderer.ts';
import type { Gl2Renderer } from '../../render/gl2/renderer.ts';
import { THEMES } from '../../themes/index.ts';

/** One cue as tools/lib/video.mjs stageSpec() writes it: what to play, and the play's options as JSON holds them. */
export interface StageCue { play?: string; cue?: string; options: Record<string, unknown> }
/** One play or stop on the clip's clock. `cue` is the index of its cue. */
export interface StageEvent { t: number; kind: 'play' | 'stop'; cue: number }
export interface StageSpec {
  width: number; height: number;
  /** Device pixels drawn per picture pixel: each frame is drawn this many times larger and averaged down. */
  scale: number;
  /**
   * The colour the effects are drawn over, as [r, g, b] bytes, or null for a transparent clip. Drawing over the colour
   * itself, as a game with that backdrop does, keeps every blend exact: 'multiply' and 'screen' depend on what is
   * behind them, which laying a transparent picture over the colour afterwards could not give back.
   */
  background: [number, number, number] | null;
  theme: string; element: string | null; backdrop: 'dark' | 'light'; seed: number; unit: number;
  density: number; reducedMotion: boolean; flashSafe: boolean;
  styles: Record<string, Record<string, unknown>> | null;
  cues: StageCue[];
  /** In the order they happen (tools/lib/video.mjs scheduleOf). */
  events: StageEvent[];
}

/** The clock is never moved more than this far in one go, so the flash limiter decides every flash in its turn. */
const HOP = 30;

const themeOf = (id: string): Theme => {
  const theme = THEMES.find((t) => t.id === id);
  if (!theme) throw new Error(`no theme "${id}" (there are: ${THEMES.map((t) => t.id).join(', ')})`);
  return theme;
};
const elementOf = (id: string): Element => {
  const element = ELEMENTS.find((e) => e.id === id);
  if (!element) throw new Error(`no element "${id}" (there are: ${ELEMENTS.map((e) => e.id).join(', ')})`);
  return element;
};

/** A style as JSON holds it, as the player takes it: a theme named by id becomes that theme. */
function styleOf(style: Record<string, unknown>): Styling {
  return typeof style.theme === 'string' ? { ...style, theme: themeOf(style.theme) } as Styling : style as Styling;
}

/** A cue's options as the player takes them: a theme and an element named by id become the things themselves. */
function playOptions(options: Record<string, unknown>): PlayOptions {
  const o = styleOf(options) as PlayOptions;
  return typeof options.element === 'string' ? { ...o, element: elementOf(options.element) } : o;
}

function playerOptions(spec: StageSpec, on: VfxOptions['on']): VfxOptions {
  const styles: Record<string, Styling> = {};
  for (const [id, style] of Object.entries(spec.styles ?? {})) styles[id] = styleOf(style);
  return {
    theme: themeOf(spec.theme), element: spec.element === null ? null : elementOf(spec.element), effects: EFFECTS, events: BINDINGS,
    ...(spec.styles ? { styles } : {}),
    seed: spec.seed, unit: spec.unit, yDown: true, backdrop: spec.backdrop, density: spec.density,
    reducedMotion: spec.reducedMotion, flashSafe: spec.flashSafe, sceneImage: false, on,
  };
}

/** Start the play or make the stop of one event, as a game would at that moment. */
function apply(vfx: VfxPlayer, spec: StageSpec, handles: (Handle | undefined)[], e: StageEvent): void {
  const cue = spec.cues[e.cue];
  if (!cue) return;
  if (e.kind === 'stop') {
    handles[e.cue]?.stop();
    return;
  }
  const options = playOptions(cue.options);
  handles[e.cue] = cue.play !== undefined ? vfx.play(cue.play, options) : vfx.cue(cue.cue ?? '', options);
}

function base64(bytes: Uint8Array): string {
  // The browser's own encoder where there is one: it takes under a millisecond for a 1280 x 720 frame, and the loop
  // below takes about ninety.
  const own = (bytes as Uint8Array & { toBase64?: () => string }).toBase64;
  if (typeof own === 'function') return own.call(bytes);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

class Session {
  readonly spec: StageSpec;
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly renderer: Gl2Renderer;
  readonly warnings: string[] = [];
  private vfx: VfxPlayer;
  private handles: (Handle | undefined)[] = [];
  /** The next event of spec.events the clock has not reached. */
  private next = 0;
  private readonly raw: Uint8Array;
  private readonly sum: Uint32Array;

  constructor(spec: StageSpec) {
    this.spec = spec;
    this.canvas = document.createElement('canvas');
    this.canvas.width = spec.width * spec.scale;
    this.canvas.height = spec.height * spec.scale;
    // The same context a game's own canvas gets (hosts/canvas.ts).
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('This browser gave no WebGL2 context.');
    this.gl = gl;
    this.renderer = createGl2Renderer(gl);
    this.raw = new Uint8Array(this.canvas.width * this.canvas.height * 4);
    this.sum = new Uint32Array(spec.width * spec.height * 4);
    this.vfx = this.fresh();
  }

  private fresh(): VfxPlayer {
    this.handles = [];
    this.next = 0;
    return createVfx(playerOptions(this.spec, { warn: (message) => { if (!this.warnings.includes(message)) this.warnings.push(message); } }));
  }

  /** Forget everything played: the next frame is drawn by a new player walked from the start of the clip. */
  reset(): void {
    this.vfx.clear();
    this.vfx = this.fresh();
  }

  private hop(t: number): void {
    while (t - this.vfx.time > HOP) this.vfx.setTime(this.vfx.time + HOP);
    this.vfx.setTime(t);
  }

  /** Put the clock at `t`, having started every play and made every stop up to it, each at its own moment. */
  seek(t: number): void {
    if (t < this.vfx.time) this.reset();
    const events = this.spec.events;
    for (let e = events[this.next]; e && e.t <= t; e = events[this.next]) {
      this.hop(e.t);
      apply(this.vfx, this.spec, this.handles, e);
      this.next += 1;
    }
    this.hop(t);
  }

  private draw(): void {
    const { gl, canvas, spec } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const bg = spec.background;
    if (bg) gl.clearColor(bg[0] / 255, bg[1] / 255, bg[2] / 255, 1);
    else gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.renderer.draw(this.vfx.frame(), { viewProj: ortho2d(spec.width, spec.height), width: canvas.width, height: canvas.height, pixelRatio: spec.scale, scene: null });
  }

  /**
   * One frame: the picture at each of `times` (ascending), averaged, and each block of scale x scale device pixels
   * averaged into one. Premultiplied RGBA as the renderer made it (opaque when the clip has a background colour), top
   * row first. With one moment and scale 1 the bytes are the renderer's own, untouched.
   */
  shot(times: readonly number[]): Uint8Array {
    const { gl, spec, raw, sum } = this;
    const w = spec.width;
    const h = spec.height;
    const s = spec.scale;
    const bw = w * s;
    const out = new Uint8Array(w * h * 4);
    if (times.length === 1 && s === 1) {
      this.seek(times[0] ?? 0);
      this.draw();
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      for (let y = 0; y < h; y += 1) out.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      return out;
    }
    sum.fill(0);
    for (const t of times) {
      this.seek(t);
      this.draw();
      gl.readPixels(0, 0, bw, h * s, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      for (let by = 0; by < h * s; by += 1) {
        // WebGL reads the bottom row first.
        const row = (h - 1 - Math.floor(by / s)) * w * 4;
        const from = by * bw * 4;
        for (let bx = 0; bx < bw; bx += 1) {
          const o = row + Math.floor(bx / s) * 4;
          const i = from + bx * 4;
          sum[o] = (sum[o] ?? 0) + (raw[i] ?? 0);
          sum[o + 1] = (sum[o + 1] ?? 0) + (raw[i + 1] ?? 0);
          sum[o + 2] = (sum[o + 2] ?? 0) + (raw[i + 2] ?? 0);
          sum[o + 3] = (sum[o + 3] ?? 0) + (raw[i + 3] ?? 0);
        }
      }
    }
    const n = times.length * s * s;
    const half = n >> 1;
    for (let i = 0; i < out.length; i += 1) out[i] = Math.floor(((sum[i] ?? 0) + half) / n);
    return out;
  }

  close(): void {
    this.vfx.clear();
    this.renderer.dispose();
    // Browsers keep only a handful of WebGL contexts alive; give this one back at once.
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

let session: Session | null = null;
const open = (): Session => {
  if (!session) throw new Error('no timeline is open: call __video.open(spec) first');
  return session;
};

/** What was heard, for the report. `chunks`: interleaved 16-bit samples, little-endian, in base64 pieces. */
export interface Sound { rate: number; channels: number; samples: number; events: number; dropped: number; peak: number; rms: number; chunks: string[]; warnings: string[] }

/**
 * The clip's sound. The timeline is played once through with update() in steps of `step` seconds, as a game plays it,
 * and every sound the effects ask for is written down with the clock's time; then the built-in synthesiser
 * (hosts/sound.ts) plays them into an OfflineAudioContext at those times. A sound starts on the audio block
 * (128 samples) at or after the step it was asked in, and the synthesiser's limiter looks 5 ms ahead as it does in a
 * game: with the default step a sound is heard 5 to 10 ms after its moment in the picture, less than one frame at
 * 60 frames a second. The synthesiser draws its noise from the sound's own id, so the same clip sounds the same twice.
 */
async function sound(spec: StageSpec, duration: number, rate: number, step: number): Promise<Sound> {
  const warnings: string[] = [];
  const log: { t: number; play?: SoundEvent; stop?: number }[] = [];
  const handles: (Handle | undefined)[] = [];
  const vfx = createVfx(playerOptions(spec, {
    sound: (e) => { log.push({ t: vfx.time, play: { ...e } }); },
    soundStop: (id) => { log.push({ t: vfx.time, stop: id }); },
    warn: (message) => { if (!warnings.includes(message)) warnings.push(message); },
  }));
  const events = spec.events;
  let next = 0;
  const due = (): void => {
    for (let e = events[next]; e && e.t <= vfx.time + 1e-9; e = events[next]) {
      apply(vfx, spec, handles, e);
      next += 1;
    }
  };
  due();
  // Whole steps counted from zero, with the clock landing on each play and stop on the way.
  for (let k = 1; vfx.time < duration - 1e-9; ) {
    const stepEnd = Math.min(duration, k * step);
    const eventAt = events[next]?.t ?? Infinity;
    const to = Math.min(stepEnd, eventAt);
    if (to > vfx.time) vfx.update(to - vfx.time);
    due();
    if (to >= stepEnd) k += 1;
  }
  vfx.clear();
  if (log.some((x) => x.play?.asset)) warnings.push("OpenVFX: a style swaps in the game's own audio (Styling.sounds with a url or a buffer). A timeline file cannot hold one, so the built-in sound plays in its place.");

  const length = Math.max(1, Math.ceil(duration * rate));
  const ctx = new OfflineAudioContext(2, length, rate);
  const synth = createSynth({ context: ctx, warn: (message) => { if (!warnings.includes(message)) warnings.push(message); } });
  const BLOCK = 128;
  const blocks = new Map<number, typeof log>();
  for (const entry of log) {
    const block = Math.max(0, Math.ceil((entry.t * rate) / BLOCK - 1e-6));
    const list = blocks.get(block);
    if (list) list.push(entry);
    else blocks.set(block, [entry]);
  }
  const run = (list: typeof log): void => {
    for (const entry of list) {
      if (entry.play) {
        const { asset: _asset, ...event } = entry.play;
        synth.play(event);
      } else if (entry.stop !== undefined) synth.stop(entry.stop);
    }
  };
  let dropped = 0;
  for (const [block, list] of [...blocks].sort((a, b) => a[0] - b[0])) {
    if (block === 0) run(list);
    else if (block * BLOCK >= length) dropped += list.length;
    else {
      void ctx.suspend((block * BLOCK) / rate).then(() => {
        run(list);
        return ctx.resume();
      }).catch((error: unknown) => {
        dropped += list.length;
        warnings.push(`OpenVFX: a sound at ${((block * BLOCK) / rate).toFixed(3)} s could not be placed (${error instanceof Error ? error.message : String(error)}).`);
      });
    }
  }
  const buffer = await ctx.startRendering();
  synth.dispose();
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  const pcm = new Int16Array(length * 2);
  let peak = 0;
  let energy = 0;
  for (let i = 0; i < length; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i] ?? 0));
    const r = Math.max(-1, Math.min(1, right[i] ?? 0));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    energy += l * l + r * r;
    pcm[i * 2] = Math.round(l * 32767);
    pcm[i * 2 + 1] = Math.round(r * 32767);
  }
  const bytes = new Uint8Array(pcm.buffer);
  const chunks: string[] = [];
  // A multiple of three bytes a piece, so the pieces decode one by one and join end to end.
  const PIECE = 3 * 256 * 1024;
  for (let i = 0; i < bytes.length; i += PIECE) chunks.push(base64(bytes.subarray(i, i + PIECE)));
  return { rate, channels: 2, samples: length, events: log.filter((x) => x.play).length, dropped, peak, rms: Math.sqrt(energy / (length * 2)), chunks, warnings };
}

function gpu(): string {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'no WebGL2';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}

const api = {
  /** Open a timeline. Returns what draws it and the effects in this page. */
  open(spec: StageSpec): { gpu: string; effects: string[] } {
    session?.close();
    session = new Session(spec);
    return { gpu: gpu(), effects: EFFECTS.map((e) => e.id) };
  },
  /** Frames, each given as the moments it averages (ascending). Premultiplied RGBA, top row first, in base64. */
  frames(list: number[][]): string[] {
    const s = open();
    return list.map((times) => base64(s.shot(times)));
  },
  /** Forget everything played, so the next frame is drawn by a new player walked from the start of the clip. */
  reset(): void {
    open().reset();
  },
  /** What the player warned about so far, once each. */
  warnings(): string[] {
    return [...open().warnings];
  },
  sound(duration: number, rate = 48000, step = 1 / 480): Promise<Sound> {
    return sound(open().spec, duration, rate, step);
  },
  close(): void {
    session?.close();
    session = null;
  },
};

declare global {
  interface Window { __video: typeof api }
}
window.__video = api;
