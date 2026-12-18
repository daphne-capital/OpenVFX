// Read the actual field vertex function, not a second JS implementation. Each row is one
// particle, each pixel one float of the mark packet, encoded losslessly in four bytes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Frame, createVfx } from '../core/index.ts';
import { FIELD_INPUT } from '../core/glsl-field.ts';
import { fieldMarks } from '../render/canvas2d/field.ts';
import { neon } from '../themes/neon.ts';
import { findBrowser, openPage } from './lib/browser.mjs';

let skip = false;
try { findBrowser(); } catch { skip = 'No headless browser installed'; }

test('Canvas field flight and GPU fieldMark agree at fixed seeds and ages', { skip }, async () => {
  const { page, close } = await openPage({ software: true });
  try {
    const origins = [{ shape: 'point' }, { shape: 'ring', r: 1 }, { shape: 'disc', r: 1 },
      { shape: 'arc', r: 1, a0: 0.5, a1: 2 }, { shape: 'box', w: 2, h: 1 }, { shape: 'line', from: [-1, 0], to: [1, 1] }];
    const def = { id: 'arcane.dust', category: 'arcane', events: [], timing: 'loop', duration: 2, release: 0.4, params: {},
      build(fx) {
        for (const from of origins) fx.field({ name: 'dust', sprite: 'spark', from, count: 16, emit: 0.2,
          life: [1.5, 2], speed: [0.2, 1.5], drag: 0.65, gravity: 3, orbit: [-0.3, 0.8],
          flow: { strength: 0.7, scale: 0.65, scroll: 1.3 }, pull: { to: [0.1, -0.2], over: u => u * u },
          depth: 1, color: ['primary', 'accent', 'core'], size: [0.08, 0.2], aspect: 2, sizeOver: u => 1 - u, alphaOver: 1 });
      } };
    const player = createVfx({ theme: neon, unit: 1, effects: [def] });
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
    const actual = await page.evaluate(({ input, packets }) => {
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
      const bytes = new Uint8Array(16 * 20 * 4), result = [];
      for (const packet of packets) {
        gl.uniform4fv(gl.getUniformLocation(program, 'uField[0]'), packet);
        gl.drawArraysInstanced(gl.POINTS, 0, 20, 16);
        gl.readPixels(0, 0, 20, 16, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        result.push(...new Float32Array(bytes.buffer));
      }
      if (gl.getError()) throw Error('WebGL readback failed');
      return result;
    }, { input: FIELD_INPUT, packets });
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
