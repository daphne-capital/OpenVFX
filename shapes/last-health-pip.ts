import { defineShape } from '../core/define.ts';

export const healthCell = defineShape({
  name: 'health-cell',
  about: 'A clipped-corner meter socket or its glossy, live insert.',
  params: { hollow: 0, pulse: 0, rim: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = max(max(a.x, a.y) - 0.87, (a.x + a.y - 1.51) * 0.7071);
  if (p_hollow > 0.5) {
    float band = abs(d + p_rim * 0.5) - p_rim * 0.5;
    vec3 metal = mix(c0, c1, smoothstep(0.3, 0.72, uv.y));
    return vec4(inked(metal, band), fillw(band, p_rim));
  }
  float bevel = smoothstep(-0.74, -0.43, uv.y) * 0.48 + 0.52;
  float gleam = fillw(abs(uv.y - 0.52) - 0.095, 0.12) * fillw(a.x - 0.59, 0.13);
  vec3 face = mix(c1, c0, bevel);
  face = mix(face, c2, 0.28 * p_pulse + 0.62 * gleam);
  return vec4(inked(face, d), fill(d));
}`,
});

export const healthEmblem = defineShape({
  name: 'health-emblem',
  about: 'A heart with two round lobes, a pointed base and an inset reflection.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y - 0.17);
  vec2 delta = q - vec2(0.33, 0.0);
  float d = (q.y < 0.0 && delta.x + delta.y < 0.0)
    ? (delta.x - delta.y) * 0.7071 - 0.467
    : length(delta) - 0.467;
  float shine = fillw(length(uv - vec2(-0.41, 0.36)) - 0.107, 0.13);
  vec3 body = mix(c1, c0, smoothstep(-0.67, -0.18, uv.y));
  return vec4(inked(mix(body, c2, shine), d), fill(d));
}`,
});

export const pipPointers = defineShape({
  name: 'pip-pointers',
  about: 'Matched chevrons converging on a single meter cell.',
  params: { reach: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = max(abs(a.y - p_reach - 0.29 * a.x) - 0.083, a.x - 0.76);
  return vec4(inked(mix(c0, c1, smoothstep(0.15, 0.75, a.x)), d * 2.0), fillw(d, 0.15));
}`,
});
