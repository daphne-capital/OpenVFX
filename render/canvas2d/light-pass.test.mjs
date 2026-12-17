// Real bridge pixels in headless Chromium. Run separately from the browser-free host tests:
//   node --test render/canvas2d/light-pass.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { openPage } from '../../tools/lib/browser.mjs';

const entry = `
  export { createVfx } from '../../core/player.ts';
  export { createCanvas2dBridge } from '../../hosts/canvas2d.ts';
  export { neon } from '../../themes/neon.ts';
  export { default as strike } from '../../effects/lightning/strike.ts';
  export { disc, screenTint } from '../../shapes/basic.ts';
`;

test('the Canvas bridge lights real surfaces on WebGL2, after context loss and without WebGL2', async () => {
  const bundle = await build({
    stdin: { contents: entry, resolveDir: import.meta.dirname }, bundle: true, write: false,
    format: 'iife', globalName: 'vfx', target: 'es2022',
  });
  const { page, problems, warnings, close } = await openPage({ script: bundle.outputFiles[0].text, software: true });
  try {
    const result = await page.evaluate(() => {
      const { createVfx, createCanvas2dBridge, neon, strike, disc, screenTint } = window.vfx;
      const canvas = document.createElement('canvas');
      canvas.width = 320; canvas.height = 180;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const get = HTMLCanvasElement.prototype.getContext;
      let gl;
      function bridge(block) {
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          if (kind !== 'webgl2') return get.call(this, kind, ...args);
          if (block) return null;
          gl = get.call(this, kind, ...args);
          return gl;
        };
        try { return createCanvas2dBridge({ warm: false, lights: true }); }
        finally { HTMLCanvasElement.prototype.getContext = get; }
      }
      function sample(b, { sceneImage = true, disk = false, dark = false, flash = false, copies = 1, reducedMotion = false, pale = false } = {}) {
        const def = { ...strike, reduced: undefined, build(fx) {
          fx.light({ color: 'primary', radius: 2.2, intensity: 100 });
          if (disk) fx.shape(disc, { size: 0.4, color: 'core', glow: 0 });
          if (flash) fx.post(screenTint, { flash: true, color: 'core', dur: 0.2, alpha: 0.8 });
        } };
        const fx = createVfx({ theme: neon, effects: [def], unit: 30, yDown: true, sceneImage, lights: true, reducedMotion });
        for (let i = 0; i < copies; i++) fx.play(def, { x: 40, y: 25, colors: { primary: '#ff0000', core: dark ? '#191919' : '#fff' } });
        ctx.resetTransform();
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 320, 180);
        if (!disk) { ctx.fillStyle = pale ? '#c8c0b0' : '#505050'; ctx.fillRect(0, 0, 110, 180); }
        ctx.setTransform(2, 0, 0, 2, 15, 7);
        b.draw(ctx, fx);
        const pixel = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data);
        return { center: pixel(95, 57), side: pixel(20, 57), edge: pixel(121, 57), far: pixel(290, 150), tx: ctx.getTransform().e };
      }
      const run = (b) => ({
        one: sample(b), pale: sample(b, { pale: true }), double: sample(b, { copies: 2 }), calm: sample(b, { reducedMotion: true }),
        missing: sample(b, { sceneImage: false }), halo: sample(b, { disk: true, sceneImage: false }),
        smoke: sample(b, { disk: true, dark: true, sceneImage: false }), flash: sample(b, { flash: true, sceneImage: false }),
      });
      const gpu = bridge(false);
      if (!gl) throw new Error('WebGL2 unavailable');
      const webgl = run(gpu);
      const upload = gl.texImage2D;
      gl.texImage2D = function (...args) {
        if (args.at(-1) === canvas) throw new DOMException('Blocked scene', 'SecurityError');
        return upload.apply(this, args);
      };
      const blocked = sample(gpu, { disk: true });
      gl.texImage2D = upload;
      const recovered = sample(gpu);
      const error = gl.getError();
      gl.getExtension('WEBGL_lose_context').loseContext();
      const lost = run(gpu);
      gpu.dispose();
      const cpu = bridge(true);
      const fallback = run(cpu);
      cpu.dispose();
      return { webgl, lost, fallback, blocked, recovered, error };
    });
    assert.deepEqual(problems, []);
    assert.deepEqual(warnings, []);
    assert.equal(result.error, 0);
    assert.deepEqual(result.recovered, result.webgl.one);
    assert.deepEqual(result.blocked, result.webgl.halo);
    assert.deepEqual(result.lost, result.fallback);
    const red = result.webgl.pale.side[0];
    assert.ok(red > 200 && red < 250, 'partial light on a pale surface keeps highlight detail');
    assert.ok(Math.abs(red - result.fallback.pale.side[0]) <= 3, 'both paths taper the gain near white');
    for (const { one, double, calm, missing, halo, smoke, flash } of [result.webgl, result.fallback]) {
      assert.deepEqual(one, double);
      assert.equal(one.tx, 15);
      assert.ok(one.center[0] > 80 && one.center[0] <= 144);
      assert.deepEqual(one.center.slice(1), [80, 80, 255]);
      assert.deepEqual(one.edge, [0, 0, 0, 255]);
      assert.deepEqual(calm.center, [80, 80, 80, 255]);
      assert.deepEqual(missing, calm);
      assert.ok(halo.edge[0] > 0, 'bloom reaches beyond the white disc on black');
      assert.equal(smoke.edge[0], 0);
      assert.deepEqual(halo.far, [0, 0, 0, 255]);
      assert.deepEqual(flash.edge, flash.far, 'the screen flash does not feed bloom');
    }
  } finally {
    await close();
  }
});
