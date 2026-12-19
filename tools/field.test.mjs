// Read the actual field vertex function, not a second JS implementation. Each row is one
// particle, each pixel one float of the mark packet, encoded losslessly in four bytes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Frame, createVfx } from '../core/index.ts';
import { FIELD_INPUT, SPATIAL_INPUT } from '../core/glsl-field.ts';
import { fieldMarks } from '../render/canvas2d/field.ts';
import { neon } from '../themes/neon.ts';
import { findBrowser, openPage } from './lib/browser.mjs';

let skip = false;
try { findBrowser(); } catch { skip = 'No headless browser installed'; }

for (const spatial of [false, true]) test(spatial ? 'Canvas and GPU agree on 3D emitters and interpolated paths'
  : 'Canvas field flight and GPU fieldMark agree at fixed seeds and ages', { skip }, async () => {
  const { page, close } = await openPage({ software: true });
  try {
    const origins = [{ shape: 'point' }, { shape: 'ring', r: 1 }, { shape: 'disc', r: 1 },
      { shape: 'arc', r: 1, a0: 0.5, a1: 2 }, { shape: 'box', w: 2, h: 1 }, { shape: 'line', from: [-1, 0], to: [1, 1] }];
    const debris = { name: 'debris', samples: 3, particles: 1, takes: 1,
      bytes: new Uint8Array([0, 0, 0, 42, 100, 128, 71, 42, 220, 0, 190, 41]) };
    const volumes = [{ shape: 'sphere', r: 0.2 }, { shape: 'cone', h: 0.4, r: 0.1 }, { shape: 'box', w: 2, h: 1, d: 0.5 }];
    const def = { id: 'arcane.dust', category: 'arcane', events: [], timing: 'loop', duration: 2, release: 0.4, params: {},
      build(fx) {
        for (const [i, from] of origins.entries()) fx.field({ name: 'dust', sprite: 'spark', from, count: 16, emit: 0.2,
          ...(spatial ? { from3d: volumes[i % 3], path: i < 3 ? undefined : 'debris', gravityZ: 0.7, dragZ: 0.3 } : {}),
          life: [1.5, 2], speed: [0.2, 1.5], drag: 0.65, gravity: 3, orbit: [-0.3, 0.8],
          flow: { strength: 0.7, scale: 0.65, scroll: 1.3 }, pull: { to: [0.1, -0.2], over: u => u * u },
          depth: 1, color: ['primary', 'accent', 'core'], size: [0.08, 0.2], aspect: 2, sizeOver: u => 1 - u, alphaOver: 1 });
      } };
    const player = createVfx({ theme: neon, unit: 1, effects: [def], fieldPaths: { debris } });
    player.play(def.id, { seed: 0xface1234, floor: { y: -0.4 }, wind: 0.3 });
    const packets = [], expected = [], scratch = new Frame();
    for (const t of [0.5, 1, 4.75]) {
      player.setTime(t);
      for (const item of player.frame().items) {
        assert.equal(item.kind, 'field');
        fieldMarks(item, scratch);
        assert.equal(scratch.markCount, 16);
        packets.push([...item.data]);
        expected.push(...scratch.marks.slice(0, 16 * 20));
      }
    }
    assert.equal(packets.length, 18);
    const actual = await page.evaluate(({ input, packets, path }) => {
      const c = document.createElement('canvas'); c.width = 20; c.height = 16;
      const gl = c.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
      const program = gl.createProgram();
      function attach(kind, code) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, `#version 300 es\nprecision highp float; precision highp int;\n${code}`);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      }
      attach(gl.VERTEX_SHADER, `${input}
        flat out uint bits;
        void main() {
          vec4 a, b, c, d, e;
          fieldMark(gl_InstanceID, a, b, c, d, e);
          int i = gl_VertexID;
          vec4 row = i < 4 ? a : i < 8 ? b : i < 12 ? c : i < 16 ? d : e;
          bits = floatBitsToUint(row[i % 4]);
          gl_Position = vec4((vec2(i, gl_InstanceID) + 0.5) / vec2(10.0, 8.0) - 1.0, 0.0, 1.0);
          gl_PointSize = 1.0;
        }`);
      attach(gl.FRAGMENT_SHADER, `flat in uint bits; out vec4 color;
        void main() { color = vec4(uvec4(bits, bits >> 8u, bits >> 16u, bits >> 24u) & 255u) / 255.0; }`);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program); gl.disable(gl.DITHER);
      if (path) {
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 3, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, Uint8Array.from(path));
      }
      const bytes = new Uint8Array(16 * 20 * 4), result = [];
      for (const packet of packets) {
        gl.uniform4fv(gl.getUniformLocation(program, 'uField[0]'), packet);
        gl.drawArraysInstanced(gl.POINTS, 0, 20, 16);
        gl.readPixels(0, 0, 20, 16, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        result.push(...new Float32Array(bytes.buffer));
      }
      if (gl.getError()) throw Error('WebGL readback failed');
      return result;
    }, { input: spatial ? SPATIAL_INPUT : FIELD_INPUT, packets, path: spatial ? [...debris.bytes] : null });
    assert.equal(actual.length, expected.length);
    for (let i = 0; i < actual.length; i++) {
      // The GPU computes in 32-bit floats and the Canvas path in 64-bit; the flow's noise magnifies the rounding. 0.005 of an
      // effect unit is a quarter of a screen pixel at the default 48 pixels per unit: nobody can see it.
      assert.ok(Math.abs(actual[i] - expected[i]) < 0.005, `mark ${Math.floor(i / 20)}, component ${i % 20}: GPU ${actual[i]}, CPU ${expected[i]}`);
    }
  } finally {
    await close();
  }
});
