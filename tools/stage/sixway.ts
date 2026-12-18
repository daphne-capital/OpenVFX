// One frozen mark, two backends, identical lights. No catalogue effect is needed.
import * as THREE from 'three';
import { createVfx } from '../../core/player.ts';
import { defineEffect } from '../../core/define.ts';
import type { LightItem } from '../../core/frame.ts';
import { createGl2Renderer, ortho2d } from '../../render/gl2/renderer.ts';
import { createThreeRenderer } from '../../render/three/renderer.ts';
import { cinematic } from '../../themes/cinematic.ts';
import { billow } from '../../shapes/matter.ts';
import { loadThemeSheets } from '../../hosts/lib/theme-sheets.ts';

const def = defineEffect({
  id: 'smoke.sheet-light', title: 'Sheet light', category: 'smoke', timing: 'once', duration: 1, extent: 1,
  params: {}, events: [], use: 'Compare point lighting on a single rolling cloud.',
  find: { en: ['smoke', 'light', 'sheet'], zh: ['烟', '光'] },
  build(fx) {
    fx.shape(billow, { name: 'cloud', sheet: 'rolling-smoke', color: 'secondary', size: 1, glow: 0 });
    fx.light({ name: 'key', color: 'primary', intensity: 3, pos: [-.87, .1], radius: 3 });
  },
});

export async function sample(directory: string) {
  const n = 192, mid = n / 2;
  const shapes = await loadThemeSheets({ ...cinematic, sheets: { 'rolling-smoke': 'rolling-smoke' } }, directory,
    (_, e) => { throw e; }, { sixWay: true });
  const sheet = shapes['rolling-smoke']!;
  const plain = { ...sheet, sixWay: undefined };
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })!;
  const gpu = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const direct = createGl2Renderer(gl), opts = { width: n, height: n, viewProj: ortho2d(n, n, false) };
  const three = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true });
  three.setSize(n, n, false);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, n, n, 0, .1, 1000);
  camera.position.z = 300;
  camera.updateMatrixWorld();
  const tr = createThreeRenderer(THREE, { depthTest: false });
  scene.add(tr.object);
  const out = document.createElement('canvas');
  out.width = n*5; out.height = 4*(n+21);
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#11131b'; ctx.fillRect(0, 0, out.width, out.height);
  ctx.font = '13px monospace'; ctx.fillStyle = '#d9dce7';
  const views = ['warm left', 'blue right', 'front', 'back', 'two lights'];
  const lamp = (x: number, z: number, r: number, g: number, b: number): LightItem =>
    ({ x: mid+x*mid, y: mid, z: z*mid, radius: mid*3, intensity: 3, r, g, b });
  const blue = lamp(.87, 0, .12, .46, 1);
  const setups = [[lamp(-.87, 0, 1, .29, .08)], [blue], [lamp(0, .87, 1, 1, 1)], [lamp(0, -.87, 1, 1, 1)], [lamp(-.87, 0, 1, .29, .08), blue]];
  function make(lit: boolean, lights: boolean, extra?: LightItem[], yDown = false, rotation = 0) {
    const vfx = createVfx({ theme: cinematic, effects: [def], unit: mid, yDown, lights, ...(extra && { sheetLights: extra }) });
    vfx.play(def, { x: mid, y: mid, seed: 7, rotation, shapes: { 'rolling-smoke': lit ? sheet : plain },
      colors: { primary: '#ff4914', secondary: '#a2a8b5' } });
    vfx.setTime(.36);
    return vfx.frame();
  }
  const rows = [make(false, true), make(true, true)];
  const stats = [];
  for (const backend of ['gl2', 'three']) {
    const web = backend === 'gl2' ? gl : three.getContext();
    const draw = (frame: ReturnType<typeof make>) => {
      if (backend === 'gl2') { gl.clear(gl.COLOR_BUFFER_BIT); direct.draw(frame, opts); }
      else { tr.update(frame, camera, { width: n, height: n }); three.render(scene, camera); }
    };
    const pixels = () => {
      const data = new Uint8Array(n*n*4);
      web.readPixels(0, 0, n, n, web.RGBA, web.UNSIGNED_BYTE, data);
      return data;
    };
    const delta = (a: Uint8Array, b: Uint8Array) => a.reduce((s, v, i) => s + Math.abs(v-b[i]!), 0);
    draw(make(false, false)); const off = pixels();
    draw(make(true, false)); const offDelta = delta(off, pixels());
    const images: Uint8Array[] = [];
    for (const [j, frame] of rows.entries()) {
      const y = (j + (backend === 'gl2' ? 0 : 2)) * (n+21);
      for (const [i, lamps] of setups.entries()) {
        frame.lights.splice(0, frame.lights.length, ...lamps);
        draw(frame);
        ctx.fillText(`${backend} ${j ? 'six' : 'old'} / ${views[i]}`, i*n+3, y+16);
        ctx.drawImage(backend === 'gl2' ? canvas : three.domElement, i*n, y+21);
        if (j) images.push(pixels());
      }
    }
    // Alternate order and include a completed readback in each batch.
    const batches: number[][] = [[], []];
    for (let pass = 0; pass < 6; pass++) for (const j of pass % 2 ? [1, 0] : [0, 1]) {
      const frame = rows[j]!;
      for (let i = 0; i < 8; i++) draw(frame);
      pixels();
      const start = performance.now();
      for (let i = 0; i < 100; i++) draw(frame);
      pixels();
      if (pass) batches[j]!.push((performance.now()-start)/100);
    }
    const times = batches.map(a => a.sort((x,y) => x-y)[2]);
    let yDownDelta;
    if (backend === 'gl2') {
      const down = make(true, true, undefined, true);
      down.lights.splice(0, down.lights.length, ...setups[2]!);
      gl.clear(gl.COLOR_BUFFER_BIT);
      direct.draw(down, { ...opts, viewProj: ortho2d(n, n, true) });
      yDownDelta = delta(images[2]!, pixels());
      const prior = gl.createTexture(), sampler = gl.createSampler();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, prior); gl.bindSampler(2, sampler);
      direct.draw(down, { ...opts, viewProj: ortho2d(n, n, true), isolate: true });
      if (gl.getParameter(gl.ACTIVE_TEXTURE) !== gl.TEXTURE2 || gl.getParameter(gl.TEXTURE_BINDING_2D) !== prior
        || gl.getParameter(gl.SAMPLER_BINDING) !== sampler) throw new Error('Sheet texture state was not restored');
      gl.deleteTexture(prior); gl.deleteSampler(sampler); gl.activeTexture(gl.TEXTURE0);
    }
    const turned = make(true, true, undefined, false, Math.PI);
    turned.lights.splice(0, turned.lights.length, lamp(.87, 0, 1, .29, .08));
    draw(turned);
    const reverse = pixels();
    const rotationDelta = images[0]!.reduce((s, v, i) => s + Math.abs(v - reverse[reverse.length - 4 - (i & ~3) + i%4]!), 0);
    draw(make(true, true, [blue])); const sceneLit = pixels();
    draw(make(true, true)); const effectOnly = pixels();
    const sums = images.slice(0, 2).map(data => [0, 2].map(c => data.reduce((s, v, i) => i%4 === c ? s+v : s, 0)));
    stats.push({ backend, offDelta, yDownDelta, rotationDelta, sums, frontBack: delta(images[2]!, images[3]!), sceneDelta: delta(sceneLit, effectOnly), ms: times, error: web.getError() });
  }
  tr.dispose(); direct.dispose(); three.dispose();
  return { renderer, stats, image: out.toDataURL('image/jpeg', .91).split(',')[1] };
}
