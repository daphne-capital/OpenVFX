// Runs in headless Chrome for tools/bridge-check.mjs: proves the Canvas 2D bridge draws in the game's own
// coordinates, that warps bend the game's picture through it, and that the feel helper and play signals work.
import { PICTURE_MARK, Place } from '../../core/frame.ts';
import { createVfx } from '../../core/player.ts';
import { EFFECTS } from '../../effects/index.ts';
import { createCanvas2dBridge } from '../../hosts/canvas2d.ts';
import { createFeel } from '../../hosts/feel.ts';
import { THEMES } from '../../themes/index.ts';

type Ctx = CanvasRenderingContext2D;
interface Shot { px: Uint8ClampedArray; w: number; h: number; url: string }

function theme(id: string) {
  const t = THEMES.find((x) => x.id === id) ?? THEMES[0];
  if (!t) throw new Error('no themes');
  return t;
}

/** The game's picture: a checked floor with coloured blocks, drawn in whatever coordinates the context has. */
function world(ctx: Ctx, w: number, h: number): void {
  for (let y = 0; y < h; y += 20) {
    for (let x = 0; x < w; x += 20) {
      ctx.fillStyle = (x / 20 + y / 20) % 2 === 0 ? '#26304a' : '#3a4868';
      ctx.fillRect(x, y, 20, 20);
    }
  }
  ctx.fillStyle = '#c8553d'; ctx.fillRect(60, 40, 24, 24);
  ctx.fillStyle = '#3d9c6a'; ctx.fillRect(230, 50, 24, 24);
  ctx.fillStyle = '#d0a13a'; ctx.fillRect(90, 120, 24, 24);
  ctx.fillStyle = '#7a5cc0'; ctx.fillRect(220, 118, 24, 24);
}

interface Setup {
  effect: string; theme: string; t: number; x: number; y: number;
  /** Drawing-buffer size. */
  bw: number; bh: number;
  /** The game's transform while it draws the world and the effects. */
  transform?: [number, number, number, number, number, number];
  /** Use the older fixed form: host size and pixel ratio given, the transform ignored. */
  fixed?: { w: number; h: number; ratio: number };
  scene?: boolean;
  bare?: boolean;
  /** Put the canvas on the page at this many buffer pixels per CSS pixel, as a game on a dense screen does. */
  dense?: number;
}

function shoot(o: Setup): Shot {
  const canvas = document.createElement('canvas');
  canvas.width = o.bw;
  canvas.height = o.bh;
  if (o.dense) {
    // The bridge reads the screen's pixel density from the canvas's CSS size, so the canvas has to be laid out.
    canvas.style.cssText = `position:absolute;left:0;top:0;width:${o.bw / o.dense}px;height:${o.bh / o.dense}px`;
    document.body.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  const def = EFFECTS.find((e) => e.id === o.effect);
  if (!def) throw new Error(`unknown effect ${o.effect}`);
  const fx = createVfx({ theme: theme(o.theme), effects: EFFECTS, unit: 24, yDown: true, seed: 3, sceneImage: o.scene === true });
  const bridge = createCanvas2dBridge();
  fx.play(def, { x: o.x, y: o.y, seed: 1 });
  fx.setTime(o.t);
  ctx.save();
  if (o.transform) ctx.setTransform(...o.transform);
  if (!o.bare) world(ctx, 320, 180);
  if (o.fixed) bridge.draw(ctx, fx, o.fixed.w, o.fixed.h, o.fixed.ratio);
  else bridge.draw(ctx, fx);
  ctx.restore();
  const px = ctx.getImageData(0, 0, o.bw, o.bh).data;
  bridge.dispose();
  canvas.remove();
  return { px, w: o.bw, h: o.bh, url: canvas.toDataURL('image/png') };
}

function differ(a: Shot, b: Shot): { mean: number; max: number; over8: number } {
  if (a.w !== b.w || a.h !== b.h) return { mean: 255, max: 255, over8: 1 };
  let sum = 0;
  let max = 0;
  let over = 0;
  for (let i = 0; i < a.px.length; i += 4) {
    const d = Math.max(Math.abs((a.px[i] ?? 0) - (b.px[i] ?? 0)), Math.abs((a.px[i + 1] ?? 0) - (b.px[i + 1] ?? 0)), Math.abs((a.px[i + 2] ?? 0) - (b.px[i + 2] ?? 0)));
    sum += d;
    if (d > max) max = d;
    if (d > 8) over += 1;
  }
  const n = a.px.length / 4;
  return { mean: Number((sum / n).toFixed(4)), max, over8: Number((over / n).toFixed(5)) };
}

/** Same effect, same place on screen, reached four ways. Every way must give the reference picture. */
function coordinates(effect: string, themeId: string, t: number) {
  const base = { effect, theme: themeId, t };
  // Reference: the fixed form at pixel ratio 2, host space 320 x 180.
  const ref = shoot({ ...base, x: 160, y: 90, bw: 640, bh: 360, transform: [2, 0, 0, 2, 0, 0], fixed: { w: 320, h: 180, ratio: 2 } });
  // 1. The game scales its context by 2 (a dense screen) and draws effects in the same coordinates.
  const scaled = shoot({ ...base, x: 160, y: 90, bw: 640, bh: 360, transform: [2, 0, 0, 2, 0, 0], dense: 2 });
  // 2. A plain canvas with no transform, at the same buffer size: host space is the buffer, so everything doubles.
  // 3. A scrolling camera: the world is drawn shifted, and the effect is at a world position.
  const camRef = shoot({ ...base, x: 160, y: 90, bw: 640, bh: 360, transform: [2, 0, 0, 2, 0, 0], fixed: { w: 320, h: 180, ratio: 2 }, bare: true });
  const cam = shoot({ ...base, x: 260, y: 140, bw: 640, bh: 360, transform: [2, 0, 0, 2, -200, -100], bare: true, dense: 2 });
  // 4. No transform at ratio 1 against the fixed form at ratio 1.
  const oneRef = shoot({ ...base, x: 160, y: 90, bw: 320, bh: 180, fixed: { w: 320, h: 180, ratio: 1 } });
  const one = shoot({ ...base, x: 160, y: 90, bw: 320, bh: 180 });
  return { scaled: differ(ref, scaled), camera: differ(camRef, cam), plain: differ(oneRef, one), picture: scaled.url };
}

/** The explosion over the game's picture, with and without the scene image handed over. */
function warp(themeId: string, t: number) {
  const base = { effect: 'explosion.blast', theme: themeId, t, x: 160, y: 90, bw: 640, bh: 360, transform: [2, 0, 0, 2, 0, 0] as Setup['transform'] };
  const off = shoot({ ...base });
  const on = shoot({ ...base, scene: true });
  // Where the two differ, and how far from the blast: the ripple is a ring, so the middle must be untouched.
  let near = 0;
  let ring = 0;
  let far = 0;
  for (let y = 0; y < on.h; y += 1) {
    for (let x = 0; x < on.w; x += 1) {
      const i = (y * on.w + x) * 4;
      const d = Math.max(Math.abs((on.px[i] ?? 0) - (off.px[i] ?? 0)), Math.abs((on.px[i + 1] ?? 0) - (off.px[i + 1] ?? 0)), Math.abs((on.px[i + 2] ?? 0) - (off.px[i + 2] ?? 0)));
      if (d <= 12) continue;
      const r = Math.hypot(x - 320, y - 180) / 48;
      if (r < 0.6) near += 1;
      else if (r <= 4.2) ring += 1;
      else far += 1;
    }
  }
  return { near, ring, far, withScene: on.url, without: off.url };
}

/** A transition tells the play that started it when the screen is covered; stop() between updates still sends its events. */
function signals() {
  const log: string[] = [];
  const fx = createVfx({ theme: theme('neon'), effects: EFFECTS, unit: 24, yDown: true, on: { signal: (e) => log.push(`all:${e.name}`), sound: (e) => log.push(`sound:${e.name}`) } });
  fx.play('transition.iris', { x: 0, y: 0, onSignal: (name) => log.push(`play:${name}`) });
  for (let i = 0; i < 180; i += 1) fx.update(1 / 60);
  const loop = fx.play('portal.swirl', { x: 0, y: 0 });
  for (let i = 0; i < 30; i += 1) fx.update(1 / 60);
  const before = log.length;
  loop.stop();
  for (let i = 0; i < 90; i += 1) fx.update(1 / 60);
  return { log, afterStop: log.slice(before) };
}

/** The feel helper: an explosion shakes and freezes, then everything returns to rest. */
function feel() {
  const helper = createFeel({ seed: 5 });
  const fx = createVfx({ theme: theme('neon'), effects: EFFECTS, unit: 24, yDown: true, on: { ...helper.callbacks } });
  fx.play('explosion.blast', { x: 0, y: 0 });
  let peak = 0;
  let frozen = 0;
  let restAt = -1;
  for (let i = 0; i < 120; i += 1) {
    const f = helper.update(1 / 60);
    fx.update(f.frozen ? 0 : 1 / 60);
    peak = Math.max(peak, Math.hypot(f.x, f.y));
    if (f.frozen) frozen += 1;
    if (restAt < 0 && i > 5 && f.x === 0 && f.y === 0 && !f.frozen) restAt = i;
  }
  const again = createFeel({ seed: 5 });
  again.add({ shake: 0.5 });
  const twin = createFeel({ seed: 5 });
  twin.add({ shake: 0.5 });
  let same = true;
  for (let i = 0; i < 30; i += 1) {
    const a = again.update(1 / 60);
    const ax = a.x;
    const b = twin.update(1 / 60);
    if (ax !== b.x) same = false;
  }
  const reduced = createFeel();
  const calm = createVfx({ theme: theme('neon'), effects: EFFECTS, unit: 24, yDown: true, reducedMotion: true, on: { ...reduced.callbacks } });
  calm.play('explosion.blast', { x: 0, y: 0 });
  let calmPeak = 0;
  for (let i = 0; i < 60; i += 1) {
    const f = reduced.update(1 / 60);
    calm.update(1 / 60);
    calmPeak = Math.max(calmPeak, Math.hypot(f.x, f.y));
  }
  return { peak: Number(peak.toFixed(2)), frozenFrames: frozen, restAt, same, calmPeak };
}

/** Run with context creation blocked. Use a real play first, then sample individual frame primitives. */
async function fallback() {
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 140;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const fx = createVfx({ theme: theme('neon'), effects: EFFECTS, unit: 24, yDown: true, seed: 3 });
  const bridge = createCanvas2dBridge();
  const ready = bridge.warm(fx);
  const report = await ready;
  const warm = ready === bridge.warm(fx) && report.asked === 0 && report.built === 0 && !report.failed.length;
  fx.play('pickup.coin', { x: 60, y: 30, text: '+25', seed: 1 });
  fx.setTime(0.14);
  ctx.setTransform(1.5, 0, 0, 1.5, 30, 35);
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#123456';
  ctx.beginPath();
  ctx.rect(1, 1, 4, 4);
  bridge.draw(ctx, fx);
  const calls = bridge.calls;
  const m = ctx.getTransform();
  const state = m.a === 1.5 && m.d === 1.5 && m.e === 30 && m.f === 35 && ctx.fillStyle === '#123456'
    && ctx.globalAlpha === 0.6 && ctx.isPointInPath(34, 39) && !ctx.isPointInPath(80, 80);
  const pixels = () => ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const visible = () => pixels().filter((x, i) => i % 4 === 3 && x > 8).length;
  const count = visible();
  const picture = canvas.toDataURL();
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  fx.clear();
  bridge.draw(ctx, fx);
  const empty = !bridge.calls && !visible();

  // A scene swap must still cover the screen when the GPU shader is unavailable.
  const iris = EFFECTS.find((e) => e.id === 'transition.iris')!;
  ctx.globalAlpha = 1;
  fx.play(iris, { x: 120, y: 70 });
  fx.setTime(iris.duration / 2);
  bridge.draw(ctx, fx);
  const covered = visible() === canvas.width * canvas.height;
  fx.clear();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // A sprite cut from an atlas, tinted and clipped. Test both the world transform and the fixed form.
  const atlas = document.createElement('canvas');
  atlas.width = 4;
  atlas.height = 2;
  const src = atlas.getContext('2d')!;
  src.fillStyle = '#fff';
  src.fillRect(2, 0, 2, 2);
  const frame = fx.frame();
  const still = { ...fx, frame: () => frame };
  const place = new Place();
  place.fyy = -1;
  frame.tex = { image: atlas, region: [2, 0, 2, 2], tint: true };
  frame.clip = { circle: true, cx: 20, cy: 20, hx: 5, hy: 5, invert: false, soft: 0 };
  frame.mark(place, 20, 20, 0, 12, 1, 0, PICTURE_MARK, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0);
  ctx.translate(70, 10);
  const sample = (x: number, y: number) => ctx.getImageData(x, y, 1, 1).data;
  bridge.draw(ctx, still, 120, 70, 2);
  const centre = sample(40, 40);
  const clipped = centre[0] === 0 && centre[1] === 255 && centre[3] === 255 && sample(56, 40)[3] === 0;
  ctx.clearRect(-70, -10, canvas.width, canvas.height);
  frame.clip.invert = true;
  bridge.draw(ctx, still);
  const moved = sample(90, 30)[3] === 0 && sample(98, 30)[3] === 255 && sample(40, 40)[3] === 0;
  ctx.clearRect(-70, -10, canvas.width, canvas.height);
  frame.clip.invert = false;
  frame.clip.mask = { image: atlas };
  frame.clip.soft = 2;
  bridge.draw(ctx, still);
  const masked = sample(87, 30)[3] === 0 && sample(93, 30)[3]! > 200;
  bridge.dispose();
  bridge.dispose();
  return { warm, state, empty, count, calls, picture, clipped, moved, masked, covered };
}

/** Losing the private context must not reset an active play or prevent the next one. */
async function loss(lose: () => void) {
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 140;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const effects = EFFECTS.filter(e => e.id === 'pickup.coin');
  const player = () => createVfx({ theme: theme('neon'), effects, unit: 24, yDown: true, seed: 3 });
  const fx = player();
  const bridge = createCanvas2dBridge();
  const ready = bridge.warm(fx);
  const built = (await ready).built;
  const sample = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(30, 15);
    bridge.draw(ctx, fx);
    const preserved = ctx.getTransform().e === 30;
    ctx.resetTransform();
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    return { calls: bridge.calls, count: pixels.filter((x, i) => i % 4 === 3 && x > 8).length, preserved };
  };
  const play = () => {
    fx.play('pickup.coin', { x: 90, y: 75, text: '+25', seed: 1 });
    fx.update(0.1);
  };
  play();
  const before = sample();
  lose();
  const after = sample();
  const next = player();
  const fallbackReady = bridge.warm(next);
  const warm = ready === bridge.warm(fx) && fallbackReady === bridge.warm(next) && (await fallbackReady).asked === 0;
  fx.clear();
  const empty = sample();
  play();
  const replay = sample();
  bridge.dispose();
  return { built, before, after, warm, empty, replay };
}

const api = { coordinates, warp, signals, feel, fallback, loss };
declare global {
  interface Window { __bridge: typeof api }
}
window.__bridge = api;
