// Runs inside headless Chrome for tools/compare3.mjs --custom. The core puts three things on draw items for a game's
// customisation: a blend (multiply, screen), picture marks (the game's own picture in place of a particle) and a clip
// area. Each case is drawn by both renderers, which must agree, and against the same play without the option, which
// it must visibly change: a renderer that ignores an option fails, even though both renderers would still agree.
import * as THREE from 'three';
import type { DrawItem, Frame } from '../../core/frame.ts';
import { MARK_FLOATS } from '../../core/glsl.ts';
import { createVfx } from '../../core/player.ts';
import type { Vfx } from '../../core/player.ts';
import type { Picture, PlayOptions } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { mountCanvas } from '../../hosts/canvas.ts';
import type { CanvasHostOptions } from '../../hosts/canvas.ts';
import { viewFromCamera } from '../../hosts/three.ts';
import { createGl2Renderer, createSceneTexture, ortho2d } from '../../render/gl2/renderer.ts';
import type { Gl2Renderer } from '../../render/gl2/renderer.ts';
import { createThreeRenderer } from '../../render/three/renderer.ts';
import type { ThreeRenderer } from '../../render/three/renderer.ts';
import { effect, theme, threeGl } from './stage3.ts';

const W = 400;
const H = 240;
/** The game's picture under the effects: warm, cool, grey and pale stripes, so multiply and screen both show. */
const STRIPES: readonly (readonly [number, number, number])[] = [[184, 105, 46], [47, 111, 179], [127, 127, 127], [227, 220, 196]];
/** Where the effects play, in host units (y up, one host unit per world unit). */
const X0 = 0;
const Y0 = 1;

type Group = 'blend' | 'picture' | 'clip' | 'combined';
interface Pictures { atlas: HTMLCanvasElement; mask: HTMLCanvasElement }
interface Case {
  name: string; group: Group; effect: string;
  /** The options under test, and the same play without them; `e` is the effect's extent in host units. */
  with: (p: Pictures, e: number) => PlayOptions;
  without?: (p: Pictures, e: number) => PlayOptions;
  /** Draw on a transparent canvas that the page lays over the game's picture, in place of into the same buffer. */
  overlay?: boolean;
  /** Which items carry the option, to show the core put it on them. */
  carries: (item: DrawItem) => boolean;
}

const tinted = (p: Pictures): Picture => ({ image: p.atlas, region: [0, 0, 48, 48], tint: true });
const own = (p: Pictures): Picture => ({ image: p.atlas, region: [48, 0, 48, 48] });
const arrow = (p: Pictures, upright: boolean): Picture => ({ image: p.atlas, region: [96, 0, 48, 64], upright });
const box = (e: number): [number, number, number, number] => [X0 - 0.5 * e, Y0 - 0.45 * e, 2 * e, 2 * e];
const blended = (it: DrawItem): boolean => it.blend !== undefined;
const pictured = (it: DrawItem): boolean => it.kind === 'marks' && it.tex !== undefined;
const clipped = (it: DrawItem): boolean => it.clip !== undefined;

export const CASES: Case[] = [
  { name: 'multiply, whole effect', group: 'blend', effect: 'explosion.blast', with: () => ({ blend: 'multiply' }), carries: blended },
  { name: 'screen, whole effect', group: 'blend', effect: 'explosion.blast', with: () => ({ blend: 'screen' }), carries: blended },
  { name: 'multiply, one part (fireball)', group: 'blend', effect: 'explosion.blast', with: () => ({ parts: { fireball: { blend: 'multiply' } } }), carries: blended },
  { name: 'screen, one part (text)', group: 'blend', effect: 'pickup.coin', with: () => ({ parts: { number: { blend: 'screen' } } }), carries: blended },
  { name: 'screen, ribbon', group: 'blend', effect: 'slash.arc', with: () => ({ blend: 'screen' }), carries: blended },
  { name: 'multiply, transparent overlay', group: 'blend', effect: 'explosion.blast', overlay: true, with: () => ({ blend: 'multiply' }), carries: blended },
  { name: 'screen, transparent overlay', group: 'blend', effect: 'explosion.blast', overlay: true, with: () => ({ blend: 'screen' }), carries: blended },
  { name: 'picture, tinted, region', group: 'picture', effect: 'impact.hit-spark', with: (p) => ({ shapes: { spark: tinted(p) } }), carries: pictured },
  { name: 'picture, own colours, region', group: 'picture', effect: 'impact.hit-spark', with: (p) => ({ shapes: { spark: own(p) } }), carries: pictured },
  {
    name: 'picture, upright (vs turning)', group: 'picture', effect: 'impact.hit-spark',
    with: (p) => ({ shapes: { spark: arrow(p, true) } }), without: (p) => ({ shapes: { spark: arrow(p, false) } }), carries: pictured,
  },
  { name: 'picture, one part (sparkles)', group: 'picture', effect: 'pickup.coin', with: (p) => ({ parts: { sparkles: { sprite: tinted(p) } } }), carries: pictured },
  { name: 'clip box', group: 'clip', effect: 'impact.hit-spark', with: (_p, e) => ({ clip: { box: box(e) } }), carries: clipped },
  { name: 'clip circle', group: 'clip', effect: 'impact.hit-spark', with: (_p, e) => ({ clip: { circle: [X0 + 0.25 * e, Y0, 0.55 * e] } }), carries: clipped },
  { name: 'clip box, soft', group: 'clip', effect: 'impact.hit-spark', with: (_p, e) => ({ clip: { box: box(e), soft: 0.4 * e } }), carries: clipped },
  { name: 'clip circle, inverted', group: 'clip', effect: 'impact.hit-spark', with: (_p, e) => ({ clip: { circle: [X0, Y0, 0.45 * e], invert: true } }), carries: clipped },
  {
    name: 'clip box, mask', group: 'clip', effect: 'explosion.blast',
    with: (p, e) => ({ clip: { box: [X0 - 0.8 * e, Y0 - 0.8 * e, 1.6 * e, 1.6 * e], mask: { image: p.mask } } }), carries: clipped,
  },
  { name: 'clip box, ribbon', group: 'clip', effect: 'slash.arc', with: (_p, e) => ({ clip: { box: [X0 - 2 * e, Y0 - 0.1 * e, 4 * e, 2 * e] } }), carries: clipped },
  { name: 'clip circle, text and rings', group: 'clip', effect: 'pickup.coin', with: (_p, e) => ({ clip: { circle: [X0 + 0.3 * e, Y0 + 0.2 * e, 0.5 * e] } }), carries: clipped },
  { name: 'clip box, full-screen flash', group: 'clip', effect: 'lightning.strike', with: (_p, e) => ({ clip: { box: [X0 - 0.6 * e, Y0 - 0.5 * e, 1.2 * e, 1.6 * e] } }), carries: clipped },
  {
    // The flash fills the whole box, so the mask shows as it is: bars above, a ramp below, a block at the top left.
    name: 'clip box, mask, full-screen flash', group: 'clip', effect: 'lightning.strike',
    with: (p, e) => ({ clip: { box: [X0 - 0.6 * e, Y0 - 0.5 * e, 1.2 * e, 1.6 * e], mask: { image: p.mask } } }), carries: clipped,
  },
  {
    name: 'clip + picture + pixel style', group: 'combined', effect: 'impact.hit-spark',
    with: (p, e) => ({ theme: theme('pixel'), shapes: { spark: tinted(p) }, clip: { circle: [X0 + 0.2 * e, Y0, 0.6 * e], soft: 0.2 * e } }),
    without: () => ({ theme: theme('pixel') }),
    carries: (it) => clipped(it) && it.art !== undefined,
  },
];

export const CASE_EFFECTS = [...new Set(CASES.map((c) => c.effect))];

export interface CustomRow {
  case: string; group: Group; effect: string; moments: number;
  /** Items carrying the option, of all items, over every moment. */
  carried: string;
  /** three against gl2, over the pixels either touches (anything not the bare game picture). */
  worstMad: number; worstAt: number; over16: number; max: number;
  /** Most pixels at one moment off by more than 16 between the case and the same play without the option. */
  changedGl2: number; changedThree: number;
}

export interface CustomCheck { check: string; ok: boolean; detail: string }

// ---------------------------------------------------------------- drawing

const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
let gl2: { gl: WebGL2RenderingContext; renderer: Gl2Renderer } | null = null;
const gl2Target = (): { gl: WebGL2RenderingContext; renderer: Gl2Renderer } => {
  if (!gl2) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('custom3: no WebGL2');
    gl2 = { gl, renderer: createGl2Renderer(gl) };
  }
  return gl2;
};

interface Stage { camera: THREE.PerspectiveCamera; viewProj: THREE.Matrix4; scene: THREE.Scene; three: ThreeRenderer }

/** The OpenGames proof game's camera (0.6 rad above the horizon), or straight on with `pitch` 0. */
function stage(radius: number, pitch = 0.6): Stage {
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 200);
  const dist = (radius * 1.15) / Math.tan((25 * Math.PI) / 180);
  camera.position.set(X0, Y0 + dist * Math.sin(pitch), dist * Math.cos(pitch));
  camera.lookAt(X0, Y0, 0);
  camera.updateMatrixWorld();
  return stageOf(camera);
}

function stageOf(camera: THREE.PerspectiveCamera): Stage {
  const viewProj = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const scene = new THREE.Scene();
  const three = createThreeRenderer(THREE);
  scene.add(three.object);
  return { camera, viewProj, scene, three };
}

const scratch = document.createElement('canvas');
scratch.width = W;
scratch.height = H;
const ctx2d = (): CanvasRenderingContext2D => {
  const c = scratch.getContext('2d', { willReadFrequently: true });
  if (!c) throw new Error('custom3: no 2D context');
  return c;
};

/** What the viewer sees: the canvas over the page, which shows the game's picture under a transparent canvas. */
function look(source: HTMLCanvasElement): ImageData {
  const c = ctx2d();
  c.clearRect(0, 0, W, H);
  STRIPES.forEach((s, k) => {
    c.fillStyle = `rgb(${s[0]}, ${s[1]}, ${s[2]})`;
    c.fillRect((k * W) / 4, 0, W / 4, H);
  });
  c.drawImage(source, 0, 0);
  return c.getImageData(0, 0, W, H);
}

/** Draw a frame into a buffer that holds the game's picture (or nothing, for a transparent overlay canvas). */
function drawGl2(s: Stage, frame: Frame | null, overlay: boolean, scene: WebGLTexture | null = null): ImageData {
  const { gl, renderer } = gl2Target();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (!overlay) {
    gl.enable(gl.SCISSOR_TEST);
    STRIPES.forEach((c, k) => {
      gl.scissor((k * W) / 4, 0, W / 4, H);
      gl.clearColor(c[0] / 255, c[1] / 255, c[2] / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    });
    gl.disable(gl.SCISSOR_TEST);
  }
  if (frame) renderer.draw(frame, { viewProj: s.viewProj.elements, width: W, height: H, pixelRatio: 1, scene });
  return look(canvas);
}

const stripeColor = new THREE.Color();
function drawThree(s: Stage, frame: Frame | null, overlay: boolean): ImageData {
  const r = threeGl(W, H, 1);
  r.setRenderTarget(null);
  r.setClearColor(0x000000, 0);
  r.clear(true, true, true);
  if (!overlay) {
    r.setScissorTest(true);
    STRIPES.forEach((c, k) => {
      r.setScissor((k * W) / 4, 0, W / 4, H);
      // Clear colours are taken as the output's colour space (sRGB on a canvas), so these land as the same bytes.
      r.setClearColor(stripeColor.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace), 1);
      r.clear(true, false, false);
    });
    r.setScissorTest(false);
    r.setClearColor(0x000000, 0);
  }
  if (frame) {
    s.three.update(frame, s.camera);
    r.autoClear = false;
    r.render(s.scene, s.camera);
    r.autoClear = true;
  }
  return look(r.domElement);
}

// ---------------------------------------------------------------- measuring

/** a against b over the pixels either touches, a pixel being touched where it is not the bare picture `back`. */
function diffOver(a: ImageData, b: ImageData, back: ImageData, out: ImageData | null): { footprint: number; mad: number; over16: number; max: number } {
  let footprint = 0;
  let sum = 0;
  let over = 0;
  let max = 0;
  for (let i = 0; i < W * H; i += 1) {
    let touched = false;
    let worst = 0;
    let d3 = 0;
    for (let c = 0; c < 3; c += 1) {
      const k = i * 4 + c;
      const x = a.data[k] ?? 0;
      const y = b.data[k] ?? 0;
      const z = back.data[k] ?? 0;
      if (x !== z || y !== z) touched = true;
      const d = Math.abs(x - y);
      d3 += d;
      worst = Math.max(worst, d);
      if (out) out.data[k] = Math.min(255, d * 8);
    }
    if (out) out.data[i * 4 + 3] = 255;
    if (!touched) continue;
    footprint += 1;
    sum += d3;
    if (worst > 16) over += 1;
    max = Math.max(max, worst);
  }
  return { footprint, mad: footprint > 0 ? sum / (footprint * 3) : 0, over16: footprint > 0 ? over / footprint : 0, max };
}

/** Pixels off by more than `by` in any channel, and the largest difference. */
function changed(a: ImageData, b: ImageData, by = 16): { n: number; max: number } {
  let n = 0;
  let max = 0;
  for (let i = 0; i < W * H; i += 1) {
    let worst = 0;
    for (let c = 0; c < 3; c += 1) worst = Math.max(worst, Math.abs((a.data[i * 4 + c] ?? 0) - (b.data[i * 4 + c] ?? 0)));
    if (worst > by) n += 1;
    max = Math.max(max, worst);
  }
  return { n, max };
}

const player = (): Vfx =>
  createVfx({ theme: theme('neon'), effects: EFFECTS, unit: 1, seed: 7, density: 1, reducedMotion: false, yDown: false, flashSafe: false });

function pictures(): Pictures {
  // An atlas of three 48-wide cells: a white star (to be tinted), a picture in its own colours, and an arrow pointing
  // up (64 high, so the arrow's aspect differs from a square and its orientation shows).
  const atlas = document.createElement('canvas');
  atlas.width = 144;
  atlas.height = 64;
  const a = atlas.getContext('2d');
  if (!a) throw new Error('custom3: no 2D context');
  a.fillStyle = '#fff';
  a.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 23 : 9;
    const t = (i * Math.PI) / 5 - Math.PI / 2;
    a.lineTo(24 + r * Math.cos(t), 24 + r * Math.sin(t));
  }
  a.fill();
  a.fillStyle = '#e8232a';
  a.fillRect(50, 2, 22, 22);
  a.fillStyle = '#18b04a';
  a.fillRect(72, 2, 22, 22);
  a.fillStyle = '#1f5fe0';
  a.fillRect(50, 24, 22, 22);
  a.fillStyle = 'rgba(255, 214, 0, 0.6)';
  a.fillRect(72, 24, 22, 22);
  a.fillStyle = '#ff9d00';
  a.strokeStyle = '#2a1600';
  a.lineWidth = 3;
  a.beginPath();
  a.moveTo(120, 3);
  a.lineTo(141, 28);
  a.lineTo(128, 28);
  a.lineTo(128, 61);
  a.lineTo(112, 61);
  a.lineTo(112, 28);
  a.lineTo(99, 28);
  a.closePath();
  a.fill();
  a.stroke();
  // A mask: top half eight vertical bars, bottom half a ramp from clear at the left to solid at the right, and a solid
  // block in the top left corner, so its orientation shows.
  const mask = document.createElement('canvas');
  mask.width = 64;
  mask.height = 64;
  const m = mask.getContext('2d');
  if (!m) throw new Error('custom3: no 2D context');
  m.fillStyle = '#fff';
  for (let i = 0; i < 8; i += 2) m.fillRect(i * 8, 0, 8, 32);
  const ramp = m.createLinearGradient(0, 0, 64, 0);
  ramp.addColorStop(0, 'rgba(255,255,255,0)');
  ramp.addColorStop(1, 'rgba(255,255,255,1)');
  m.fillStyle = ramp;
  m.fillRect(0, 32, 64, 32);
  m.fillStyle = '#fff';
  m.fillRect(0, 0, 20, 20);
  return { atlas, mask };
}

// ---------------------------------------------------------------- the sheet

let sheet: CanvasRenderingContext2D | null = null;
function cell(row: number, images: ImageData[], label: string): void {
  if (!sheet) return;
  const y = row * (H + 18);
  sheet.fillStyle = '#cfd6e4';
  sheet.font = '12px Consolas, monospace';
  sheet.fillText(label, 6, y + 13);
  images.forEach((img, k) => sheet?.putImageData(img, k * W, y + 18));
}
function newSheet(rows: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 4 * W;
  c.height = rows * (H + 18);
  sheet = c.getContext('2d');
  if (sheet) {
    sheet.fillStyle = '#000';
    sheet.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

// ---------------------------------------------------------------- runs

function runCase(c: Case, p: Pictures, step: number): { row: CustomRow; images: ImageData[] | null; t: number } {
  const def = effect(c.effect);
  const e = def.extent;
  const cyclic = def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
  const stopAt = cyclic ? Math.max(def.duration * 2, 1.2) : undefined;
  const total = stopAt === undefined ? def.duration : stopAt + (def.release ?? 0.3);
  const base: PlayOptions = { x: X0, y: Y0, z: 0, seed: 1, intensity: 1, rotation: 0.3, text: '+25', ...(stopAt === undefined ? {} : { hold: stopAt }) };
  const s = stage(e);
  const view = viewFromCamera(s.camera);
  const a = player();
  a.setTime(0);
  a.play(def, { ...base, ...c.with(p, e) });
  const b = player();
  b.setTime(0);
  b.play(def, { ...base, ...(c.without ? c.without(p, e) : {}) });
  const overlay = c.overlay === true;
  const back = drawGl2(s, null, overlay);
  let n = 0;
  let worst = { mad: 0, at: 0, over16: 0, max: 0 };
  let changedGl2 = 0;
  let changedThree = 0;
  let carried = 0;
  let items = 0;
  let best: { images: ImageData[]; t: number; n: number } | null = null;
  for (let t = 0.02; t <= total + 0.05; t += step) {
    a.setTime(t);
    b.setTime(t);
    const fa = a.frame(view);
    const fb = b.frame(view);
    if (fa.items.length === 0 && fb.items.length === 0) continue;
    items += fa.items.length;
    carried += fa.items.filter(c.carries).length;
    const ga = drawGl2(s, fa, overlay);
    const gb = drawGl2(s, fb, overlay);
    const ta = drawThree(s, fa, overlay);
    const tb = drawThree(s, fb, overlay);
    const out = new ImageData(W, H);
    const x = diffOver(ta, ga, back, out);
    if (x.footprint > 0) {
      n += 1;
      if (x.mad >= worst.mad) worst = { ...worst, mad: x.mad, at: t };
      worst.over16 = Math.max(worst.over16, x.over16);
      worst.max = Math.max(worst.max, x.max);
    }
    const cg = changed(ga, gb).n;
    changedGl2 = Math.max(changedGl2, cg);
    changedThree = Math.max(changedThree, changed(ta, tb).n);
    if (!best || cg > best.n) best = { images: [ga, gb, ta, out], t, n: cg };
  }
  a.clear();
  b.clear();
  s.three.dispose();
  return {
    row: {
      case: c.name, group: c.group, effect: c.effect, moments: n, carried: `${carried}/${items}`,
      worstMad: +worst.mad.toFixed(3), worstAt: +worst.at.toFixed(3), over16: +worst.over16.toFixed(4), max: worst.max, changedGl2, changedThree,
    },
    images: best ? best.images : null,
    t: best ? best.t : 0,
  };
}

/** The box of a clip area on screen, in pixels from the top left: left, top, right, bottom. For a flat effect. */
function screenRect(s: Stage, area: readonly [number, number, number, number]): [number, number, number, number] {
  const at = (x: number, y: number): [number, number] => {
    const v = new THREE.Vector3(x, y, 0).applyMatrix4(s.viewProj);
    return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
  };
  const [l, t] = at(area[0], area[1] + area[3]);
  const [r, b] = at(area[0] + area[2], area[1]);
  return [l, t, r, b];
}

/**
 * Pixels of `clipped` drawn outside the box (bar a 2 pixel band at its edge), pixels inside it off the `plain` play by
 * more than 2, and pixels inside it showing something (more than 16 off the bare picture `back`).
 */
function cutStats(clipped: ImageData, plain: ImageData, back: ImageData, rect: readonly number[]): { outside: number; inside: number; shown: number } {
  const [l = 0, t = 0, r = 0, b = 0] = rect;
  let outside = 0;
  let inside = 0;
  let shown = 0;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      const i = (y * W + x) * 4;
      let toBack = 0;
      let toPlain = 0;
      for (let c = 0; c < 3; c += 1) {
        toBack = Math.max(toBack, Math.abs((clipped.data[i + c] ?? 0) - (back.data[i + c] ?? 0)));
        toPlain = Math.max(toPlain, Math.abs((clipped.data[i + c] ?? 0) - (plain.data[i + c] ?? 0)));
      }
      if (px < l - 2 || px > r + 2 || py < t - 2 || py > b + 2) {
        if (toBack > 0) outside += 1;
      } else if (px > l + 2 && px < r - 2 && py > t + 2 && py < b - 2) {
        if (toPlain > 2) inside += 1;
        if (toBack > 16) shown += 1;
      }
    }
  }
  return { outside, inside, shown };
}

/**
 * Straight on, a hard box clip on a flat effect must cut exactly at the box: nothing drawn outside it (bar the 2 pixel
 * band at its edge), and inside it the same picture as the play without a clip.
 */
function boxCuts(): CustomCheck[] {
  const def = effect('impact.hit-spark');
  const e = def.extent;
  const s = stage(e, 0);
  const view = viewFromCamera(s.camera);
  const area = box(e);
  const rect = screenRect(s, area);
  const a = player();
  const b = player();
  a.setTime(0);
  b.setTime(0);
  const opts: PlayOptions = { x: X0, y: Y0, z: 0, seed: 1, intensity: 1, rotation: 0.3 };
  a.play(def, { ...opts, clip: { box: area } });
  b.play(def, opts);
  const out: CustomCheck[] = [];
  for (const [name, draw] of [['gl2', drawGl2], ['three', drawThree]] as const) {
    const back = draw(s, null, false);
    const sum = { outside: 0, inside: 0, shown: 0 };
    let offPlane = 0;
    for (const at of [0.06, 0.15, 0.3]) {
      a.setTime(at);
      b.setTime(at);
      const fa = a.frame(view);
      for (let i = 0; i < fa.markCount; i += 1) if (Math.abs(fa.marks[i * MARK_FLOATS + 2] ?? 0) > 1e-4) offPlane += 1;
      const n = cutStats(draw(s, fa, false), draw(s, b.frame(view), false), back, rect);
      sum.outside += n.outside;
      sum.inside += n.inside;
      sum.shown += n.shown;
    }
    out.push({
      check: `${name}: hard box clip cuts at the box`, ok: sum.outside === 0 && sum.inside === 0 && sum.shown > 100,
      detail: `box on screen x ${rect[0].toFixed(1)}..${rect[2].toFixed(1)}, y ${rect[1].toFixed(1)}..${rect[3].toFixed(1)}; pixels drawn outside ${sum.outside}, inside off the unclipped play ${sum.inside}, inside showing the effect ${sum.shown}; marks off the plane ${offPlane}`,
    });
  }
  a.clear();
  b.clear();
  s.three.dispose();
  return out;
}

/** A 20 pixel checkerboard: the picture a warp bends, where plain stripes would hide most of the bending. */
function checker(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('custom3: no 2D context');
  for (let y = 0; y < H; y += 20) {
    for (let x = 0; x < W; x += 20) {
      g.fillStyle = (x + y) % 40 === 0 ? '#f2f2f2' : '#262626';
      g.fillRect(x, y, 20, 20);
    }
  }
  return c;
}

/**
 * gl2 only (three draws no warps): a warp under a hard box clip bends the picture inside the box, exactly as without
 * the clip, and leaves it alone outside. Drawn on a transparent canvas with the warps alone, so only they count.
 */
function warpCuts(): CustomCheck {
  const def = effect('explosion.blast');
  const e = def.extent;
  const s = stage(e, 0);
  const view = viewFromCamera(s.camera);
  const area = box(e);
  const rect = screenRect(s, area);
  const sceneTexture = createSceneTexture(gl2Target().gl);
  const scene = sceneTexture.upload(checker());
  const opts: PlayOptions = { x: X0, y: Y0, z: 0, seed: 1, intensity: 1, rotation: 0.3 };
  const make = (clip: boolean): Vfx => {
    const v = createVfx({ theme: theme('neon'), effects: EFFECTS, unit: 1, seed: 7, density: 1, reducedMotion: false, yDown: false, flashSafe: false, sceneImage: true });
    v.setTime(0);
    v.play(def, clip ? { ...opts, clip: { box: area } } : opts);
    return v;
  };
  const a = make(true);
  const b = make(false);
  const isWarp = (it: DrawItem): boolean => it.kind === 'shape' && it.def.warp === true;
  const warpsOf = (f: Frame): ImageData => {
    const all = f.items;
    f.items = all.filter(isWarp);
    const img = drawGl2(s, f, true, scene);
    f.items = all;
    return img;
  };
  const back = drawGl2(s, null, true);
  const sum = { outside: 0, inside: 0, shown: 0 };
  let warps = 0;
  for (const at of [0.08, 0.16, 0.24]) {
    a.setTime(at);
    b.setTime(at);
    const fa = a.frame(view);
    warps += fa.items.filter((it) => isWarp(it) && it.clip !== undefined).length;
    const n = cutStats(warpsOf(fa), warpsOf(b.frame(view)), back, rect);
    sum.outside += n.outside;
    sum.inside += n.inside;
    sum.shown += n.shown;
  }
  sceneTexture.dispose();
  a.clear();
  b.clear();
  s.three.dispose();
  return {
    check: 'gl2: a warp under a hard box clip bends the picture inside the box only', ok: warps > 0 && sum.outside === 0 && sum.inside === 0 && sum.shown > 100,
    detail: `${warps} clipped warp item(s); pixels drawn outside ${sum.outside}, inside off the unclipped warp ${sum.inside}, inside showing the bent picture ${sum.shown}`,
  };
}

/**
 * Seen from the side, the effect's plane lies on the left half of the screen only: the right half sees it behind the
 * camera. A full-screen flash clipped to a box far larger than the screen must show on the left half and nowhere else.
 */
function sideways(): CustomCheck[] {
  const def = effect('lightning.strike');
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 200);
  camera.position.set(X0, Y0, 5);
  camera.lookAt(X0 + 10, Y0, 5);
  camera.updateMatrixWorld();
  const s = stageOf(camera);
  const view = viewFromCamera(camera);
  const v = player();
  v.setTime(0);
  v.play(def, { x: X0, y: Y0, z: 0, seed: 1, intensity: 1, clip: { box: [-1000, -1000, 2000, 2000] } });
  // The flash comes as the stroke lands, at 0.06 s, and lasts 0.09 s.
  v.setTime(0.08);
  const f = v.frame(view);
  const all = f.items;
  f.items = all.filter((it) => it.kind === 'shape' && it.screen);
  const out: CustomCheck[] = [];
  for (const [name, draw] of [['gl2', drawGl2], ['three', drawThree]] as const) {
    const back = draw(s, null, false);
    const img = draw(s, f, false);
    let left = 0;
    let right = 0;
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const i = (y * W + x) * 4;
        let d = 0;
        for (let c = 0; c < 3; c += 1) d = Math.max(d, Math.abs((img.data[i + c] ?? 0) - (back.data[i + c] ?? 0)));
        if (d === 0) continue;
        if (x < W / 2 - 4) left += 1;
        else if (x >= W / 2 + 4) right += 1;
      }
    }
    const half = (W / 2 - 4) * H;
    out.push({
      check: `${name}: a clipped full-screen flash shows only where the screen sees the effect's plane`, ok: f.items.length > 0 && left > half * 0.9 && right === 0,
      detail: `${f.items.length} full-screen item(s); changed pixels on the half facing the plane ${left} of ${half}, on the other half ${right}`,
    });
  }
  f.items = all;
  v.clear();
  s.three.dispose();
  return out;
}
/** Pictures that have not loaded yet: a picture mark draws nothing, the rest of its play draws; a mask hides its play. */
async function loading(p: Pictures): Promise<CustomCheck[]> {
  const def = effect('impact.hit-spark');
  const s = stage(def.extent);
  const view = viewFromCamera(s.camera);
  const pending = new Image();
  const pendingMask = new Image();
  const opts: PlayOptions = { x: X0, y: Y0, z: 0, seed: 1, intensity: 1, rotation: 0.3 };
  const a = player();
  const m = player();
  const c = player();
  a.setTime(0);
  m.setTime(0);
  c.setTime(0);
  a.play(def, { ...opts, shapes: { spark: { image: pending, region: [0, 0, 48, 48], tint: true } } });
  m.play(def, { ...opts, clip: { box: box(def.extent), mask: { image: pendingMask } } });
  c.play(def, { ...opts, shapes: { spark: tinted(p) } });
  const at = 0.12;
  a.setTime(at);
  m.setTime(at);
  c.setTime(at);
  const fa = a.frame(view);
  const fm = m.frame(view);
  const all = fa.items;
  const kept = all.filter((it) => !pictured(it));
  /** The same frame without its picture items. */
  const rest = (draw: (s: Stage, f: Frame | null, overlay: boolean) => ImageData): ImageData => {
    fa.items = kept;
    const img = draw(s, fa, false);
    fa.items = all;
    return img;
  };
  const out: CustomCheck[] = [];
  const skipped = all.length - kept.length;
  for (const [name, draw] of [['gl2', drawGl2], ['three', drawThree]] as const) {
    const back = draw(s, null, false);
    const d = changed(draw(s, fa, false), rest(draw), 0);
    const shown = changed(rest(draw), back, 16).n;
    out.push({
      check: `${name}: picture still loading draws nothing until it loads`, ok: skipped > 0 && d.n === 0 && shown > 100,
      detail: `${skipped} picture item(s) of ${all.length}; pixels off the frame without them ${d.n}; the rest of the play shows on ${shown} pixels`,
    });
    const hidden = changed(draw(s, fm, false), back, 0);
    out.push({ check: `${name}: mask still loading hides its play`, ok: fm.items.length > 0 && hidden.n === 0, detail: `${fm.items.length} items; pixels off the bare picture ${hidden.n}` });
  }
  pending.src = p.atlas.toDataURL('image/png');
  await pending.decode();
  for (const [name, draw] of [['gl2', drawGl2], ['three', drawThree]] as const) {
    const back = draw(s, null, false);
    const before = rest(draw);
    const now = draw(s, a.frame(view), false);
    const d = diffOver(now, draw(s, c.frame(view), false), back, null);
    const vsRest = changed(now, before).n;
    out.push({
      check: `${name}: the picture draws once loaded`, ok: d.mad <= 2 && vsRest > 50,
      detail: `against the same picture from a canvas: MAD ${d.mad.toFixed(3)}, largest ${d.max}; pixels changed from before it loaded ${vsRest}`,
    });
  }
  a.clear();
  m.clear();
  c.clear();
  s.three.dispose();
  return out;
}

/**
 * The canvas host's `background` (hosts/canvas.ts): with a colour or a picture under the effects in one buffer, a
 * coloured multiply and screen must draw exactly what the gl2 renderer draws into a buffer that already holds that
 * background, and visibly differ from the see-through canvas laid over the same background, which approximates them.
 */
function hostBackground(): CustomCheck[] {
  const def = effect('explosion.blast');
  const stripes = document.createElement('canvas');
  stripes.width = W;
  stripes.height = H;
  const sg = stripes.getContext('2d');
  if (!sg) throw new Error('custom3: no 2D context');
  STRIPES.forEach((c, k) => {
    sg.fillStyle = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    sg.fillRect((k * W) / 4, 0, W / 4, H);
  });
  const read = (source: HTMLCanvasElement, under: string | HTMLCanvasElement | null): ImageData => {
    const c = ctx2d();
    c.clearRect(0, 0, W, H);
    if (typeof under === 'string') {
      c.fillStyle = under;
      c.fillRect(0, 0, W, H);
    } else if (under) c.drawImage(under, 0, 0);
    c.drawImage(source, 0, 0);
    return c.getImageData(0, 0, W, H);
  };
  const out: CustomCheck[] = [];
  const cases: [string, 'multiply' | 'screen', string | HTMLCanvasElement][] = [
    // Not over black: there the overlay's screen is exact too (its error is alpha x background x (colour - luma)).
    ['colour', 'multiply', '#e9ecef'], ['colour', 'screen', '#6d7580'], ['picture', 'multiply', stripes], ['picture', 'screen', stripes],
  ];
  for (const [kind, blend, under] of cases) {
    const shoot = (background: CanvasHostOptions['background']): { img: ImageData; frame: Frame } => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const host = mountCanvas(c, {
        theme: theme('neon'), effects: [def], seed: 7, unit: H / 2 / (def.extent * 1.1), pixelRatio: 1, flashSafe: false,
        ...(background === undefined ? {} : { background }),
      });
      host.resize(W, H, 1);
      host.vfx.play(def, { x: W / 2, y: H / 2, seed: 1, blend, colors: ['#ff2d95', '#7a00ff', '#fff36b'] });
      host.vfx.setTime(0.2);
      host.render();
      const img = read(c, background === undefined ? under : null);
      const frame = host.vfx.frame();
      host.dispose();
      host.gl.getExtension('WEBGL_lose_context')?.loseContext();
      return { img, frame };
    };
    const exact = shoot(typeof under === 'string' ? under : () => under);
    const overlay = shoot(undefined);
    // The reference: the same frame drawn by the gl2 renderer into a buffer that already holds the background.
    const { gl, renderer } = gl2Target();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    if (typeof under === 'string') {
      const n = Number.parseInt(under.slice(1), 16);
      gl.clearColor(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else {
      gl.enable(gl.SCISSOR_TEST);
      STRIPES.forEach((c, k) => {
        gl.scissor((k * W) / 4, 0, W / 4, H);
        gl.clearColor(c[0] / 255, c[1] / 255, c[2] / 255, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      });
      gl.disable(gl.SCISSOR_TEST);
    }
    renderer.draw(exact.frame, { viewProj: ortho2d(W, H), width: W, height: H, pixelRatio: 1 });
    const ref = read(canvas, null);
    const same = changed(exact.img, ref, 0);
    const apart = changed(exact.img, overlay.img, 16);
    out.push({
      check: `canvas host, background ${kind}: ${blend} is exact`, ok: same.n === 0 && apart.n > 100,
      detail: `pixels off the renderer drawn into a buffer holding the background ${same.n} (largest ${same.max}); pixels more than 16 off the see-through canvas over it ${apart.n}`,
    });
  }
  let refused = '';
  try {
    mountCanvas(document.createElement('canvas'), { theme: theme('neon'), effects: EFFECTS, background: 'no colour', warm: false });
  } catch (error) {
    refused = error instanceof Error ? error.message : String(error);
  }
  out.push({ check: 'canvas host: a background that is no colour is refused', ok: /is not a colour/.test(refused), detail: refused || 'accepted' });
  return out;
}

async function run(o: { step?: number } = {}): Promise<{ rows: CustomRow[]; checks: CustomCheck[]; sheets: Record<string, string> }> {
  const step = o.step ?? 1 / 20;
  const p = pictures();
  // The bare game picture through both renderers: the stripes must land as the same bytes, or every case is off.
  const s = stage(1);
  const g = drawGl2(s, null, false);
  const t = drawThree(s, null, false);
  const backs = changed(g, t, 0);
  s.three.dispose();
  const checks: CustomCheck[] = [{ check: 'game picture: gl2 and three clear to the same bytes', ok: backs.max <= 1, detail: `largest difference ${backs.max}` }];
  const rows: CustomRow[] = [];
  const sheets: Record<string, string> = {};
  for (const group of ['blend', 'picture', 'clip', 'combined'] as const) {
    const list = CASES.filter((c) => c.group === group);
    const sheetCanvas = newSheet(list.length);
    list.forEach((c, i) => {
      const r = runCase(c, p, step);
      rows.push(r.row);
      if (r.images) cell(i, r.images, `${c.name} (${c.effect}), t ${r.t.toFixed(2)}: gl2 with | gl2 without | three with | three-gl2 x8`);
    });
    sheets[group] = sheetCanvas.toDataURL('image/png');
    sheet = null;
  }
  checks.push(...boxCuts(), warpCuts(), ...sideways(), ...(await loading(p)), ...hostBackground());
  return { rows, checks, sheets };
}

const api = { run };
declare global {
  interface Window { __custom3: typeof api }
}
window.__custom3 = api;
