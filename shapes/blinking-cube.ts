import { defineShape } from '../core/define.ts';

// Orthographic projection. The cap and the two walls meet at (0, joint).
const projection = `
  float x = abs(uv.x);
  float slope = p_pitch / 0.76;
  float joint = 0.43 - p_pitch;
  float norm = inversesqrt(1.0 + slope * slope);
  float cap = (joint + x * slope - uv.y) * norm;
  float hull = max(x - 0.76, (abs(uv.y) + x * slope - 0.43 - p_pitch) * norm);
  float seam = min(abs(cap), max(x, -cap));
  float rim = min(-hull, seam);`;

export const lampCube = defineShape({
  name: 'lamp-cube',
  about: 'Three planes of a glass cube with polished bevels and recessed luminous panels.',
  params: { pitch: 0.39, bevel: 0.075, power: 1 },
  glsl: `vec4 shape(vec2 uv) {${projection}
  vec3 wall = uv.x < 0.0 ? c0 : c1;
  vec3 paint = cap < 0.0 ? c2 : wall;
  float facing = cap < 0.0 ? 1.0 : (uv.x < 0.0 ? 0.93 : 0.88);
  float bevel = p_bevel;
  float band = fillw(abs(rim - bevel) - 0.018, 0.08);
  float inset = smoothstep(bevel, bevel + 0.08, rim);
  float gloss = fillw(abs(uv.x - 0.48 * uv.y + 0.29) - 0.085, 0.18);
  vec3 glass = paint * (0.79 + 0.24 * inset + 0.13 * uv.y + 0.2 * gloss) * (1.0 - 0.53 * band);
  glass += paint * 0.23 * (1.0 - smoothstep(0.0, bevel, rim));
  glass *= facing * (0.46 + 0.54 * p_power);
  return vec4(inked(glass, hull), fillw(hull, 0.22));
}`,
});

export const lampEdges = defineShape({
  name: 'lamp-edges',
  about: 'Edge lights joined along the three projected axes with a soft corona.',
  params: { pitch: 0.39, power: 1, bevel: 0.075 },
  glsl: `vec4 shape(vec2 uv) {${projection}
  float d = max(hull, rim);
  float w = max(PIXEL * 0.55, p_bevel * (0.09 + 0.29 * p_power));
  float line = fillw(d - w, 0.06);
  float bloom = EDGE * halo(d, 0.15) * p_power;
  vec3 tint = mix(c0, c1, smoothstep(-0.5, 0.65, uv.y) * p_power);
  return vec4(tint * (0.24 + 0.76 * p_power), max(line, bloom));
}`,
});

export const lampFlare = defineShape({
  name: 'lamp-flare',
  about: 'A sharp four-ray reflection with a hot centre and a pair of shorter diagonal rays.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float r = length(uv);
  float ray = min(q.x, q.y) - 0.29 * pow(max(0.0, 1.0 - r / 0.92), 2.5);
  float diagonal = 0.707 * abs(q.x - q.y) - 0.12 * max(0.0, 1.0 - r / 0.52);
  float d = min(max(ray - max(0.029, 0.45 * PIXEL), r - 0.92), max(diagonal, r - 0.45));
  vec3 tint = mix(c1, c0, smoothstep(0.18, 0.82, r));
  return vec4(tint, max(fillw(d, 0.16), EDGE * halo(r, 0.62)));
}`,
});
