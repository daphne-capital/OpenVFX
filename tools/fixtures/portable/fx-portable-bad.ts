// FIXTURE for the tests of tools/portable.mjs, not a shape of the library: deliberately not portable. It must never
// be copied into shapes/.
// The mistake, one per shape: GLSL that WebGL2 compiles and draws, and that cannot be written as WGSL, the shader
// language of WebGPU. Nothing else in the gate sees any of them, because the gate draws with WebGL2 only.
import { defineShape } from '../../../core/define.ts';

/** isnan(): WGSL has no test for not-a-number. */
export const fxPortableNan = defineShape({
  name: 'fx-portable-nan',
  about: 'Fixture shape that calls isnan(), which WGSL does not have.',
  params: { radius: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - p_radius;
  float glow = 0.02 / d;
  if (isnan(glow)) glow = 0.0;
  return vec4(c0, clamp(glow, 0.0, 1.0));
}`,
});

/** A switch whose first case runs on into the second: WGSL has no fall-through. */
export const fxPortableFall = defineShape({
  name: 'fx-portable-fall',
  about: 'Fixture shape with a switch case that falls through, which WGSL does not have.',
  params: { kind: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = 0.2;
  switch (int(p_kind)) {
    case 0: r += 0.2;
    case 1: r += 0.2; break;
    default: r = 0.8;
  }
  return vec4(c0, fill(length(uv) - r));
}`,
});

/** outerProduct(): WGSL has no outer product, and the converter does not write one out. */
export const fxPortableOuter = defineShape({
  name: 'fx-portable-outer',
  about: 'Fixture shape that calls outerProduct(), which WGSL does not have.',
  params: { stretch: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  mat2 squeeze = mat2(1.0) - p_stretch * outerProduct(vec2(1.0, 0.0), vec2(1.0, 0.0));
  return vec4(c0, fill(length(squeeze * uv) - 0.5));
}`,
});

/** modf() with an out parameter: the converter does not read it. */
export const fxPortableModf = defineShape({
  name: 'fx-portable-modf',
  about: 'Fixture shape that calls modf() with an out parameter, which the converter does not read.',
  params: { cells: 4 },
  glsl: `vec4 shape(vec2 uv) {
  float whole;
  float part = modf(uv.x * p_cells, whole);
  return vec4(c0, part);
}`,
});
