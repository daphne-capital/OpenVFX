// Runs inside headless Chrome for tools/compare3.mjs.
//   compare: renders the same effect moments with the gl2 renderer (as stage.ts does) and with the three.js renderer
//            (orthographic camera, one world unit per CSS pixel, y up), and measures the difference.
//   scene3d: places effects in a small lit 3D scene with a perspective camera and checks facing, ground layers,
//            occlusion by scene objects, culling and clipping.
//   persp3d: draws one Frame with both renderers under perspective cameras and measures the difference.
import * as THREE from 'three';
import { fall } from '../../core/curve.ts';
import { defineEffect, defineShape } from '../../core/define.ts';
import type { Frame } from '../../core/frame.ts';
import { createVfx } from '../../core/player.ts';
import type { EffectDef, Handle, Theme } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { mountCanvas } from '../../hosts/canvas.ts';
import { mountThree, viewFromCamera } from '../../hosts/three.ts';
import { createGl2Renderer, ortho2d } from '../../render/gl2/renderer.ts';
import { createThreeRenderer } from '../../render/three/renderer.ts';
import { ring } from '../../shapes/basic.ts';
import { THEMES } from '../../themes/index.ts';

type Bg = 'dark' | 'mid' | 'light';
const BG: Record<Bg, string> = { dark: '#11131b', mid: '#6d7580', light: '#e9ecef' };
const byId = new Map<string, EffectDef>(EFFECTS.map((e) => [e.id, e]));

export function effect(id: string): EffectDef {
  const def = byId.get(id);
  if (!def) throw new Error(`Effect "${id}" is not in this bundle`);
  return def;
}

export function theme(id: string): Theme {
  const t = THEMES.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown theme "${id}"`);
  return t;
}

function ctx2d(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  return ctx;
}

/** Same moments as stage.ts: the whole of a one-shot, or two periods then the release of a cyclic effect. */
function timeline(def: EffectDef, frames: number): { times: number[]; stopAt: number } {
  const cyclic = def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
  const stopAt = cyclic ? Math.max(def.duration * 2, 1.2) : Infinity;
  const total = cyclic ? stopAt + (def.release ?? 0.3) : def.duration;
  const times: number[] = [];
  for (let i = 0; i < frames; i += 1) times.push(0.012 + ((total - 0.02) * i) / Math.max(1, frames - 1));
  return { times, stopAt };
}

// One canvas and context per renderer for the whole page, so a long run does not exhaust WebGL contexts.
const glCanvas = document.createElement('canvas');
let webgl: THREE.WebGLRenderer | null = null;
export function threeGl(w: number, h: number, ratio = 1): THREE.WebGLRenderer {
  if (!webgl) {
    webgl = new THREE.WebGLRenderer({ alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    webgl.outputColorSpace = THREE.SRGBColorSpace;
    webgl.toneMapping = THREE.NoToneMapping;
  }
  webgl.setPixelRatio(ratio);
  webgl.setSize(w, h, false);
  webgl.setClearColor(0x000000, 0);
  return webgl;
}

/** Composite a WebGL canvas over a background and read it back. */
export function grab(source: HTMLCanvasElement, bg: string, w: number, h: number): ImageData {
  const ctx = ctx2d(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0);
  return ctx.getImageData(0, 0, w, h);
}

export interface FrameStat {
  t: number;
  /** Mean absolute difference per channel, r g b, 0..255. */
  mad: [number, number, number];
  /** Share of pixels where any channel differs by more than 16. */
  over16: number;
  /** Largest difference of any channel at any pixel. */
  max: number;
  /** Draw items in the frame, and meshes the three renderer showed. */
  items: number;
  drawn: number;
}

function diff(a: ImageData, b: ImageData, out: ImageData): { mad: [number, number, number]; over16: number; max: number } {
  const sum = [0, 0, 0];
  let over = 0;
  let max = 0;
  const n = a.width * a.height;
  for (let i = 0; i < n; i += 1) {
    let big = false;
    for (let c = 0; c < 3; c += 1) {
      const d = Math.abs((a.data[i * 4 + c] ?? 0) - (b.data[i * 4 + c] ?? 0));
      sum[c] = (sum[c] ?? 0) + d;
      if (d > 16) big = true;
      if (d > max) max = d;
      out.data[i * 4 + c] = Math.min(255, d * 8);
    }
    out.data[i * 4 + 3] = 255;
    if (big) over += 1;
  }
  return { mad: [(sum[0] ?? 0) / n, (sum[1] ?? 0) / n, (sum[2] ?? 0) / n], over16: over / n, max };
}

export interface CompareOptions {
  frames?: number;
  /** Cell height in CSS pixels; also the width unless `width` is set. */
  cell?: number;
  width?: number;
  bg?: Bg;
  /** gl2 draws the very Frame the three renderer was given (from the y-up player), isolating the renderer itself. */
  sameFrame?: boolean;
  /** Device pixels per CSS pixel for both renderers. */
  ratio?: number;
  /** Give the three host an explicit size instead of letting the renderer read it at draw time. */
  fixedSize?: boolean;
}

/**
 * One effect under several themes: gl2 | three | difference x8 per theme, one row per moment. By default gl2 draws
 * from its own y-down canvas host, exactly as stage.ts and the gallery do.
 */
function compare(id: string, themes: string[], o: CompareOptions = {}): { stats: Record<string, FrameStat[]>; png: string } {
  const def = effect(id);
  const frames = o.frames ?? 8;
  const h = o.cell ?? 160;
  const w = o.width ?? h;
  const ratio = o.ratio ?? 1;
  const dw = Math.round(w * ratio);
  const dh = Math.round(h * ratio);
  const bgName = o.bg ?? 'dark';
  const bg = BG[bgName];
  const labelH = 18;
  const sheet = ctx2d(themes.length * 3 * dw, labelH + frames * (dh + labelH));
  sheet.fillStyle = '#000';
  sheet.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
  sheet.font = '12px Consolas, monospace';
  sheet.textBaseline = 'middle';
  const stats: Record<string, FrameStat[]> = {};
  const unit = Math.min(w, h) / 2 / (def.extent * 1.08);
  const play = { seed: 1, intensity: 1, rotation: 0, text: '+25', params: {} };

  themes.forEach((themeId, ti) => {
    const th = theme(themeId);
    // One effect is drawn here, so only its programs are built: not the whole library's in every context.
    const common = { theme: th, element: null, effects: [def], seed: 7, unit, density: 1, reducedMotion: false, flashSafe: true, backdrop: bgName === 'light' ? 'light' as const : 'dark' as const };
    // gl2: the canvas host, y down, origin top left.
    const gl2 = mountCanvas(glCanvas, { ...common, pixelRatio: ratio });
    gl2.resize(w, h, ratio);
    const h2: Handle = gl2.vfx.play(def, { ...play, x: w / 2, y: h / 2 });
    const direct = o.sameFrame ? createGl2Renderer(gl2.gl) : null;
    // three: one world unit per CSS pixel, y up, so the effect's y is mirrored: y_three = h - y_canvas.
    const renderer = threeGl(w, h, ratio);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, w, h, 0, 1, 1000);
    camera.position.set(0, 0, 500);
    const size = o.fixedSize ? () => ({ width: dw, height: dh, pixelRatio: ratio }) : undefined;
    // A flat scene seen head-on: ground layers lie in the screen plane, as in the 2D host it is compared with.
    const h3host = mountThree(THREE, { ...common, scene, camera, size, ground: 'screen' });
    const h3: Handle = h3host.vfx.play(def, { ...play, x: w / 2, y: h - h / 2 });
    const { times, stopAt } = timeline(def, frames);
    let stopped = false;
    const rows: FrameStat[] = [];
    const x0 = ti * 3 * dw;
    sheet.fillStyle = '#1d2230';
    sheet.fillRect(x0, 0, 3 * dw, labelH);
    sheet.fillStyle = '#cfd6e4';
    sheet.fillText(`${themeId}:  gl2${o.sameFrame ? ' (same frame)' : ''} | three | diff x8`, x0 + 6, labelH / 2);
    times.forEach((t, row) => {
      if (t >= stopAt && !stopped) {
        gl2.vfx.setTime(stopAt);
        h2.stop();
        h3host.vfx.setTime(stopAt);
        h3.stop();
        stopped = true;
      }
      h3host.seek(t);
      renderer.render(scene, camera);
      if (direct) {
        const gl = gl2.gl;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, dw, dh);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        direct.draw(h3host.vfx.frame(), { viewProj: ortho2d(w, h, false), width: dw, height: dh, pixelRatio: ratio });
      } else {
        gl2.vfx.setTime(t);
        gl2.render();
      }
      const a = grab(glCanvas, bg, dw, dh);
      const b = grab(renderer.domElement, bg, dw, dh);
      const d = new ImageData(dw, dh);
      const s = diff(a, b, d);
      rows.push({ t, ...s, items: h3host.vfx.frame().items.length, drawn: h3host.renderer.drawn });
      const y = labelH + row * (dh + labelH);
      sheet.fillStyle = '#1d2230';
      sheet.fillRect(x0, y, 3 * dw, labelH);
      sheet.fillStyle = '#cfd6e4';
      sheet.fillText(`${t.toFixed(2)}s  mad ${Math.max(...s.mad).toFixed(2)}  >16 ${(s.over16 * 100).toFixed(2)}%`, x0 + 6, y + labelH / 2);
      sheet.putImageData(a, x0, y + labelH);
      sheet.putImageData(b, x0 + dw, y + labelH);
      sheet.putImageData(d, x0 + 2 * dw, y + labelH);
      sheet.strokeStyle = 'rgba(128,128,128,0.35)';
      for (let k = 0; k < 3; k += 1) sheet.strokeRect(x0 + k * dw + 0.5, y + labelH + 0.5, dw - 1, dh - 1);
    });
    stats[themeId] = rows;
    direct?.dispose();
    gl2.dispose();
    h3host.dispose();
  });
  return { stats, png: sheet.canvas.toDataURL('image/png') };
}

// ---------------------------------------------------------------- 3D

/** Throwaway effect for the proof: every layer is in ground space. Not part of the library. */
const groundTest = defineEffect({
  id: 'impact.ground-test',
  title: 'Ground test',
  category: 'impact',
  use: 'Throwaway effect for the three.js proof: a ring, flat diamonds and standing glows, all placed in ground space.',
  find: { en: ['ground ring', 'floor decal', 'proof'], zh: ['地面', '测试'] },
  events: [],
  timing: 'loop',
  duration: 1.2,
  release: 0.3,
  extent: 2,
  params: {},
  build(fx) {
    fx.shape(ring, { space: 'ground', size: 1.5, color: 'primary', color2: 'core', glow: 0.6, p: { radius: 0.8, width: 0.08, bloom: 0.6 } });
    fx.sprites({ space: 'ground', flat: true, sprite: 'diamond', count: 8, life: 1.2, from: { shape: 'ring', r: 0.85 }, speed: 0, size: 0.16, aspect: 2, rot: 'radial', color: 'accent', glow: 0.2, alphaOver: 1 });
    fx.sprites({ space: 'ground', sprite: 'glow', count: 5, life: 1.2, from: { shape: 'ring', r: 0.4 }, speed: 0, size: 0.3, color: 'core', glow: 1, alphaOver: fall(0.9) });
  },
});

type V3 = [number, number, number];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

interface Orientation { facing: number; ground: number; groundOffFloor: number; other: number; worstFacing: number }

/** Classify every quad and triangle of a frame: facing the camera, lying on the floor, or neither. */
function orientation(frame: Frame, forward: V3, floorY: number): Orientation {
  const o: Orientation = { facing: 0, ground: 0, groundOffFloor: 0, other: 0, worstFacing: 1 };
  const judge = (u: V3, v: V3, y: number): void => {
    const n = norm(cross(u, v));
    const f = Math.abs(dot(n, forward));
    if (Math.abs(u[1]) < 1e-5 && Math.abs(v[1]) < 1e-5 && Math.abs(n[1]) > 0.9999) {
      o.ground += 1;
      if (Math.abs(y - floorY) > 1e-4) o.groundOffFloor += 1;
    } else if (f > 0.9999) {
      o.facing += 1;
      o.worstFacing = Math.min(o.worstFacing, f);
    } else o.other += 1;
  };
  const m = frame.marks;
  const r = frame.verts;
  for (const item of frame.items) {
    if (item.kind === 'marks') {
      for (let i = item.first; i < item.first + item.count; i += 1) {
        const k = i * 20;
        judge([m[k + 4] ?? 0, m[k + 5] ?? 0, m[k + 6] ?? 0], [m[k + 8] ?? 0, m[k + 9] ?? 0, m[k + 10] ?? 0], m[k + 1] ?? 0);
      }
    } else if (item.kind === 'ribbon') {
      for (let i = item.first; i + 2 < item.first + item.count; i += 3) {
        const p = (j: number): V3 => [r[j * 12] ?? 0, r[j * 12 + 1] ?? 0, r[j * 12 + 2] ?? 0];
        const a = p(i);
        const b = p(i + 1);
        const c = p(i + 2);
        const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        if (Math.hypot(...cross(u, v)) < 1e-9) continue;
        judge(u, v, a[1]);
      }
    } else if (item.kind === 'shape' && !item.screen) judge(item.u, item.v, item.pos[1]);
    else if (item.kind === 'text') judge(item.u, item.v, item.pos[1]);
  }
  return o;
}

interface Placed { id: string | EffectDef; label: string; at: V3; age: number; direction?: V3; scale?: number }

function scene3d(w = 960, h = 600, themeId = 'neon'): Record<string, unknown> {
  const renderer = threeGl(w, h);
  const scene = new THREE.Scene();
  const sky = new THREE.Color('#1a1e28');
  scene.background = sky;
  const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  camera.position.set(0, 3.4, 9);
  camera.lookAt(0, 1, 0);
  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302820, 0.5));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(4, 8, 5);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a6272, roughness: 0.95 }));
  const front = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.8), new THREE.MeshStandardMaterial({ color: 0xb5523b, roughness: 0.7 }));
  front.position.set(-1.5, 0.8, 2.6);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 1), new THREE.MeshStandardMaterial({ color: 0x3b6fb5, roughness: 0.7 }));
  back.position.set(2.5, 1.2, -2.4);
  scene.add(ground, front, back);
  const solids: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [ground, front, back];

  const host = mountThree(THREE, { scene, camera, theme: theme(themeId), effects: [...EFFECTS, groundTest], seed: 7, lights: true, warm: false });
  const placed: Placed[] = [
    { id: 'impact.hit-spark', label: 'hit-spark, behind the red box', at: [-1.5, 1.3, 0.9], age: 0.09 },
    { id: 'slash.arc', label: 'slash.arc, in front of the blue box, direction up-right', at: [1.8, 1.5, -0.9], age: 0.12, direction: [0.7, 0.7, 0] },
    { id: 'projectile.bolt', label: 'bolt, far, direction +X -Z', at: [1.0, 4.2, -6], age: 0.3, direction: [1, 0, -1] },
    { id: 'signature.gravity-of-sparks', label: 'gravity-of-sparks, far', at: [-3.0, 3.6, -8], age: 1.6, scale: 0.8 },
    { id: groundTest, label: 'ground test (space: ground)', at: [0.3, 0.02, 1.4], age: 0.5 },
    { id: 'pickup.coin', label: 'coin with text', at: [3.0, 0.9, 1.6], age: 0.32 },
  ];
  for (const p of placed) {
    const def = typeof p.id === 'string' ? effect(p.id) : p.id;
    host.vfx.play(def, { x: p.at[0], y: p.at[1], z: p.at[2], direction: p.direction, scale: p.scale, seed: 3, offset: p.age, text: '+25' });
  }
  host.seek(0);

  const read = (): ImageData => {
    renderer.render(scene, camera);
    return grab(renderer.domElement, '#000', w, h);
  };
  const vfxMeshes = host.renderer.object.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh === true);
  const showMeshes = (on: boolean): void => {
    for (const m of vfxMeshes) m.visible = on && m.userData.shown === true;
  };
  for (const m of vfxMeshes) m.userData.shown = m.visible;

  // Pass 1: everything. Pass 2: no effect meshes (their lights stay, so only drawn pixels differ).
  const full = read();
  const callsFull = renderer.info.render.calls;
  showMeshes(false);
  const bare = read();
  showMeshes(true);
  // Pass 3: effects alone, nothing to hide them: their footprint.
  scene.background = new THREE.Color(0, 0, 0);
  for (const s of solids) s.visible = false;
  const alone = read();
  const callsAlone = renderer.info.render.calls;
  // Pass 4 and 5: where each box is visible, as white on black, with the other solids black (they still occlude).
  host.renderer.object.visible = false;
  for (const s of solids) s.visible = true;
  const black = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const original = solids.map((s) => s.material);
  const mask = (target: THREE.Object3D): ImageData => {
    for (const s of solids) s.material = s === target ? white : black;
    return read();
  };
  const maskFront = mask(front);
  const maskBack = mask(back);
  solids.forEach((s, i) => { s.material = original[i] ?? black; });
  host.renderer.object.visible = true;
  scene.background = sky;

  const n = w * h;
  const px = (img: ImageData, i: number): number => Math.max(img.data[i * 4] ?? 0, img.data[i * 4 + 1] ?? 0, img.data[i * 4 + 2] ?? 0);
  const changed = (i: number): boolean => {
    for (let c = 0; c < 3; c += 1) if (Math.abs((full.data[i * 4 + c] ?? 0) - (bare.data[i * 4 + c] ?? 0)) > 6) return true;
    return false;
  };
  const region = (m: ImageData | null): { footprint: number; changed: number } => {
    let footprint = 0;
    let hit = 0;
    for (let i = 0; i < n; i += 1) {
      if (m && px(m, i) < 128) continue;
      if (!m && (px(maskFront, i) >= 128 || px(maskBack, i) >= 128)) continue;
      if (px(alone, i) < 64) continue;
      footprint += 1;
      if (changed(i)) hit += 1;
    }
    return { footprint, changed: hit };
  };

  // Geometry checks on the frame itself.
  const view = viewFromCamera(camera);
  const frame = host.vfx.frame(view);
  const forward: V3 = [-view.normal[0], -view.normal[1], -view.normal[2]];
  const orient = orientation(frame, forward, 0.02);
  camera.updateMatrixWorld();
  let corners = 0;
  let outside = 0;
  const v = new THREE.Vector3();
  for (const item of frame.items) {
    if (item.kind !== 'marks') continue;
    for (let i = item.first; i < item.first + item.count; i += 1) {
      const k = i * 20;
      const m = frame.marks;
      for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        v.set(
          (m[k] ?? 0) + (m[k + 4] ?? 0) * cx + (m[k + 8] ?? 0) * cy,
          (m[k + 1] ?? 0) + (m[k + 5] ?? 0) * cx + (m[k + 9] ?? 0) * cy,
          (m[k + 2] ?? 0) + (m[k + 6] ?? 0) * cx + (m[k + 10] ?? 0) * cy,
        ).project(camera);
        corners += 1;
        if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || Math.abs(v.z) > 1) outside += 1;
      }
    }
  }
  const all = (pred: (o: THREE.Object3D) => boolean): boolean => {
    let ok = true;
    host.renderer.object.traverse((o) => { if (!pred(o)) ok = false; });
    return ok;
  };

  // Pictures: the scene, and the passes side by side at half size.
  const main = ctx2d(w, h);
  main.putImageData(full, 0, 0);
  main.font = '13px Consolas, monospace';
  main.fillStyle = 'rgba(0,0,0,0.55)';
  main.fillRect(0, 0, 470, 18 + placed.length * 16);
  main.fillStyle = '#e6ebf5';
  placed.forEach((p, i) => {
    v.set(p.at[0], p.at[1], p.at[2]).project(camera);
    const sx = (v.x * 0.5 + 0.5) * w;
    const sy = (0.5 - v.y * 0.5) * h;
    main.fillText(`${i + 1}  ${p.label}`, 8, 16 + i * 16);
    main.fillText(String(i + 1), sx + 4, sy - 4);
  });
  const passes = ctx2d(w, h);
  const half = (img: ImageData, x: number, y: number, label: string): void => {
    const c = ctx2d(w, h);
    c.putImageData(img, 0, 0);
    passes.drawImage(c.canvas, x, y, w / 2, h / 2);
    passes.fillStyle = '#e6ebf5';
    passes.font = '13px Consolas, monospace';
    passes.fillText(label, x + 6, y + 16);
  };
  const changedImg = new ImageData(w, h);
  for (let i = 0; i < n; i += 1) {
    const ch = changed(i);
    changedImg.data[i * 4] = ch ? 255 : px(maskFront, i) >= 128 ? 120 : 0;
    changedImg.data[i * 4 + 1] = ch ? 255 : 0;
    changedImg.data[i * 4 + 2] = ch ? 255 : px(maskBack, i) >= 128 ? 140 : 0;
    changedImg.data[i * 4 + 3] = 255;
  }
  half(bare, 0, 0, 'scene without effect meshes');
  half(alone, w / 2, 0, 'effects alone (footprint)');
  half(changedImg, 0, h / 2, 'white: pixels the effects changed; red/blue: box masks');
  half(full, w / 2, h / 2, 'final');

  return {
    png: main.canvas.toDataURL('image/png'),
    passes: passes.canvas.toDataURL('image/png'),
    items: frame.items.length,
    drawn: host.renderer.drawn,
    calls: { full: callsFull, alone: callsAlone, solids: solids.length },
    orientation: orient,
    view: { right: view.right, up: view.up, normal: view.normal },
    occlusion: { frontBox: region(maskFront), backBox: region(maskBack), open: region(null) },
    clipping: { corners, outside },
    flags: {
      allIsVfx: all((o) => o.userData.isVfx === true),
      noFrustumCulling: all((o) => !(o as THREE.Mesh).isMesh || o.frustumCulled === false),
      groupAtIdentity: host.renderer.object.matrixWorld.equals(new THREE.Matrix4()),
    },
    lights: host.renderer.lights.map((l) => ({ intensity: +l.intensity.toFixed(3), distance: +l.distance.toFixed(3), pos: l.position.toArray().map((x) => +x.toFixed(2)), color: `#${l.color.getHexString()}` })),
    directions: placed.filter((p) => p.direction).map((p) => {
      const d = p.direction ?? [1, 0, 0];
      return { label: p.label, viewAngleDeg: +(Math.atan2(dot(view.up as V3, d), dot(view.right as V3, d)) * 180 / Math.PI).toFixed(1) };
    }),
  };
}

/** Throwaway warp effect: a screen warp with a plain ring as its declared fallback. */
const warpTest = defineEffect({
  id: 'screen.warp-test',
  title: 'Warp test',
  category: 'screen',
  use: 'Throwaway effect for the three.js proof: a scene-image warp whose fallback is a ring, to test the skip path.',
  find: { en: ['warp', 'ripple', 'proof'], zh: ['扭曲', '测试'] },
  events: [],
  timing: 'once',
  duration: 1,
  extent: 2,
  params: {},
  build(fx) {
    const ripple = defineShape({ name: 'warp-test', about: 'Shifts the scene sideways.', params: {}, glsl: 'vec2 warp(vec2 uv) { return vec2(0.01, 0.0); }', warp: true });
    fx.post(ripple, { fallback: { shape: ring, spec: { size: 1, color: 'primary' } } });
  },
});

/** The warp skip path: the renderer alone given a warp item, and the host, which must get the fallback drawn. */
function warps(): Record<string, unknown> {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 100);
  camera.position.z = 10;
  const raw = createVfx({ theme: theme('neon'), effects: [warpTest], unit: 1, sceneImage: true });
  raw.play(warpTest, { seed: 1, offset: 0.3 });
  raw.setTime(0);
  const frame = raw.frame(viewFromCamera(camera));
  const renderer = createThreeRenderer(THREE);
  scene.add(renderer.object);
  renderer.update(frame, camera, { width: 256, height: 256 });
  threeGl(256, 256).render(scene, camera);
  const skipped = { items: frame.items.map((i) => (i.kind === 'shape' ? `shape:${i.def.name}${i.def.warp ? ' (warp)' : ''}` : i.kind)), drawn: renderer.drawn };
  renderer.dispose();
  const host = mountThree(THREE, { scene, camera, theme: theme('neon'), effects: [warpTest] });
  host.vfx.play(warpTest, { seed: 1, offset: 0.3 });
  host.seek(0);
  threeGl(256, 256).render(scene, camera);
  const f = host.vfx.frame();
  const viaHost = { items: f.items.map((i) => (i.kind === 'shape' ? `shape:${i.def.name}${i.def.warp ? ' (warp)' : ''}` : i.kind)), drawn: host.renderer.drawn };
  host.dispose();
  return { rendererGivenWarp: skipped, hostFallback: viaHost, groupRemovedOnDispose: scene.children.length === 0 };
}

// ---------------------------------------------------------------- depth against a floor and a character

interface DepthCase {
  name: string;
  effect: string | EffectDef;
  at: V3;
  age: number;
  /** Which pixels count: the whole effect, or only the part of it in front of the box. */
  over: 'all' | 'box';
  /** The share of those pixels that must show (min) or must stay hidden (max). */
  min?: number;
  max?: number;
}

/**
 * Effects against a floor at y = 0 and a box standing on it, from a low and a high camera, with the renderer's depth
 * corrections on (the default) and off. Each case reports how much of the effect's own picture is visible.
 */
function depth3d(w = 640, h = 400): Record<string, unknown> {
  const renderer = threeGl(w, h);
  const cases: DepthCase[] = [
    { name: 'ground ring on the floor', effect: groundTest, at: [-3, 0, 1], age: 0.5, over: 'all', min: 0.97 },
    { name: 'blast standing on the floor', effect: 'explosion.blast', at: [3, 0, 1], age: 0.2, over: 'all', min: 0.9 },
    { name: 'shield round the box', effect: 'shield.bubble', at: [0, 0.8, 0], age: 0.5, over: 'box', min: 0.8 },
    { name: 'hit spark behind the box', effect: 'impact.hit-spark', at: [0, 0.8, -2], age: 0.08, over: 'box', max: 0.02 },
    { name: 'blast behind the box', effect: 'explosion.blast', at: [0, 0, -3], age: 0.2, over: 'box', max: 0.02 },
  ];
  const cameras: { name: string; pos: V3; look: V3 }[] = [
    { name: 'low (15 degrees)', pos: [0, 3.4, 9], look: [0, 1, 0] },
    { name: 'high (45 degrees)', pos: [0, 7.5, 7], look: [0, 0.5, 0] },
  ];
  const rows: Record<string, unknown>[] = [];
  const sheet = ctx2d(w * cameras.length, h * 2);
  let ok = true;
  [1, 0].forEach((bias, bi) => {
    cameras.forEach((cam, ci) => {
      const scene = new THREE.Scene();
      const sky = new THREE.Color('#1a1e28');
      scene.background = sky;
      const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
      camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
      camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
      scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302820, 1.2));
      const floor: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a6272, roughness: 0.95 }));
      const box: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xb5523b, roughness: 0.7 }));
      box.position.set(0, 0.8, 0);
      scene.add(floor, box);
      const read = (): ImageData => {
        renderer.render(scene, camera);
        return grab(renderer.domElement, '#000', w, h);
      };
      const lum = (img: ImageData, i: number): number => Math.max(img.data[i * 4] ?? 0, img.data[i * 4 + 1] ?? 0, img.data[i * 4 + 2] ?? 0);
      // Where the box shows, as white on black.
      const keep = [floor.material, box.material];
      floor.material = new THREE.MeshBasicMaterial({ color: 0x000000 });
      box.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
      scene.background = new THREE.Color(0, 0, 0);
      const boxMask = read();
      floor.material = keep[0] ?? floor.material;
      box.material = keep[1] ?? box.material;
      scene.background = sky;
      const bare = read();
      const all = ctx2d(w, h);
      all.putImageData(bare, 0, 0);
      for (const c of cases) {
        const def = typeof c.effect === 'string' ? effect(c.effect) : c.effect;
        const host = mountThree(THREE, { scene, camera, theme: theme('neon'), effects: [...EFFECTS, groundTest], seed: 7, depthBias: bias, warm: false });
        host.vfx.play(def, { x: c.at[0], y: c.at[1], z: c.at[2], seed: 3, offset: c.age });
        host.seek(0);
        const full = read();
        floor.visible = false;
        box.visible = false;
        scene.background = new THREE.Color(0, 0, 0);
        const alone = read();
        floor.visible = true;
        box.visible = true;
        scene.background = sky;
        let footprint = 0;
        let seen = 0;
        for (let i = 0; i < w * h; i += 1) {
          if (lum(alone, i) < 48) continue;
          if (c.over === 'box' && lum(boxMask, i) < 128) continue;
          footprint += 1;
          let changed = false;
          for (let k = 0; k < 3; k += 1) if (Math.abs((full.data[i * 4 + k] ?? 0) - (bare.data[i * 4 + k] ?? 0)) > 6) changed = true;
          if (changed) seen += 1;
        }
        const share = footprint > 0 ? seen / footprint : 0;
        const pass = footprint > 40 && (c.min === undefined || share >= c.min) && (c.max === undefined || share <= c.max);
        // The corrections must fix the first three cases and must not break the last two; without them the first
        // three are expected to fail, which is what shows the test can tell.
        if (bias > 0 && !pass) ok = false;
        rows.push({ camera: cam.name, depthBias: bias, case: c.name, footprint, visible: +share.toFixed(3), wants: c.min !== undefined ? `>= ${c.min}` : `<= ${c.max}`, pass });
        // One picture with every case drawn: add this effect's pixels onto the running picture.
        const img = all.getImageData(0, 0, w, h);
        for (let i = 0; i < w * h; i += 1) {
          let changed = false;
          for (let k = 0; k < 3; k += 1) if (Math.abs((full.data[i * 4 + k] ?? 0) - (bare.data[i * 4 + k] ?? 0)) > 6) changed = true;
          if (changed) for (let k = 0; k < 3; k += 1) img.data[i * 4 + k] = full.data[i * 4 + k] ?? 0;
        }
        all.putImageData(img, 0, 0);
        host.dispose();
      }
      sheet.drawImage(all.canvas, ci * w, bi * h);
      sheet.fillStyle = 'rgba(0,0,0,0.55)';
      sheet.fillRect(ci * w, bi * h, 330, 20);
      sheet.fillStyle = '#e6ebf5';
      sheet.font = '13px Consolas, monospace';
      sheet.fillText(`${cam.name}, depth corrections ${bias > 0 ? 'on' : 'off'}`, ci * w + 6, bi * h + 14);
    });
  });
  return { ok, rows, png: sheet.canvas.toDataURL('image/png') };
}

// ---------------------------------------------------------------- perspective: three against gl2, one Frame

interface PerspCamera { name: string; pitch: number; yaw: number }
/** The OpenGames proof game's camera (0.6 rad above the horizon, straight on), and a higher one turned to the side. */
const PERSP_CAMERAS: PerspCamera[] = [
  { name: 'pitch 0.6', pitch: 0.6, yaw: 0 },
  { name: 'pitch 0.9 yaw 0.6', pitch: 0.9, yaw: 0.6 },
];

export interface PerspRow {
  theme: string; effect: string; camera: string; t: number;
  /** 'first' and 'last' are the first and last 1/60 s moments at which the effect draws any pixel. */
  which: 'first' | 'last' | 'between';
  footprint: number; mad: number; over16: number; max: number;
}

const perspCanvas = document.createElement('canvas');
let perspGl: { gl: WebGL2RenderingContext; renderer: ReturnType<typeof createGl2Renderer> } | null = null;

/**
 * Difference over the pixels either picture touches (differs from the plain background), as
 * tools/opengames-check.mjs measures it: a small effect is not diluted by the empty screen round it.
 */
export function footDiff(a: ImageData, b: ImageData, out: ImageData | null): { footprint: number; mad: number; over16: number; max: number } {
  const bg = [a.data[0] ?? 0, a.data[1] ?? 0, a.data[2] ?? 0];
  let footprint = 0;
  let sum = 0;
  let over = 0;
  let max = 0;
  for (let i = 0; i < a.width * a.height; i += 1) {
    let touched = false;
    let worst = 0;
    let d3 = 0;
    for (let c = 0; c < 3; c += 1) {
      const x = a.data[i * 4 + c] ?? 0;
      const y = b.data[i * 4 + c] ?? 0;
      if (x !== bg[c] || y !== bg[c]) touched = true;
      const d = Math.abs(x - y);
      d3 += d;
      if (d > worst) worst = d;
      if (out) out.data[i * 4 + c] = Math.min(255, d * 8);
    }
    if (out) out.data[i * 4 + 3] = 255;
    if (!touched) continue;
    footprint += 1;
    sum += d3;
    if (worst > 16) over += 1;
    if (worst > max) max = worst;
  }
  return { footprint, mad: footprint > 0 ? sum / (footprint * 3) : 0, over16: footprint > 0 ? over / footprint : 0, max };
}

/**
 * The same Frame drawn by gl2 (given projection x view as one matrix, as a game's own canvas would) and by three
 * (given the camera), under perspective cameras, at the first and last moments the effect draws anything and at
 * evenly spaced moments between. One sheet per theme: gl2 | three | difference x8 at each row's worst moment.
 */
function persp3d(themeIds: string[], ids: string[], o: { moments?: number; width?: number; height?: number } = {}): { rows: PerspRow[]; sheets: Record<string, string> } {
  const w = o.width ?? 640;
  const h = o.height ?? 360;
  const between = o.moments ?? 6;
  if (perspCanvas.width !== w || perspCanvas.height !== h) {
    perspCanvas.width = w;
    perspCanvas.height = h;
  }
  if (!perspGl) {
    const gl = perspCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('persp3d: no WebGL2');
    perspGl = { gl, renderer: createGl2Renderer(gl) };
  }
  const { gl, renderer: gl2 } = perspGl;
  const three = threeGl(w, h);
  const bg = BG.dark;
  const at: V3 = [0, 1, 0];
  const viewProj = new THREE.Matrix4();
  const alpha = new Uint8Array(w * h * 4);
  const rows: PerspRow[] = [];
  const sheets: Record<string, string> = {};
  const cw = w / 2;
  const ch = h / 2;
  const labelH = 18;
  const drawGl2 = (frame: Frame): void => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl2.draw(frame, { viewProj: viewProj.elements, width: w, height: h, pixelRatio: 1 });
  };
  for (const themeId of themeIds) {
    const th = theme(themeId);
    const sheet = ctx2d(3 * cw, ids.length * PERSP_CAMERAS.length * (ch + labelH));
    sheet.fillStyle = '#000';
    sheet.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
    sheet.font = '12px Consolas, monospace';
    sheet.textBaseline = 'middle';
    let sheetRow = 0;
    for (const id of ids) {
      const def = effect(id);
      const cyclic = def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
      const stopAt = cyclic ? Math.max(def.duration * 2, 1.2) : undefined;
      const total = stopAt === undefined ? def.duration : stopAt + (def.release ?? 0.3);
      const play = { x: at[0], y: at[1], z: at[2], seed: 1, intensity: 1, rotation: 0, text: '+25', ...(stopAt === undefined ? {} : { hold: stopAt }) };
      const player = (): ReturnType<typeof createVfx> => {
        const vfx = createVfx({ theme: th, effects: EFFECTS, unit: 1, seed: 7, density: 1, reducedMotion: false, yDown: false });
        vfx.setTime(0);
        vfx.play(def, play);
        return vfx;
      };
      for (const cam of PERSP_CAMERAS) {
        // Framed as the proof game frames an effect: its whole extent on screen.
        const camera = new THREE.PerspectiveCamera(50, w / h, 0.05, 200);
        const dist = (def.extent * 1.15) / Math.tan((25 * Math.PI) / 180);
        camera.position.set(
          at[0] + dist * Math.cos(cam.pitch) * Math.sin(cam.yaw), at[1] + dist * Math.sin(cam.pitch), at[2] + dist * Math.cos(cam.pitch) * Math.cos(cam.yaw),
        );
        camera.lookAt(at[0], at[1], at[2]);
        camera.updateMatrixWorld();
        viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const view = viewFromCamera(camera);
        // Pass 1, every 1/60 s: which moments draw any pixel at all.
        const lit: number[] = [];
        const scan = player();
        for (let k = 0; k <= Math.ceil(total * 60) + 6; k += 1) {
          const t = 0.012 + k / 60;
          scan.setTime(t);
          const frame = scan.frame(view);
          if (frame.items.length === 0) continue;
          drawGl2(frame);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, alpha);
          for (let i = 3; i < alpha.length; i += 4) {
            if ((alpha[i] ?? 0) > 0 || (alpha[i - 1] ?? 0) > 0 || (alpha[i - 2] ?? 0) > 0 || (alpha[i - 3] ?? 0) > 0) {
              lit.push(t);
              break;
            }
          }
        }
        scan.clear();
        const first = lit[0];
        const last = lit[lit.length - 1];
        if (first === undefined || last === undefined) {
          rows.push({ theme: themeId, effect: id, camera: cam.name, t: 0, which: 'first', footprint: 0, mad: 0, over16: 0, max: 0 });
          continue;
        }
        const moments = new Map<number, PerspRow['which']>([[first, 'first']]);
        for (let i = 1; i <= between; i += 1) {
          const t = lit[Math.round(((lit.length - 1) * i) / (between + 1))];
          if (t !== undefined && !moments.has(t)) moments.set(t, 'between');
        }
        moments.set(last, 'last');
        // Pass 2: the chosen moments, the one Frame drawn by both renderers.
        const vfx = player();
        const scene = new THREE.Scene();
        const tr = createThreeRenderer(THREE);
        scene.add(tr.object);
        let worst: { a: ImageData; b: ImageData; d: ImageData; row: PerspRow } | null = null;
        for (const [t, which] of [...moments.entries()].sort((x, y) => x[0] - y[0])) {
          vfx.setTime(t);
          const frame = vfx.frame(view);
          drawGl2(frame);
          tr.update(frame, camera);
          three.render(scene, camera);
          const a = grab(perspCanvas, bg, w, h);
          const b = grab(three.domElement, bg, w, h);
          const d = new ImageData(w, h);
          const s = footDiff(a, b, d);
          const row: PerspRow = { theme: themeId, effect: id, camera: cam.name, t: +t.toFixed(4), which, ...s };
          rows.push(row);
          if (!worst || s.mad > worst.row.mad) worst = { a, b, d, row };
        }
        tr.dispose();
        vfx.clear();
        if (worst) {
          const y = sheetRow * (ch + labelH);
          sheet.fillStyle = '#1d2230';
          sheet.fillRect(0, y, 3 * cw, labelH);
          sheet.fillStyle = '#cfd6e4';
          const r = worst.row;
          sheet.fillText(`${themeId} ${id} ${cam.name} t ${r.t}s (${r.which}): gl2 | three | diff x8   MAD ${r.mad.toFixed(2)} >16 ${(r.over16 * 100).toFixed(1)}%`, 6, y + labelH / 2);
          [worst.a, worst.b, worst.d].forEach((img, k) => {
            const c = ctx2d(w, h);
            c.putImageData(img, 0, 0);
            sheet.imageSmoothingEnabled = false;
            sheet.drawImage(c.canvas, k * cw, y + labelH, cw, ch);
          });
        }
        sheetRow += 1;
      }
    }
    sheets[themeId] = sheet.canvas.toDataURL('image/png');
  }
  return { rows, sheets };
}

const api = {
  effects: () => EFFECTS.map((e) => e.id),
  compare,
  scene3d,
  depth3d,
  persp3d,
  warps,
};

declare global {
  interface Window { __stage3: typeof api }
}
window.__stage3 = api;
