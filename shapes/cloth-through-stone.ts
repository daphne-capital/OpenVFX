import { defineShape } from '../core/define.ts';

export const veilStone = defineShape({
  name: 'veil-stone',
  about: 'A weathered upright slab with a chipped arris, a sunlit cap and fine mineral seams.',
  params: { grain: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv;
  float grain = vnoise(p * vec2(9.0, 16.0) + p_grain * 11.0);
  float grit = hash21(floor(p * vec2(54.0, 85.0)) + p_grain);
  float nick = 0.038 * grain + 0.014 * grit;
  float corner = abs(p.x) + 1.6 * abs(p.y) - 2.05;
  float d = max(max(abs(p.x) - 0.87, abs(p.y) - 0.89), corner) + nick;
  float side = p.x - 0.48 + 0.04 * grain;
  float lid = p.y - 0.69 - 0.19 * max(0.0, p.x - 0.48);
  float foot = -p.y - 0.74 + 0.045 * p.x;
  float bevel = max(side, max(lid, foot));
  float seam = abs(p.x + 0.35 + 0.28 * p.y + 0.11 * sin(13.0 * p.y) + 0.16 * grain);
  float fissure = max(seam - 0.016, 0.23 - p.y);
  float vein = abs(p.y + 0.57 - 0.33 * p.x + 0.15 * grain + 0.03 * sin(12.0 * p.x));
  float shade = 0.34 + 0.28 * grain + 0.12 * grit + 0.1 * p.y;
  shade *= 1.0 - 0.45 * step(0.0, max(side, foot));
  shade *= 1.0 - 0.63 * fillw(fissure, 0.02) - 0.25 * fillw(vein - 0.017, 0.025);
  vec3 rock = mix(c0, c1, 0.08 + 0.12 * grain) * (0.27 + 0.87 * shade);
  rock = mix(rock, c2, 0.32 * step(0.0, lid) + 0.25 * stroke(bevel, 0.021));
  return vec4(inked(rock, d), fillw(d, 0.23));
}`,
});

export const passingVeil = defineShape({
  name: 'passing-veil',
  about: 'Rippling silk with a woven double hem, a lozenge border and an open spectral silhouette inside the stone.',
  params: { roll: 0, wave: 1, echo: 0, offset: 0, span: 1, slab: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float a = 4.7 * x - p_roll;
  float line = p_wave * (0.22 * sin(a) + 0.07 * sin(1.7 * a + 0.8)) + 0.12 * x;
  float broad = 0.45 + 0.065 * cos(a - 0.7) - 0.06 * x;
  float y = (uv.y - line) / broad;
  float right = x - 0.8 + 0.085 * sin(3.4 * y + p_roll) - 0.055 * y;
  float left = -x - 0.78 + 0.095 * cos(4.0 * y - 0.4 * p_roll) + 0.05 * y;
  float fringe = 0.085 * smoothstep(0.36, 0.53, abs(fract(y * 5.5) - 0.5));
  float hem = (abs(y) - 1.0) * broad;
  float d = max(hem, max(right, left + fringe));
  float fold = 0.5 + 0.5 * sin(a * 1.48 + 0.75 * y + 0.38 * cos(3.5 * y + a));
  float band = min(abs(hem + 0.081), abs(right + 0.13));
  float motif = abs(abs(fract(4.4 * x + 0.1 * y) - 0.5) + abs(y) * 0.64 - 0.28);
  float trim = max(stroke(band, 0.052), stroke(motif, 0.095));
  float rim = fillw(abs(d) - 0.044, 0.04);
  float inside = p_slab - abs(p_offset + p_span * x);
  float through = smoothstep(-0.035, 0.035, inside);
  float contact = fillw(abs(inside) - 0.026, 0.045);
  float ghost = max(p_echo, 0.68 * through);
  vec3 silk = mix(c1, c0, 0.23 + 0.77 * fold);
  silk = mix(silk, c2, 0.33 * pow(fold, 6.0) + 0.58 * trim);
  silk = mix(silk, c2, max(contact, 0.75 * rim));
  float cover = (1.0 - 0.84 * ghost) * (0.91 + 0.09 * fold);
  cover = max(cover, max(rim, 0.74 * trim) * (1.0 - 0.48 * p_echo));
  if (EDGE < 0.2) {
    float edgeBand = fillw(d + (PIXEL > 0.0 ? 0.052 : 0.105), 0.05);
    float lace = max(1.0 - edgeBand, max(contact, stroke(band, 0.05)));
    if (p_echo > 0.0) silk = mix(c0, c1, 0.08 + 0.3 * p_echo);
    else lace = max(lace, stroke(motif, 0.073));
    cover = mix(1.0, step(0.5, lace), step(0.35, ghost));
  }
  return vec4(inked(silk, d * 3.5), fillw(d, 0.12) * max(cover, contact));
}`,
});

export const veilSeam = defineShape({
  name: 'veil-seam',
  about: 'A luminous split with two cut diamond tips at a crossing.',
  params: { flare: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float ray = abs(uv.x) + 0.17 * abs(uv.y) - 0.14;
  float gem = abs(uv.x) + 2.4 * abs(abs(uv.y) - 0.63) - 0.32;
  float d = min(ray, gem);
  float beam = halo(max(d, 0.0), 0.46) * EDGE * p_flare;
  float taper = 1.0 - smoothstep(0.65, 0.93, abs(uv.y));
  return vec4(mix(c0, c1, fillw(d + 0.07, 0.04)), max(fillw(d, 0.09), beam) * taper);
}`,
});
