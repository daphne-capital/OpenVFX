import { defineShape } from '../core/define.ts';

export const grassBead = defineShape({
  name: 'grass-bead',
  about: 'A water bead with a sky reflection, shaded waist and pool of light along its lower rim.',
  params: { gleam: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - 0.84;
  vec3 body = mix(c1, c0, smoothstep(-0.25, 0.62, uv.y));
  float rim = length(uv + vec2(-0.08, 0.08)) - 0.53;
  body = mix(body, c0, smoothstep(-0.14, 0.07, rim) * smoothstep(0.05, 0.5, -uv.y));
  float glint = length(uv - vec2(-0.24, 0.36)) - (0.16 + p_gleam * 0.11);
  body = mix(body, c2, fillw(glint, 0.2));
  return vec4(inked(body, d), fillw(d, 0.44));
}`,
});

export const dewGleam = defineShape({
  name: 'grass-dew-gleam',
  about: 'Four slender rays with concave sides around a bright reflection.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv) * 1.23;
  float ray = max(v.x, v.y);
  float d = min(v.x, v.y) - 0.28 * pow(max(0.0, 1.0 - ray), 3.0);
  d = max(d - max(0.018, PIXEL * 0.36), ray - 0.84);
  float bloom = EDGE * 0.45 * halo(length(v), 0.85);
  return vec4(mix(c0, c1, smoothstep(0.22, 0.91, ray)), max(fillw(d, 0.17), bloom));
}`,
});
