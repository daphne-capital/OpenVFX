import * as T from 'three';
import { mountThree, loadThemeSheets } from '../../hosts/three.ts';
import { neon } from '../../themes/neon.ts';
import { cinematic } from '../../themes/cinematic.ts';
import { billow } from '../../shapes/matter.ts';
import { defineEffect } from '../../core/define.ts';
import { lchOf } from '../../core/style.ts';
import cloud from '../../effects/smoke/orange-backlit-cloud.ts';
import bomb from '../../effects/explosion/time-bomb.ts';
import ignite from '../../effects/fire/ignite.ts';

const sample = defineEffect({
  id: 'smoke.fold', category: 'smoke', title: 'Rolling smoke', timing: 'once', duration: 2, extent: 2,
  params: {}, events: [], use: 'Observe light passing through an isolated rolling cloud.',
  find: { en: ['smoke', 'rolling cloud', 'fog bank'], zh: ['烟', '烟云'] },
  build(fx) { fx.shape(billow, { name: 'cloud', sheet: 'rolling-smoke', size: 2, glow: 0, color: 'secondary' }); },
});
const cases = [
  [cloud, .84, 5.3, ['rolling-smoke', 'puff']],
  [bomb, 2.76, 4.75, ['fireball', 'rolling-smoke', 'puff']],
  [ignite, .24, 4.65, []],
  [sample, .71, 4.7, ['rolling-smoke']],
];
const tick = () => new Promise(resolve => requestAnimationFrame(resolve));
const gpu = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false });
const gl = gpu.getContext(), probe = new Uint8Array(4);
const debug = gl.getExtension('WEBGL_debug_renderer_info');
export const device = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);

async function stage(index, quality, theme, w, h, bench = false) {
  const [def, age, radius, sheets] = cases[index];
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(39, w/h, .05, 50);
  scene.background = new T.Color(0x202938);
  gpu.setSize(w, h, false);
  const ground = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: 0x465065, roughness: .95 }));
  ground.rotation.x = -Math.PI/2;
  const grid = new T.GridHelper(24, 48, 0x75839a, 0x475369);
  grid.position.y = .005;
  const post = new T.Mesh(new T.BoxGeometry(.24, 2.26, .26), new T.MeshStandardMaterial({ color: 0xb2b6ae, roughness: .66 }));
  post.position.set(.13, 1.13, .05);
  const key = new T.DirectionalLight(0xffefd9, 1.9);
  key.position.set(-3, 6, 4);
  const bulbs = [new T.PointLight(0xff6827, 3, 5), new T.PointLight(0x419eff, 4, 5)];
  scene.add(ground, grid, post, key, ...bulbs, new T.HemisphereLight(0xe6eaff, 0x3f3545, .68));
  const opaque = new T.WebGLRenderTarget(w, h, { depthTexture: new T.DepthTexture(w, h) });
  const installed = theme === neon ? [] : sheets;
  const shapes = await loadThemeSheets({ ...theme, sheets: Object.fromEntries(installed.map(n => [n, n])) },
    './vfx/sheets', (_, error) => { throw error; });
  // Keep the background lighting constant for the light strip. Only the number of
  // supplied scattering lights changes, starting with the two moving points.
  const lamps = Array.from({ length: 14 }, (_, j) => ({ x: 0, y: 0, z: 0,
    r: j%3 === 0 ? 1 : .13, g: j%3 === 2 ? .9 : .34, b: j%3 === 1 ? 1 : .14,
    intensity: j === 0 ? 1.35 : j === 1 ? 1.6 : .77, radius: 4.4 }));
  const active = lamps.slice(0, 2);
  const host = mountThree(T, { scene, camera, theme, quality, webgl: gpu, effects: [def], warm: false,
    lights: true, maxLights: 0, sheetLights: active, softParticles: { depth: opaque.depthTexture, distance: .045 },
    ...(bench && { budget: { volumes: 3 } }) });
  for (const x of bench ? [-1.05, 0, 1.05] : [0]) {
    host.vfx.play(def, { x, y: index === 2 ? .88 : 1.08, seed: 127 + Math.round(x*9), shapes,
      ...(index === 3 && { colors: { secondary: '#a9acc2' } }) });
  }
  const count = () => host.renderer.object.children.filter(o => o.visible && o.material?.name === 'OpenVFX volume').length;
  function draw(deg = 0, time = 0, empty = false, n = 2) {
    const theta = deg*Math.PI/180, r = bench ? 5.35 : radius;
    camera.position.set(Math.sin(theta)*r, 1.88, Math.cos(theta)*r);
    camera.lookAt(0, 1.24, 0);
    camera.updateMatrixWorld();
    for (const [j, l] of lamps.entries()) {
      const a = time*.93 + 2.4*j - .91;
      l.x = Math.sin(a)*1.52; l.z = Math.cos(a)*1.38; l.y = 1.49 + Math.sin(a*1.9)*.67;
      if (j < 2) bulbs[j].position.set(l.x, l.y, l.z);
    }
    active.splice(0, active.length, ...lamps.slice(0, n));
    host.seek(age + (bench ? .12*Math.sin(time) : 0));
    host.renderer.object.visible = false;
    gpu.setRenderTarget(opaque); gpu.render(scene, camera);
    host.renderer.object.visible = !empty;
    gpu.setRenderTarget(null); gpu.render(scene, camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe);
  }
  function dispose() {
    host.dispose(); opaque.dispose();
    for (const mesh of [post, ground, grid]) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
  async function settle() {
    const expected = installed.length && ['high', 'best'].includes(quality) ? (index === 3 ? 1 : 5) : 0;
    for (let k = 0; k < 180; k++) {
      draw(); await tick();
      if (k >= 10 && count() === expected) return;
    }
    throw new Error(`Expected ${expected} volumes, drew ${count()}`);
  }
  return { draw, dispose, count, settle };
}

function lab(image, p) {
  const [l, c, h] = lchOf([image[p]/255, image[p+1]/255, image[p+2]/255]);
  return [l, c*Math.cos(h*Math.PI/180), c*Math.sin(h*Math.PI/180)];
}

// Subtract the empty scene at each angle. Ignore background-only pixels in both images.
function metrics(a, b, base, other, w, h, mirror = false) {
  let n = 0, delta = 0, color = 0;
  const sharp = [0, 0];
  for (let y = 1; y < h-1; y++) for (let x = 1; x < w-1; x++) {
    const p = (y*w+x)*4, q = mirror ? (y*w+w-x-1)*4 : p;
    let val = 0, coverage = 0;
    for (let c = 0; c < 3; c++) {
      const u = a[p+c]-base[p+c], v = b[q+c]-other[q+c];
      val += Math.abs(u-v)/3;
      coverage = Math.max(coverage, Math.abs(u), Math.abs(v));
    }
    if (coverage < 5) continue;
    n++; delta += val;
    if (mirror) continue;
    const u = lab(a, p), v = lab(b, q);
    color += 100*Math.hypot(u[0]-v[0], u[1]-v[1], u[2]-v[2]);
    for (const [k, im] of [a, b].entries()) {
      const lum = o => .2126*(im[o]-base[o]) + .7152*(im[o+1]-base[o+1]) + .0722*(im[o+2]-base[o+2]);
      sharp[k] += Math.hypot(lum(p+4)-lum(p-4), lum(p+4*w)-lum(p-4*w))*.5;
    }
  }
  if (!n) throw new Error('Empty capture');
  const mean = x => +(x/n).toFixed(3);
  return { rgb: mean(delta), okLab: mean(color), gradient: sharp.map(mean), pixels: n };
}

// Measure each image on its own support. Compare adjacent columns on the same
// covered rows so a change in silhouette height is not itself a luminance jump.
function detail(im, base, w, h) {
  const covered = p => Math.max(...[0, 1, 2].map(c => Math.abs(im[p+c]-base[p+c]))) >= 5;
  const lum = p => .2126*im[p] + .7152*im[p+1] + .0722*im[p+2];
  let n = 0, sum = 0, squares = 0, jump = 0, column = 0;
  for (let x = 1; x < w-1; x++) {
    let diff = 0, rows = 0;
    for (let y = 1; y < h-1; y++) {
      const p = (y*w+x)*4;
      if (!covered(p)) continue;
      const l = lum(p);
      n++; sum += l; squares += l*l;
      if (covered(p-4)) { diff += l-lum(p-4); rows++; }
    }
    if (rows && Math.abs(diff/rows) > jump) { jump = Math.abs(diff/rows); column = x; }
  }
  if (!n) throw new Error('Empty capture');
  return { contrast: +Math.sqrt(Math.max(0, squares/n-(sum/n)**2)).toFixed(3), jump: +jump.toFixed(3), column };
}

export async function picture(job) {
  const i = Math.min(job, 3), strip = job === 4, presets = job === 5;
  const w = strip ? 295 : 336, h = strip ? 255 : 284;
  const cols = strip ? [0, 1, 4, 14] : presets ? [2, 14] : [-60, 0, 60];
  const qualities = presets ? ['lite', 'balanced', 'high', 'best'] : ['lite', 'best'];
  const themes = i === 3 ? [cinematic] : [cinematic, neon];
  const canvas = document.createElement('canvas');
  canvas.width = w*cols.length; canvas.height = (h+24)*themes.length*qualities.length;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#101419'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = '13px monospace'; ctx.fillStyle = '#edf3ff';
  const log = [];
  let row = 0;
  for (const theme of themes) {
    const data = [], base = [], volumes = [];
    for (const quality of qualities) {
      const st = await stage(i, quality, theme, w, h);
      await st.settle();
      const frames = [];
      for (const [j, value] of cols.entries()) {
        const x = w*j, y = row*(h+24);
        function grab(empty) {
          st.draw(strip ? 22 : presets ? 55 : value, .36, empty, strip || presets ? value : 2);
          ctx.drawImage(gpu.domElement, x, y+24);
          return ctx.getImageData(x, y+24, w, h).data;
        }
        if (quality === 'lite') base.push(grab(true));
        frames.push(grab(false));
        ctx.fillText(`${theme.id} / ${quality} / ${value}${strip || presets ? ' lights' : ' deg'} / ${st.count()} vol`, x+7, y+16);
      }
      data.push(frames); volumes.push(st.count()); row++; st.dispose();
    }
    const compare = (a, b, j) => metrics(a, b, base[j], base[j], w, h);
    const report = { theme: theme.id, volumes };
    if (presets) report.adjacent = data.slice(1).map((r, k) => r.map((f, j) => compare(data[k][j], f, j).rgb));
    else if (strip) {
      report.lights = data.map(r => r.slice(1).map((f, j) => compare(r[j], f, j).rgb));
      report.bestContrast = data[1].map((im, j) => detail(im, base[j], w, h).contrast);
      report.contrast14over1 = +(report.bestContrast[3]/report.bestContrast[1]).toFixed(4);
    } else {
      report.comparison = cols.map((_, j) => compare(data[0][j], data[1][j], j));
      report.sides = [0, 2].map(j => {
        const [lite, best] = report.comparison[j].gradient;
        return { angle: cols[j], bestOverLite: +(best/lite).toFixed(4), ...detail(data[1][j], base[j], w, h) };
      });
      report.mirror = data.map(r => metrics(r[0], r[2], base[0], base[2], w, h, true).rgb);
    }
    log.push(report);
  }
  return { log, image: canvas.toDataURL('image/jpeg', .94).split(',')[1] };
}

export async function profile(quality) {
  const st = await stage(3, quality, cinematic, 1280, 720, true);
  const start = performance.now(), early = [], steady = [];
  do {
    const t = performance.now(), time = (t-start)/1000;
    st.draw(60*Math.sin(time), time);
    (time < 2 ? early : steady).push(performance.now()-t);
    await tick();
  } while (steady.length < 61);
  const ms = v => +v.toFixed(2);
  const result = { first: ms(early[0]), worst: ms(Math.max(...early)), steady: ms(steady.sort((a, b) => a-b)[30]), volumes: st.count() };
  st.dispose();
  return result;
}
