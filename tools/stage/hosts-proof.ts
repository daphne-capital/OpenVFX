// Test plumbing shared by the example games under examples/: the deterministic proof mode that tools/hosts-check.mjs
// drives with ?proof=1. In proof mode a game keeps drawing every frame but stops its own simulation and its effects
// clock; the checker then seeks, steps, moves the camera and resizes through window.__proof and takes screenshots.
// A game copied from an example can drop this import and every line that mentions `proof`.
import type { Vfx } from '../../core/player.ts';
import type { Handle, HostCallbacks, PlayOptions, Theme } from '../../core/types.ts';
import { THEMES } from '../../themes/index.ts';
import { Script } from './hosts-script.ts';
import type { Action, ScriptResult } from './hosts-script.ts';

export interface ProofSettings {
  /** ?proof=1: deterministic mode for the checker. */
  proof: boolean;
  /** ?vfx=0: do not mount OpenVFX at all, for the state-leak comparison. */
  mount: boolean;
  theme: Theme;
  /** ?w= and ?h=: the game view in CSS pixels. */
  width: number;
  height: number;
  /** ?scene=plain: draw only the plain background, so effects can be compared with the reference host. */
  scene: 'plain' | 'sprites';
}

export function readSettings(defaults: { width: number; height: number }): ProofSettings {
  const q = new URLSearchParams(location.search);
  const first = THEMES[0];
  if (!first) throw new Error('OpenVFX: no themes');
  const num = (name: string, fallback: number): number => {
    const v = Number(q.get(name));
    return Number.isFinite(v) && v > 0 ? v : fallback;
  };
  return {
    proof: q.get('proof') === '1',
    mount: q.get('vfx') !== '0',
    theme: THEMES.find((t) => t.id === q.get('theme')) ?? first,
    width: num('w', defaults.width),
    height: num('h', defaults.height),
    scene: q.get('scene') === 'plain' ? 'plain' : 'sprites',
  };
}

/** The plain background every example draws in proof mode, and the reference host draws under its effects. */
export const PLAIN_BG = '#11131b';
/** Colour of the position marker the checker asks a game to draw. Chosen because no theme uses it. */
export const MARKER = '#ff00ff';

export interface LogEntry {
  kind: 'sound' | 'soundStop' | 'feel' | 'signal';
  /** Effects-clock time of the call, relative to the last reset. */
  t: number;
  name: string;
  id: number;
  loop?: boolean;
  pitch?: number;
  volume?: number;
  shake?: number;
  hitstop?: number;
  zoom?: number;
  x?: number;
  y?: number;
  z?: number;
}

const state = { base: 0, log: [] as LogEntry[] };

/** Wrap a game's callbacks so proof mode also records every call with its time. */
export function recordCallbacks(on: HostCallbacks, vfx: () => Vfx | null): HostCallbacks {
  const t = (): number => (vfx()?.time ?? 0) - state.base;
  return {
    ...on,
    sound(e) {
      on.sound?.(e);
      state.log.push({ kind: 'sound', t: t(), name: e.name, id: e.id, loop: e.loop, pitch: e.pitch, volume: e.volume, x: e.x, y: e.y, z: e.z });
    },
    soundStop(id) {
      on.soundStop?.(id);
      state.log.push({ kind: 'soundStop', t: t(), name: '', id });
    },
    feel(e) {
      on.feel?.(e);
      state.log.push({ kind: 'feel', t: t(), name: 'feel', id: 0, shake: e.shake, hitstop: e.hitstop, zoom: e.zoom, x: e.x, y: e.y, z: e.z });
    },
    signal(e) {
      on.signal?.(e);
      state.log.push({ kind: 'signal', t: t(), name: e.name, id: e.id });
    },
  };
}

export interface Point { x: number; y: number; z?: number }
/** `rotation` (2D games, radians, about the screen centre) and `orbit` (the 3D game) are only sent to games that have them. */
export interface ProofCamera { x: number; y: number; zoom: number; rotation?: number; orbit?: number }

/** What a game hands to installProof: its own, engine-specific answers. */
export interface ProofGame {
  host: string;
  engine: string;
  /** Player options that decide where things land, so the checker can rebuild the same player in Node. */
  options: { unit: number; yDown: boolean; groundSquash: number };
  reduced: boolean;
  vfx(): Vfx | null;
  scene(mode: 'plain' | 'sprites'): void;
  /** The world point under a CSS pixel of the game view, found with the engine's own inverse camera. */
  world(sx: number, sy: number): Point;
  camera(c: ProofCamera): void;
  /** Resize the game view to w x h CSS pixels; `css` > 1 then stretches the canvas by CSS alone, if the game allows it. */
  resize(w: number, h: number, css?: number): void;
  marker(at: Point | null): void;
  /** A large opaque sprite of the game, for the draw-order check. */
  block(): Point;
  /** Show or hide that sprite, so the checker can tell exactly which pixels are its. */
  showBlock(visible: boolean): void;
  /** How far the game camera is shaken right now, in CSS pixels, and whether the game has applied a hit-stop since the last reset. */
  feel(): { shake: number; hitstop: boolean };
  /** Undo the game's reactions to callbacks (shake, hit-stop, a palette swapped on a signal), so later screenshots are clean. */
  resetFeel(): void;
  /** Sounds the synth is playing now. */
  voices(): number;
  canvas(): HTMLCanvasElement;
  /** The separate effects canvas, for overlay hosts. */
  overlay(): HTMLCanvasElement | null;
  lastPointer(): Point | null;
  /** 3D games: where the camera is, so the checker can put an effect in front of or behind a box. */
  eye?(): Point;
}

const frames = async (n: number): Promise<void> => {
  for (let i = 0; i < n; i += 1) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
};

const rect = (el: Element): { x: number; y: number; width: number; height: number } => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, width: r.width, height: r.height };
};

export function installProof(game: ProofGame): void {
  const handles: Handle[] = [];
  let scripted: Script | null = null;
  const vfx = (): Vfx => {
    const v = game.vfx();
    if (!v) throw new Error('OpenVFX is not mounted on this page (?vfx=0)');
    return v;
  };
  const api = {
    ready: true,
    info: () => ({
      host: game.host, engine: game.engine, options: game.options, reduced: game.reduced, mounted: game.vfx() !== null,
      dpr: devicePixelRatio, base: state.base,
    }),
    /** Remove every effect and move the clock to a fresh start. Time only ever moves forward between tests, so the
     * flash limiter's history from earlier tests has always expired. */
    async reset(): Promise<void> {
      const v = game.vfx();
      if (v) {
        v.clear();
        state.base = Math.ceil(v.time) + 50;
        v.setTime(state.base);
      }
      handles.length = 0;
      scripted = null;
      state.log.length = 0;
      game.resetFeel();
      await frames(2);
    },
    play(id: string, o: PlayOptions): { index: number; id: number; alive: boolean } {
      const h = vfx().play(id, o);
      handles.push(h);
      return { index: handles.length - 1, id: h.id, alive: h.alive };
    },
    stop(index: number): void {
      handles[index]?.stop();
    },
    /** Run a script (tools/stage/hosts-script.ts) on the game's player; later calls go on with it until reset(). */
    async script(actions: Action[]): Promise<ScriptResult> {
      scripted ??= new Script(vfx(), state.base);
      const r = scripted.run(actions);
      await frames(2);
      return r;
    },
    async seek(t: number): Promise<void> {
      vfx().setTime(state.base + t);
      await frames(2);
    },
    async step(dt: number, n: number): Promise<void> {
      const v = vfx();
      for (let i = 0; i < n; i += 1) v.update(dt);
      await frames(2);
    },
    async camera(c: ProofCamera): Promise<void> {
      game.camera(c);
      await frames(3);
    },
    async resize(w: number, h: number, css?: number): Promise<void> {
      game.resize(w, h, css);
      await frames(4);
    },
    async scene(mode: 'plain' | 'sprites'): Promise<void> {
      game.scene(mode);
      await frames(2);
    },
    async marker(at: Point | null): Promise<void> {
      game.marker(at);
      await frames(2);
    },
    world: (sx: number, sy: number): Point => game.world(sx, sy),
    block: (): Point => game.block(),
    async showBlock(visible: boolean): Promise<void> {
      game.showBlock(visible);
      await frames(2);
    },
    feel: () => game.feel(),
    voices: () => game.voices(),
    log: (): LogEntry[] => state.log.map((e) => ({ ...e })),
    pointer: () => game.lastPointer(),
    eye: () => game.eye?.() ?? null,
    rects() {
      const c = game.canvas();
      const o = game.overlay();
      return {
        canvas: rect(c), canvasBuffer: [c.width, c.height],
        overlay: o ? rect(o) : null, overlayBuffer: o ? [o.width, o.height] : null,
        overlayStyle: o ? { position: getComputedStyle(o).position, pointerEvents: getComputedStyle(o).pointerEvents } : null,
      };
    },
    frames,
  };
  window.__proof = api;
}

declare global {
  interface Window { __proof?: unknown }
}
