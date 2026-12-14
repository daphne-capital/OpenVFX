// FIXTURE for the tests of tools/portable.mjs, not a shape of the library: it must never be copied into shapes/.
// The control: shapes that use what careless converters trip on (integer hashes, out parameters, arrays, a struct,
// early returns before fwidth, a plain switch, a matrix inverse) and still convert to valid WGSL, the shader language of WebGPU.
import { defineShape } from '../../../core/define.ts';

export const fxPortableGood = defineShape({
  name: 'fx-portable-good',
  about: 'Fixture shape: rings picked by an integer hash, written with constructs that do convert to WGSL.',
  params: { rings: 3, width: 0.03 },
  glsl: `struct Near { float d; vec3 colour; };
const float RADII[3] = float[3](0.25, 0.5, 0.75);
float cell(ivec2 p) {
  int n = p.x * 3 + p.y * 113;
  n = (n << 13) ^ n;
  n = n * (n * n * 15731 + 789221) + 1376312589;
  return float(n & 0x0fffffff) / float(0x0fffffff);
}
void polar(in vec2 p, out float r, inout float a) { r = length(p); a += atan(p.y, p.x); }
Near nearest(vec2 p) {
  Near best;
  best.d = 9.0;
  best.colour = c0;
  for (int i = 0; i < 3; i++) {
    if (float(i) >= p_rings) break;
    float d = abs(length(p) - RADII[i]);
    if (d < best.d) { best.d = d; best.colour = i == 0 ? c0 : (i == 1 ? c1 : c2); }
  }
  return best;
}
vec4 shape(vec2 uv) {
  float r;
  float a = T;
  polar(uv, r, a);
  if (r > 0.95) return vec4(0.0);
  Near n = nearest(uv);
  float w = p_width;
  switch (int(p_rings)) {
    case 1: w *= 2.0; break;
    case 2: w *= 1.5; break;
    default: break;
  }
  // WGSL has no inverse(); the converter writes the inverse out as a function of the module, so this converts.
  mat2 lean = inverse(mat2(1.0, 0.2, 0.0, 1.0));
  float flicker = 0.8 + 0.2 * cell(ivec2(floor(lean * uv * 6.0 + a)));
  return vec4(n.colour, stroke(n.d, w) * flicker);
}`,
});

export const fxPortableWarp = defineShape({
  name: 'fx-portable-warp',
  about: 'Fixture warp: a sideways ripple of the picture behind it, which converts to WGSL.',
  params: { amount: 0.02 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  return vec2(sin(uv.y * 20.0 + T * 6.0) * p_amount, 0.0);
}`,
});
