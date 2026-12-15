// Runs inside headless Chrome for tools/compare3.mjs --art. A play drawn in another art style than the stage's
// (PlayOptions.theme) carries that style on its draw items (item.art). It must draw exactly what the same play draws,
// plain, on a stage of that style: in both renderers, at any pixel ratio, and without its style reaching other plays.
import * as THREE from 'three';
import type { Frame } from '../../core/frame.ts';
import { createVfx } from '../../core/player.ts';
import type { Vfx } from '../../core/player.ts';
import type { PlayOptions } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { viewFromCamera } from '../../hosts/three.ts';
import { createGl2Renderer } from '../../render/gl2/renderer.ts';
import type { Gl2Renderer } from '../../render/gl2/renderer.ts';
import { createThreeRenderer } from '../../render/three/renderer.ts';
import type { ThreeRenderer } from '../../render/three/renderer.ts';
import { effect, footDiff, grab, theme, threeGl } from './stage3.ts';

/** Grey, so dark ink outlines and bright light both show against it. */
const BG = '#6d7580';

export interface ArtPass { ratio: number; /** three is given the size instead of reading it at draw time. */ fixed?: boolean }

export interface ArtRow {
  test: string; effect: string; stage: string; art: string; ratio: number; fixed: boolean;
  renderer: 'gl2' | 'three' | 'three vs gl2';
  moments: number; worstMad: number; worstAt: number; footprint: number; over16: number; max: number;
  /** Items of the styled frames that carried an art style, of all their items: shows the per-item path was used. */
  artItems: string;
}

interface Stage {
  w: number; h: number; ratio: number; fixed: boolean;
  camera: THREE.PerspectiveCamera; viewProj: THREE.Matrix4;
  scene: THREE.Scene; three: ThreeRenderer;
}

const canvas = document.createElement('canvas');
let gl2: { gl: WebGL2RenderingContext; renderer: Gl2Renderer } | null = null;

function stage(w: number, h: number, pass: ArtPass, at: readonly number[], radius: number): Stage {
  const dw = Math.round(w * pass.ratio);
  const dh = Math.round(h * pass.ratio);
  if (canvas.width !== dw || canvas.height !== dh) {
    canvas.width = dw;
    canvas.height = dh;
  }
  if (!gl2) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('art3: no WebGL2');
    gl2 = { gl, renderer: createGl2Renderer(gl) };
  }
  // The OpenGames proof game's camera: 0.6 rad above the horizon, the whole effect on screen.
  const camera = new THREE.PerspectiveCamera(50, w / h, 0.05, 200);
  const dist = (radius * 1.15) / Math.tan((25 * Math.PI) / 180);
  camera.position.set(at[0] ?? 0, (at[1] ?? 0) + dist * Math.sin(0.6), (at[2] ?? 0) + dist * Math.cos(0.6));
  camera.lookAt(at[0] ?? 0, at[1] ?? 0, at[2] ?? 0);
  camera.updateMatrixWorld();
  const viewProj = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const scene = new THREE.Scene();
  const three = createThreeRenderer(THREE);
  scene.add(three.object);
  return { w, h, ratio: pass.ratio, fixed: pass.fixed === true, camera, viewProj, scene, three };
}

/** Draw frames one over another, as one frame holding all their items in that order would be drawn. */
function drawGl2(s: Stage, frames: Frame[]): ImageData {
  if (!gl2) throw new Error('art3: no gl2 target');
  const { gl, renderer } = gl2;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  for (const f of frames) renderer.draw(f, { viewProj: s.viewProj.elements, width: canvas.width, height: canvas.height, pixelRatio: s.ratio });
  return grab(canvas, BG, canvas.width, canvas.height);
}

function drawThree(s: Stage, frames: Frame[]): ImageData {
  const r = threeGl(s.w, s.h, s.ratio);
  const size = s.fixed ? { width: canvas.width, height: canvas.height, pixelRatio: s.ratio } : undefined;
  frames.forEach((f, i) => {
    r.autoClear = i === 0;
    s.three.update(f, s.camera, size);
    r.render(s.scene, s.camera);
  });
  r.autoClear = true;
  return grab(r.domElement, BG, canvas.width, canvas.height);
}

const player = (stageTheme: string): Vfx =>
  // Flash limiting off: it counts flashes across plays, so one player with several plays would legitimately drop some.
  createVfx({ theme: theme(stageTheme), effects: EFFECTS, unit: 1, seed: 7, density: 1, reducedMotion: false, yDown: false, flashSafe: false });

interface Worst { n: number; mad: number; at: number; footprint: number; over16: number; max: number }
const worst0 = (): Worst => ({ n: 0, mad: 0, at: 0, footprint: 0, over16: 0, max: 0 });
function note(w: Worst, d: { footprint: number; mad: number; over16: number; max: number }, t: number): void {
  if (d.footprint === 0) return;
  w.n += 1;
  if (d.mad >= w.mad) { w.mad = d.mad; w.at = t; w.footprint = d.footprint; }
  w.over16 = Math.max(w.over16, d.over16);
  w.max = Math.max(w.max, d.max);
}

let sheet: CanvasRenderingContext2D | null = null;
let sheetRow = 0;
function cell(row: number, images: ImageData[], label: string, cw: number, ch: number): void {
  if (!sheet) return;
  const y = row * (ch + 18);
  sheet.fillStyle = '#cfd6e4';
  sheet.font = '12px Consolas, monospace';
  sheet.fillText(label, 6, y + 13);
  images.forEach((img, k) => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    c.getContext('2d')?.putImageData(img, 0, 0);
    sheet?.drawImage(c, k * cw, y + 18, cw, ch);
  });
}

/**
 * Per effect and pair [stage theme, art theme]: (a) the play given `theme: art` on a stage of the stage theme against
 * (b) the plain play on a stage of the art theme, at every 1/30 s of its life. Then one frame of four plays side by side
 * in three styles against those plays drawn alone on stages of their own styles, one after another.
 */
function run(o: { effects: string[]; pairs: [string, string][]; passes: ArtPass[]; width?: number; height?: number; step?: number }): { rows: ArtRow[]; png: string } {
  const w = o.width ?? 400;
  const h = o.height ?? 240;
  const step = o.step ?? 1 / 30;
  const rows: ArtRow[] = [];
  const cw = w / 2;
  const ch = h / 2;
  const sheetRows = o.passes.length * (o.effects.length * o.pairs.length + 1);
  const c = document.createElement('canvas');
  c.width = 5 * cw;
  c.height = sheetRows * (ch + 18);
  sheet = c.getContext('2d');
  if (sheet) {
    sheet.fillStyle = '#000';
    sheet.fillRect(0, 0, c.width, c.height);
  }
  sheetRow = 0;
  const push = (test: string, id: string, st: string, art: string, pass: ArtPass, name: ArtRow['renderer'], wst: Worst, artItems: string): void => {
    rows.push({
      test, effect: id, stage: st, art, ratio: pass.ratio, fixed: pass.fixed === true, renderer: name, moments: wst.n,
      worstMad: +wst.mad.toFixed(3), worstAt: +wst.at.toFixed(4), footprint: wst.footprint, over16: +wst.over16.toFixed(4), max: wst.max, artItems,
    });
  };
  for (const pass of o.passes) {
    for (const id of o.effects) {
      const def = effect(id);
      const cyclic = def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
      const stopAt = cyclic ? Math.max(def.duration * 2, 1.2) : undefined;
      const total = stopAt === undefined ? def.duration : stopAt + (def.release ?? 0.3);
      const play: PlayOptions = { x: 0, y: 1, z: 0, seed: 1, intensity: 1, rotation: 0, text: '+25', ...(stopAt === undefined ? {} : { hold: stopAt }) };
      for (const [st, art] of o.pairs) {
        const s = stage(w, h, pass, [0, 1, 0], def.extent);
        const view = viewFromCamera(s.camera);
        const a = player(st);
        a.setTime(0);
        a.play(def, { ...play, theme: theme(art) });
        const b = player(art);
        b.setTime(0);
        b.play(def, play);
        const g = worst0();
        const t3 = worst0();
        const x = worst0();
        let items = 0;
        let styled = 0;
        let best: { fp: number; images: ImageData[]; t: number } | null = null;
        for (let t = 0.012; t <= total + 0.05; t += step) {
          a.setTime(t);
          b.setTime(t);
          const fa = a.frame(view);
          const fb = b.frame(view);
          if (fa.items.length === 0 && fb.items.length === 0) continue;
          items += fa.items.length;
          styled += fa.items.filter((it) => it.art !== undefined).length;
          const ga = drawGl2(s, [fa]);
          const gb = drawGl2(s, [fb]);
          const ta = drawThree(s, [fa]);
          const tb = drawThree(s, [fb]);
          const dg = footDiff(ga, gb, null);
          note(g, dg, t);
          note(t3, footDiff(ta, tb, null), t);
          const out = new ImageData(ga.width, ga.height);
          note(x, footDiff(ta, ga, out), t);
          if (!best || dg.footprint > best.fp) best = { fp: dg.footprint, images: [ga, gb, ta, tb, out], t };
        }
        const tag = `${styled}/${items}`;
        push('styled play', id, st, art, pass, 'gl2', g, tag);
        push('styled play', id, st, art, pass, 'three', t3, tag);
        push('styled play', id, st, art, pass, 'three vs gl2', x, tag);
        if (best) cell(sheetRow, best.images, `x${pass.ratio}${pass.fixed ? ' fixed' : ''} ${id} on ${st} as ${art}, t ${best.t.toFixed(2)}: gl2 (a) | gl2 (b) | three (a) | three (b) | three-gl2 (a) x8`, cw, ch);
        sheetRow += 1;
        a.clear();
        b.clear();
        s.three.dispose();
      }
    }
    // Four plays side by side on a neon stage: plain, as pixel, as toon, plain. Each must draw as it does alone.
    const lineup: { id: string; x: number; art: string | null }[] = [
      { id: 'explosion.blast', x: -3, art: null }, { id: 'explosion.blast', x: -1, art: 'pixel' },
      { id: 'pickup.coin', x: 1, art: 'toon' }, { id: 'pickup.coin', x: 3, art: null },
    ];
    const s = stage(w, h, pass, [0, 1, 0], 4.6);
    const view = viewFromCamera(s.camera);
    const together = player('neon');
    together.setTime(0);
    const alone = lineup.map((p, i) => {
      const opts: PlayOptions = { x: p.x, y: 1, z: 0, seed: 1 + i, intensity: 1, rotation: 0, text: '+25' };
      together.play(effect(p.id), p.art ? { ...opts, theme: theme(p.art) } : opts);
      const v = player(p.art ?? 'neon');
      v.setTime(0);
      v.play(effect(p.id), opts);
      return v;
    });
    const g = worst0();
    const t3 = worst0();
    let items = 0;
    let styled = 0;
    let best: { fp: number; images: ImageData[]; t: number } | null = null;
    for (let t = 0.012; t <= 1.2; t += step) {
      together.setTime(t);
      const f = together.frame(view);
      items += f.items.length;
      styled += f.items.filter((it) => it.art !== undefined).length;
      const parts = alone.map((v) => {
        v.setTime(t);
        return v.frame(view);
      });
      const ga = drawGl2(s, [f]);
      const gb = drawGl2(s, parts);
      const ta = drawThree(s, [f]);
      const out = new ImageData(ga.width, ga.height);
      const tb = drawThree(s, parts);
      const dg = footDiff(ga, gb, out);
      note(g, dg, t);
      note(t3, footDiff(ta, tb, null), t);
      if (!best || dg.footprint > best.fp) best = { fp: dg.footprint, images: [ga, gb, ta, tb, out], t };
    }
    push('side by side', 'blast, blast as pixel, coin as toon, coin', 'neon', 'mixed', pass, 'gl2', g, `${styled}/${items}`);
    push('side by side', 'blast, blast as pixel, coin as toon, coin', 'neon', 'mixed', pass, 'three', t3, `${styled}/${items}`);
    if (best) cell(sheetRow, best.images, `x${pass.ratio}${pass.fixed ? ' fixed' : ''} side by side, t ${best.t.toFixed(2)}: gl2 one frame | gl2 each alone | three one frame | three each alone | gl2 diff x8`, cw, ch);
    sheetRow += 1;
    together.clear();
    for (const v of alone) v.clear();
    s.three.dispose();
  }
  const png = c.toDataURL('image/png');
  sheet = null;
  return { rows, png };
}

const api = { run };
declare global {
  interface Window { __art3: typeof api }
}
window.__art3 = api;
