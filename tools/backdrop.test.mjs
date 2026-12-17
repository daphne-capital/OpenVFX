// Exercise the public hosts and real browser readback, not a stand-in for the canvas or WebGL state.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { openPage } from './lib/browser.mjs';

async function open() {
  const bundle = await build({
    stdin: { resolveDir: import.meta.dirname, contents: `
      export { mountCanvas } from '../hosts/canvas.ts';
      export { createCanvas2dBridge } from '../hosts/canvas2d.ts';
      export { mountGameOverlay } from '../hosts/overlay.ts';
      export { mountOpenGames2D } from '../hosts/opengames2d.ts';
      export { textureProbe } from '../hosts/lib/backdrop-texture.ts';
      export { ortho2d } from '../render/gl2/renderer.ts';
      export { createVfx } from '../core/player.ts';
      export { neon } from '../themes/neon.ts';
      export { default as coin } from '../effects/pickup/coin.ts';
    ` },
    bundle: true, write: false, format: 'iife', globalName: 'lib', target: 'es2022',
  });
  return openPage({ script: bundle.outputFiles[0].text, software: true });
}

test('automatic plays match explicit light and dark renders on opposite sides of a split scene', async () => {
  const { page, close, problems, warnings } = await open();
  try {
    for (const path of ['canvas', 'bridge', 'fallback', 'overlay']) {
      const result = await page.evaluate(async (path) => {
        const w = 320, h = 200;
        function canvas() {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          return c;
        }
        async function draw(backdrop) {
          const game = canvas();
          const ctx = game.getContext('2d');
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, w / 2, h);
          ctx.fillStyle = 'black';
          ctx.fillRect(w / 2, 0, w / 2, h);
          const options = { theme: lib.neon, effects: [lib.coin], unit: 48, backdrop, yDown: true };
          let host, vfx, render, output;
          if (path === 'canvas' || path === 'overlay') {
            document.body.append(game);
            host = path === 'canvas' ? lib.mountCanvas(canvas(), { ...options, background: () => game })
              : lib.mountGameOverlay(game, options);
            if (path === 'canvas') host.resize(w, h, 1);
            await host.warmed;
            vfx = host.vfx;
            output = host.canvas;
            render = () => host.render();
          } else {
            const original = HTMLCanvasElement.prototype.getContext;
            let webgl = false;
            HTMLCanvasElement.prototype.getContext = function (type, ...args) {
              if (type === 'webgl2' && path === 'fallback') return null;
              const context = original.call(this, type, ...args);
              if (type === 'webgl2' && context) webgl = true;
              return context;
            };
            try { host = lib.createCanvas2dBridge(); } finally { HTMLCanvasElement.prototype.getContext = original; }
            if (webgl !== (path === 'bridge')) throw new Error(`wrong renderer for ${path}`);
            vfx = lib.createVfx(options);
            await host.warm(vfx);
            output = game;
            render = () => host.draw(ctx, vfx);
          }
          for (const x of [70, 270]) vfx.play(lib.coin, { x, y: 100, seed: 2 });
          vfx.setTime(0.3);
          render();
          const copy = canvas().getContext('2d');
          copy.drawImage(output, 0, 0);
          const data = copy.getImageData(0, 0, w, h).data;
          host.dispose();
          game.remove();
          return data;
        }
        const light = await draw('light'), dark = await draw('dark'), auto = await draw('auto');
        const mismatches = [0, 0], differences = [0, 0];
        for (let i = 0; i < auto.length; i++) {
          const side = i % (w * 4) < w * 2 ? 0 : 1;
          if (auto[i] !== (side ? dark[i] : light[i])) mismatches[side]++;
          if (light[i] !== dark[i]) differences[side]++;
        }
        return { mismatches, differences };
      }, path);
      assert.ok(result.differences.every((n) => n > 0), `${path}: explicit palettes must differ on both sides`);
      assert.deepEqual(result.mismatches, [0, 0], path);
    }
    assert.deepEqual(problems, []);
    assert.deepEqual(warnings, []);
  } finally { await close(); }
});

test('texture snapshots release the scene and preserve stage GL state through read, enqueue and collection', async () => {
  const { page, close, problems } = await open();
  try {
    const result = await page.evaluate(async () => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const data = new Uint8Array(256 * 160 * 4).fill(255);
      const upload = () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 160, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      upload();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, gl.createFramebuffer());
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, gl.createFramebuffer());
      gl.bindRenderbuffer(gl.RENDERBUFFER, gl.createRenderbuffer());
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, gl.createBuffer());
      gl.bufferData(gl.PIXEL_PACK_BUFFER, 4096, gl.STREAM_READ);
      gl.pixelStorei(gl.PACK_ROW_LENGTH, 7);
      gl.pixelStorei(gl.PACK_SKIP_ROWS, 2);
      gl.pixelStorei(gl.PACK_SKIP_PIXELS, 3);
      gl.pixelStorei(gl.PACK_ALIGNMENT, 8);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(5, 6, 7, 8);
      gl.viewport(1, 2, 3, 4);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const names = ['READ_FRAMEBUFFER_BINDING', 'DRAW_FRAMEBUFFER_BINDING', 'RENDERBUFFER_BINDING',
        'PIXEL_PACK_BUFFER_BINDING', 'PACK_ROW_LENGTH', 'PACK_SKIP_ROWS', 'PACK_SKIP_PIXELS', 'PACK_ALIGNMENT',
        'SCISSOR_TEST', 'SCISSOR_BOX', 'VIEWPORT', 'ACTIVE_TEXTURE', 'TEXTURE_BINDING_2D', 'READ_BUFFER'];
      const state = () => names.map((name) => {
        const value = gl.getParameter(gl[name]);
        return ArrayBuffer.isView(value) ? String(value) : value;
      });
      const initial = state();
      const changed = [];
      const check = () => state().forEach((value, i) => { if (value !== initial[i]) changed.push(names[i]); });
      let attached, sync = 0, queued = 0, fetched = 0;
      const attach = gl.framebufferTexture2D.bind(gl), read = gl.readPixels.bind(gl), fetch = gl.getBufferSubData.bind(gl);
      gl.framebufferTexture2D = (...args) => { attached = args[3]; return attach(...args); };
      gl.readPixels = (...args) => { if (typeof args[6] === 'number') queued++; else sync++; return read(...args); };
      gl.getBufferSubData = (...args) => { fetched++; return fetch(...args); };
      const reader = lib.textureProbe(gl);
      const clock = { time: 0, options: {} };
      const draw = { scene: texture, width: 256, height: 160, viewProj: lib.ortho2d(256, 160) };
      const measure = () => {
        const probe = reader.cached(clock) ?? reader.stage(clock, draw);
        check();
        if (attached !== null) throw new Error('stage texture left attached');
        return probe(128, 80, 10, 10);
      };
      const first = measure();
      // A narrow repeating stripe has a 25% average; taking a single bilinear sample misses it.
      for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = i % 16 === 0 ? 255 : 0;
      upload();
      clock.time = 0.2;
      const previous = measure();
      let latest;
      for (let i = 0; i < 60 && !fetched; i++) {
        await new Promise(requestAnimationFrame);
        latest = measure();
      }
      const asyncCounts = [sync, queued, fetched];
      gl.fenceSync = undefined;
      data.fill(255);
      upload();
      clock.time = 0.4;
      const fallback = measure();
      reader.dispose();
      check();
      return { changed, asyncCounts, sync, queued, fetched, first, previous, latest, fallback, error: gl.getError() };
    });
    assert.deepEqual(result.changed, []);
    assert.equal(result.error, 0);
    assert.deepEqual(result.asyncCounts, [1, 1, 1]);
    assert.deepEqual([result.sync, result.queued, result.fetched], [2, 1, 1]);
    assert.equal(result.fallback, 1);
    assert.deepEqual([result.first, result.previous], [1, 1]);
    assert.ok(Math.abs(result.latest - 0.25) < 0.01);
    assert.deepEqual(problems, []);
  } finally { await close(); }
});

test('Stage2D requests full-size copies only to refresh an automatic snapshot, never for fixed plays', async () => {
  const { page, close, problems } = await open();
  try {
    const counts = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const scene = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 300, 150, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return [undefined, 'auto'].map((backdrop) => {
        let copies = 0;
        const stage = { gl, drawCustom(draw, opts) {
          if (opts?.scene) copies++;
          draw({ scene: opts?.scene ? scene : null, width: 300, height: 150, dpr: 1, viewProj: lib.ortho2d(300, 150) });
        } };
        const host = lib.mountOpenGames2D(stage, { theme: lib.neon, effects: [lib.coin], sound: false, warm: false, backdrop });
        for (let i = 0; i < 15; i++) {
          host.play(lib.coin, { x: 100, y: 80 });
          host.vfx.update(1 / 60);
          host.draw();
        }
        host.dispose();
        return copies;
      });
    });
    assert.deepEqual(counts, [0, 2]);
    assert.deepEqual(problems, []);
  } finally { await close(); }
});
