// A side-by-side field study. No catalogue effects, live solver or animation loop.
import * as THREE from 'three';
import { createVfx, FIELD_PATH_NAMES, loadFieldPaths } from '../../core/index.ts';
import type { EffectDef, FieldSpec, FieldPathName } from '../../core/index.ts';
import { viewFromCamera } from '../../hosts/three.ts';
import { createCanvas2dRenderer } from '../../render/canvas2d/renderer.ts';
import { createGl2Renderer, ortho2d } from '../../render/gl2/renderer.ts';
import { createThreeRenderer } from '../../render/three/renderer.ts';
import { neon } from '../../themes/neon.ts';

const width = 1280, height = 720;
function canvas(w = width, h = height) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return c;
}
type Study = FieldPathName | 'plane' | 'sphere' | 'cone' | 'box';
function study(name: Study, count: number): EffectDef {
  const spec: FieldSpec = { name: 'grains', sprite: 'disc', count, life: 2, size: count > 10000 ? 0.007 : 0.023,
    alpha: count > 10000 ? 0.28 : 0.8, alphaOver: 1, color: ['core', 'accent', 'primary'], glow: 0.45, speed: [0.7, 1.8] };
  if (name === 'sphere') spec.from3d = { shape: 'sphere', r: 0.12 };
  else if (name === 'cone') { spec.from3d = { shape: 'cone', r: 0.42, h: 0.92 }; spec.tilt = 0.35; }
  else if (name === 'box') { spec.from3d = { shape: 'box', w: 2, h: 1.3, d: 1.4 }; spec.speed = 0; }
  else if (name !== 'plane') {
    spec.path = name;
    if (count < 10000) spec.color = name === 'sparks' || name === 'debris' ? ['core', 'gold', 'bad'] : ['core', 'primary', 'secondary'];
    if (name === 'vortex' || name === 'fountain') spec.emit = 1.6;
    if (name === 'sparks') { spec.sprite = 'spark'; spec.aspect = 3; spec.rot = 'velocity'; }
  }
  return { id: 'impact.grains', category: 'impact', title: 'Grains', use: 'Compare field motion.',
    find: { en: ['dust', 'grains', 'spray'], zh: ['粒子', '尘'] }, events: [], params: {}, extent: 3,
    timing: 'once', duration: 4, build(fx) { fx.field(spec); } };
}

export async function render(directory: string) {
  const fieldPaths = await loadFieldPaths(FIELD_PATH_NAMES, directory);
  const flat = canvas(), gl = flat.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })!;
  let glInstances = 0, glTriangles = 0;
  const draw = gl.drawArraysInstanced.bind(gl);
  gl.drawArraysInstanced = (mode, first, vertices, instances) => {
    glInstances = instances; glTriangles = instances * vertices / 3;
    draw(mode, first, vertices, instances);
  };
  const web = createGl2Renderer(gl), opts = { width, height, viewProj: ortho2d(width, height) };
  const three = new THREE.WebGLRenderer({ canvas: canvas(), antialias: false, preserveDrawingBuffer: true });
  const space = createThreeRenderer(THREE), scene = new THREE.Scene(); scene.add(space.object);
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
  const cpu = canvas(), fallback = createCanvas2dRenderer(cpu);
  const sheet = canvas(960, 792), ctx = sheet.getContext('2d')!;
  ctx.fillStyle = '#101521'; ctx.fillRect(0, 0, sheet.width, sheet.height);
  gl.clearColor(0.045, 0.061, 0.1, 1); three.setClearColor(0x0c101a);
  const pixel = new Uint8Array(4);
  const gpu = (g: WebGLRenderingContext | WebGL2RenderingContext) => {
    const ext = g.getExtension('WEBGL_debug_renderer_info');
    return g.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : g.RENDERER);
  };
  const results = [];
  for (const [row, name] of (['plane', 'sphere', 'cone', 'box', ...FIELD_PATH_NAMES] as const).entries()) {
    const t = name === 'fountain' || name === 'vortex' ? 1.75 : name === 'sparks' ? 0.91 : 0.86;
    const y = ['plane', 'sphere', 'box'].includes(name) ? 0 : name === 'sparks' ? 0.4 : 0.88;
    const def = study(name, 3400), unit = 177;
    const p = createVfx({ theme: neon, effects: [def], fieldPaths, unit, yDown: true });
    p.play(def, { seed: 17, x: width / 2, y: height / 2 + y * unit }); p.setTime(t);
    const frame = p.frame(); gl.clear(gl.COLOR_BUFFER_BIT); web.draw(frame, opts);
    fallback.draw(frame, new DOMMatrix());
    const q = createVfx({ theme: neon, effects: [def], fieldPaths, unit: 1 });
    q.play(def, { seed: 17 }); q.setTime(t);
    camera.position.set(4.6, y + 1.6, 1.4); camera.lookAt(0, y, 0);
    space.update(q.frame(viewFromCamera(camera)), camera); three.render(scene, camera);
    const x = row % 2 * 480, top = Math.floor(row / 2) * 198;
    ctx.fillStyle = '#ecf4ff'; ctx.font = 'bold 15px sans-serif'; ctx.fillText(name, x + 10, top + 21);
    for (const [k, image] of [flat, three.domElement, cpu].entries()) {
      const left = x + k * 157 + 8;
      ctx.drawImage(image, 280, 0, 720, 720, left, top + 28, 148, 148);
      ctx.fillStyle = '#b3c3d3'; ctx.font = '12px sans-serif'; ctx.fillText(['gl2 / front', 'three / side', 'Canvas / capped'][k]!, left, top + 191);
    }
  }
  const strip = canvas(940, 720), ink = strip.getContext('2d')!;
  ink.fillStyle = '#101521'; ink.fillRect(0, 0, strip.width, strip.height);
  for (const [i, name] of FIELD_PATH_NAMES.entries()) {
    const def = study(name, 360);
    const player = createVfx({ theme: neon, effects: [def], fieldPaths, unit: 200, yDown: true });
    player.play(def, { seed: 5, x: 640, y: 575 });
    for (const [j, t] of [0.17, 0.45, 0.75, 1.18, 1.83].entries()) {
      player.setTime(t); gl.clear(gl.COLOR_BUFFER_BIT); web.draw(player.frame(), opts);
      const left = 188 * j + 4, top = i * 180 + 4;
      ink.drawImage(flat, 200, 0, 880, 720, left, top + 22, 180, 148);
      ink.fillStyle = '#d2e1ed'; ink.font = '13px sans-serif';
      ink.fillText(`${name}   ${t.toFixed(2)} s`, left, top + 15);
    }
  }
  for (const name of ['sphere', 'debris'] as const) for (const backend of ['gl2', 'three']) {
    const is3 = backend === 'three', g = is3 ? three.getContext() : gl;
    const def = study(name, 100000);
    const player = createVfx({ theme: neon, effects: [def], fieldPaths, unit: is3 ? 1 : 177, yDown: !is3 });
    player.play(def, { seed: 17, x: is3 ? 0 : 640, y: is3 ? 0 : name === 'debris' ? 510 : 360 });
    camera.position.set(3.6, 1.5, 3.3); camera.lookAt(0, name === 'debris' ? 0.8 : 0, 0);
    const view = is3 ? viewFromCamera(camera) : undefined;
    const times = [];
    let count = 0;
    for (let i = 0; i < 35; i++) {
      const start = performance.now();
      player.setTime(0.5 + i / 90);
      const frame = player.frame(view), item = frame.items[0];
      if (item?.kind !== 'field' || (name === 'debris' && !item.path)) throw new Error('Field was not submitted');
      count = item.count;
      if (is3) { space.update(frame, camera); three.render(scene, camera); }
      else { gl.clear(gl.COLOR_BUFFER_BIT); web.draw(frame, opts); }
      g.readPixels(640, 360, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pixel);
      if (i >= 5) times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    const pixels = new Uint8Array(width * height * 4); g.readPixels(0, 0, width, height, g.RGBA, g.UNSIGNED_BYTE, pixels);
    let lit = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 1]! > 40) lit++;
    results.push({ backend, name, gpu: gpu(g), count: is3 ? three.info.render.triangles / 2 : glInstances, requested: count, calls: is3 ? three.info.render.calls : web.calls,
      triangles: is3 ? three.info.render.triangles : glTriangles, lit, error: g.getError(), median: times[15], p95: times[28] });
  }
  web.dispose(); space.dispose(); three.dispose();
  return { results, motion: strip.toDataURL('image/jpeg', 0.9).split(',')[1], jpeg: sheet.toDataURL('image/jpeg', 0.9).split(',')[1] };
}
