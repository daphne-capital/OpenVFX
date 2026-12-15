// Runs inside headless Chrome for tools/bake-check.mjs: the engine proof. Phaser itself is loaded before this script
// (dist/phaser.js of Phaser 4 or Phaser 3), so the same code drives either version through window.Phaser.
// For one baked sheet: load its atlases with Phaser's own loader (this.load.atlas), build animations with this.anims,
// play them on sprites with the documented blend, advance Phaser's clock with game.step to the middle of every frame,
// and compare Phaser's canvas with the library's live render of the same moment over the same background.
import type * as PhaserTypes from 'phaser';
import { close, draw, open } from './bake-stage.ts';
import type { BakeJob } from './bake-stage.ts';

type Rgb = readonly [number, number, number];
type Mode = 'premultiplied' | 'straight' | 'split';
type Variant = 'premultiplied' | 'straight' | 'normal' | 'add';

interface PageRef { image: string; atlas: string }
export interface ProofSheet {
  /** File base name, unique per sheet. */
  name: string;
  /** URL folder the sheet's files are served from. */
  base: string;
  cell: number;
  pivot: { x: number; y: number; u: number; v: number };
  fps: number;
  frames: { name: string; page: number; start: number; duration: number }[];
  pages: Record<Variant, PageRef[]>;
  /** The live reference: a job for the library, and for every frame which session and raw time show the same moment. */
  job: Omit<BakeJob, 'stepped' | 'size' | 'originX' | 'originY'>;
  live: { smooth: boolean; raw: number }[];
}
export interface ProofOptions { margin: number; backgrounds: Record<string, Rgb>; rows: number }
export interface ModeStats {
  /** Worst frame: mean absolute difference per channel, largest difference, share of pixels over 16 levels. */
  mad: number; max: number; over16: number; worst: string;
  /** Frames where Phaser's animation showed a different frame than the sheet's timing says. */
  wrongFrame: string[];
}
export interface ProofResult {
  stats: Record<string, Record<Mode, ModeStats>>;
  png: string;
}

const Phaser = (window as unknown as { Phaser: typeof PhaserTypes }).Phaser;
let game: PhaserTypes.Game | null = null;
let scene: PhaserTypes.Scene | null = null;
let gameSize = 0;

function ctx2d(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  return ctx;
}

const css = (c: Rgb): string => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;

/** One game for the whole page, its loop asleep: every frame is drawn only when game.step is called. */
async function boot(size: number): Promise<{ game: PhaserTypes.Game; scene: PhaserTypes.Scene }> {
  if (game && scene && gameSize === size) return { game, scene };
  if (game) game.destroy(true);
  const made = await new Promise<{ game: PhaserTypes.Game; scene: PhaserTypes.Scene }>((resolve) => {
    const g: PhaserTypes.Game = new Phaser.Game({
      type: Phaser.WEBGL, width: size, height: size, backgroundColor: '#000000', banner: false, autoFocus: false,
      audio: { noAudio: true }, render: { preserveDrawingBuffer: true },
      scene: {
        create(this: PhaserTypes.Scene) {
          resolve({ game: g, scene: this });
        },
      },
    });
  });
  made.game.loop.sleep();
  game = made.game;
  scene = made.scene;
  gameSize = size;
  return made;
}

function info(): { version: string; renderer: string } {
  const renderer = game?.renderer;
  const gl = renderer && 'gl' in renderer ? (renderer as PhaserTypes.Renderer.WebGL.WebGLRenderer).gl : null;
  return { version: Phaser.VERSION, renderer: gl ? `WebGL (${gl instanceof WebGL2RenderingContext ? 'webgl2' : 'webgl1'} context)` : 'Canvas' };
}

function loadAtlases(s: PhaserTypes.Scene, list: { key: string; png: string; atlas: string }[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const failed: string[] = [];
    for (const e of list) s.load.atlas(e.key, e.png, e.atlas);
    s.load.on('loaderror', (file: PhaserTypes.Loader.File) => failed.push(file.key));
    s.load.once('complete', () => {
      s.load.off('loaderror');
      if (failed.length > 0) reject(new Error(`Phaser could not load: ${failed.join(', ')}`));
      else resolve();
    });
    s.load.start();
  });
}

/**
 * Phaser uploads images with premultiplication on (UNPACK_PREMULTIPLY_ALPHA_WEBGL), which is right for ordinary
 * straight-alpha PNGs. The premultiplied sheet already is premultiplied, so turn that off for its textures and upload
 * again; Phaser's NORMAL blend (ONE, ONE_MINUS_SRC_ALPHA) then composites it exactly as the library does.
 */
function usePremultiplied(s: PhaserTypes.Scene, key: string): void {
  for (const src of s.textures.get(key).source) {
    const w = src.glTexture;
    if (!w) throw new Error(`texture ${key} has no WebGL texture`);
    w.pma = false;
    w.update(src.image ?? undefined, src.width, src.height, w.flipY, w.wrapS, w.wrapT, w.minFilter, w.magFilter, w.format);
  }
}

function diff(a: ImageData, b: ImageData, out: ImageData | null): { mad: number; max: number; over16: number } {
  let sum = 0;
  let max = 0;
  let over = 0;
  const n = a.width * a.height;
  for (let i = 0; i < n; i += 1) {
    let big = false;
    for (let c = 0; c < 3; c += 1) {
      const d = Math.abs((a.data[i * 4 + c] ?? 0) - (b.data[i * 4 + c] ?? 0));
      sum += d;
      if (d > 16) big = true;
      if (d > max) max = d;
      if (out) out.data[i * 4 + c] = Math.min(255, d * 8);
    }
    if (out) out.data[i * 4 + 3] = 255;
    if (big) over += 1;
  }
  return { mad: sum / (n * 3), max, over16: over / n };
}

/** Prove one sheet. */
async function prove(sheet: ProofSheet, o: ProofOptions): Promise<ProofResult> {
  const size = sheet.cell + 2 * o.margin;
  const { game: g, scene: s } = await boot(size);
  const keyOf = (variant: Variant, page: number): string => `${sheet.name}|${variant}|${page}`;
  const variants: Variant[] = ['premultiplied', 'straight', 'normal', 'add'];
  const entries = variants.flatMap((v) => sheet.pages[v].map((p, i) => ({ key: keyOf(v, i), png: `${sheet.base}${p.image}`, atlas: `${sheet.base}${p.atlas}` })));
  await loadAtlases(s, entries);
  sheet.pages.premultiplied.forEach((_, i) => usePremultiplied(s, keyOf('premultiplied', i)));

  // One animation per variant, every frame with its own duration (Phaser: a frame's duration replaces 1000 / frameRate).
  const animOf = (v: Variant): string => `${sheet.name}|${v}`;
  for (const v of variants) {
    s.anims.create({
      key: animOf(v), frameRate: sheet.fps, repeat: 0,
      frames: sheet.frames.map((f) => ({ key: keyOf(v, f.page), frame: f.name, duration: f.duration * 1000 })),
    });
  }
  const x = o.margin + sheet.pivot.x;
  const y = o.margin + sheet.pivot.y;
  const first = sheet.frames[0];
  if (!first) throw new Error('sheet has no frames');
  const sprites: Record<Variant, PhaserTypes.GameObjects.Sprite> = {
    premultiplied: s.add.sprite(x, y, keyOf('premultiplied', 0), first.name),
    straight: s.add.sprite(x, y, keyOf('straight', 0), first.name),
    normal: s.add.sprite(x, y, keyOf('normal', 0), first.name),
    add: s.add.sprite(x, y, keyOf('add', 0), first.name),
  };
  for (const v of variants) sprites[v].setOrigin(sheet.pivot.u, sheet.pivot.v).setBlendMode(v === 'add' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL).setVisible(false);
  const modes: Record<Mode, Variant[]> = { premultiplied: ['premultiplied'], straight: ['straight'], split: ['normal', 'add'] };

  // The live reference sessions: the theme as it plays, and a smooth one for frames off the theme's steps.
  const real = open({ ...sheet.job, size, originX: x, originY: y, stepped: true });
  const smooth = sheet.live.some((l) => l.smooth) ? open({ ...sheet.job, size, originX: x, originY: y, stepped: false }) : null;
  const grab = (source: CanvasImageSource, bg: Rgb): ImageData => {
    const ctx = ctx2d(size, size);
    ctx.fillStyle = css(bg);
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(source, 0, 0);
    return ctx.getImageData(0, 0, size, size);
  };

  const stats: Record<string, Record<Mode, ModeStats>> = {};
  const n = sheet.frames.length;
  const pick = new Set<number>(Array.from({ length: Math.min(o.rows, n) }, (_, i) => Math.round((i * (n - 1)) / Math.max(1, Math.min(o.rows, n) - 1))));
  const keep: Record<string, Map<number, Record<'live' | Mode, ImageData>>> = {};
  try {
    for (const [bgName, bg] of Object.entries(o.backgrounds)) {
      s.cameras.main.setBackgroundColor(css(bg));
      const live = sheet.frames.map((_, i) => {
        const l = sheet.live[i];
        if (!l) throw new Error(`no live time for frame ${i}`);
        const session = l.smooth && smooth !== null ? smooth : real;
        return grab(draw(session, l.raw), bg);
      });
      const shots = new Map<number, Record<'live' | Mode, ImageData>>();
      stats[bgName] = {} as Record<Mode, ModeStats>;
      for (const mode of Object.keys(modes) as Mode[]) {
        const on = modes[mode];
        for (const v of variants) sprites[v].setVisible(on.includes(v));
        for (const v of on) sprites[v].play(animOf(v));
        const st: ModeStats = { mad: 0, max: 0, over16: 0, worst: '', wrongFrame: [] };
        let clock = 0;
        sheet.frames.forEach((f, i) => {
          const target = (f.start + f.duration / 2) * 1000;
          g.step(10000 + target, target - clock);
          clock = target;
          for (const v of on) {
            const shown = sprites[v].anims.currentFrame?.textureFrame;
            if (shown !== f.name) st.wrongFrame.push(`${f.name} showed ${String(shown)}`);
          }
          const shot = grab(g.canvas, bg);
          const truth = live[i];
          if (!truth) return;
          const d = diff(truth, shot, null);
          if (d.mad > st.mad) { st.mad = d.mad; st.worst = f.name; }
          st.max = Math.max(st.max, d.max);
          st.over16 = Math.max(st.over16, d.over16);
          if (pick.has(i)) {
            const row = shots.get(i) ?? ({ live: truth } as Record<'live' | Mode, ImageData>);
            row[mode] = shot;
            shots.set(i, row);
          }
        });
        for (const v of on) sprites[v].stop();
        stats[bgName][mode] = st;
      }
      keep[bgName] = shots;
    }
  } finally {
    for (const v of variants) sprites[v].destroy();
    for (const v of variants) s.anims.remove(animOf(v));
    for (const e of entries) s.textures.remove(e.key);
    close(real);
    if (smooth !== null) close(smooth);
  }

  // Contact sheet: per background, live | Phaser premultiplied | diff x8 | Phaser straight | diff x8.
  const labelH = 16;
  const bgs = Object.keys(o.backgrounds);
  const cols = 5;
  const sheetCtx = ctx2d(bgs.length * cols * size, labelH + pick.size * (size + labelH));
  sheetCtx.fillStyle = '#000';
  sheetCtx.fillRect(0, 0, sheetCtx.canvas.width, sheetCtx.canvas.height);
  sheetCtx.font = '11px Consolas, monospace';
  sheetCtx.textBaseline = 'middle';
  const put = (img: ImageData, col: number, row: number): void => sheetCtx.putImageData(img, col * size, labelH + row * (size + labelH) + labelH);
  bgs.forEach((bgName, b) => {
    sheetCtx.fillStyle = '#cfd6e4';
    sheetCtx.fillText(`${bgName}: live | Phaser ${info().version} premultiplied | diff x8 | straight | diff x8`, b * cols * size + 4, labelH / 2);
    [...pick].sort((p, q) => p - q).forEach((i, row) => {
      const shots = keep[bgName]?.get(i);
      if (!shots) return;
      const f = sheet.frames[i];
      sheetCtx.fillStyle = '#1d2230';
      sheetCtx.fillRect(b * cols * size, labelH + row * (size + labelH), cols * size, labelH);
      sheetCtx.fillStyle = '#cfd6e4';
      const dp = new ImageData(size, size);
      const ds = new ImageData(size, size);
      const a = diff(shots.live, shots.premultiplied, dp);
      const c = diff(shots.live, shots.straight, ds);
      sheetCtx.fillText(`${f?.name ?? i}  premul max ${a.max}  straight mean ${c.mad.toFixed(2)} max ${c.max}`, b * cols * size + 4, labelH + row * (size + labelH) + labelH / 2);
      put(shots.live, b * cols, row);
      put(shots.premultiplied, b * cols + 1, row);
      put(dp, b * cols + 2, row);
      put(shots.straight, b * cols + 3, row);
      put(ds, b * cols + 4, row);
    });
  });
  return { stats, png: sheetCtx.canvas.toDataURL('image/png') };
}

const api = { prove, info, boot: async (size: number) => { await boot(size); return info(); } };

declare global {
  interface Window { __phaserSheet: typeof api }
}
window.__phaserSheet = api;
