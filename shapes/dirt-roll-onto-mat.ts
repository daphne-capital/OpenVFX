import { defineShape } from '../core/define.ts';

export const ribbedMat = defineShape({
  name: 'ribbed-door-mat',
  about: 'Foreshortened woven mat with bound edges, corner stitches and a shallow front lip.',
  params: { ribs: 11 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / (0.88 - 0.105 * uv.y), uv.y - 0.035);
  vec2 b = abs(q) - vec2(0.855, 0.74);
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.09;
  float lip = max(d - 0.061, max(q.y + 0.67, abs(q.x) - 0.94));
  float edge = min(d, lip);
  float row = (q.y + 0.67) * p_ribs * 0.75;
  float braid = sin(6.283 * (q.x * 12.0 + 0.36 * abs(fract(row) - 0.5)));
  float ridge = smoothstep(0.07, 0.44, abs(fract(row) - 0.5));
  vec3 weave = mix(c1, c0, 0.18 + 0.40 * ridge + 0.075 * braid);
  float stitch = sin(6.283 * (abs(q.y) > abs(q.x) - 0.12 ? 13.0 * q.x : 7.0 * q.y));
  vec3 hem = mix(c1, c2, 0.26 + 0.6 * stroke(d + 0.078, 0.032) * smoothstep(-0.55, 0.0, stitch));
  vec3 col = mix(weave, hem, smoothstep(-0.16, -0.14, d));
  col = mix(col, c2, stroke(d + 0.165, 0.023));
  col *= mix(0.38, 0.79, fillw(d, 0.12));
  return vec4(inked(col, edge), fillw(edge, 0.2));
}`,
});

export const dryClod = defineShape({
  name: 'dry-rolling-clod',
  about: 'Crumbly soil lump with a turning split crust and fixed overhead lighting.',
  params: { turn: 0, lump: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_turn) * uv;
  vec2 seed = vec2(p_lump, -p_lump * 0.67);
  float grit = vnoise(q * 14.0 + seed);
  float crust = vnoise(q * 4.4 + seed) - 0.5;
  float r = max(length(q * vec2(0.96, 1.1)), abs(q.x * 0.57 + q.y) * 1.08);
  float d = r - 0.735 + crust * 0.24 + 0.095 * (grit - 0.5);
  float seam = abs(q.x - 0.21 * q.y + 0.17 + 0.29 * crust);
  float fork = abs(q.y - 0.48 * q.x - 0.06 + 0.24 * crust);
  float split = min(seam, max(fork, -q.x - 0.12));
  float shade = 0.5 + 0.58 * uv.y - 0.32 * uv.x + 0.48 * crust + 0.28 * (grit - 0.5);
  vec3 clay = mix(c1 * 0.48, c0 * 0.78, smoothstep(0.35, 0.47, shade));
  clay = mix(clay, c2, smoothstep(0.68, 0.82, shade));
  clay = mix(clay, c1 * 0.29, fillw(split - 0.057, 0.09));
  float shadow = length((uv - vec2(0.0, -0.63)) * vec2(1.14, 3.9)) - 0.95;
  float face = fillw(d, 0.32);
  return vec4(mix(c1 * 0.26, inked(clay, d), face), max(face, fillw(shadow, 0.2)));
}`,
});
