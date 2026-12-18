import { defineShape } from '../core/define.ts';

// The sole rides the centreline. The cap is offset up and left from it, exposing two faces.
export const plowStone = defineShape({
  name: 'plow-stone',
  about: 'A chamfered sliding stone with a recessed cap and a bright cutting edge.',
  params: { lengthRatio: 0.52, rise: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.14);
  vec2 lift = vec2(-0.14, p_rise);
  vec2 top = q - lift;
  vec2 h = vec2(p_lengthRatio, 0.62);
  vec2 cap = abs(top) - h;
  float lid = max(max(cap.x, cap.y), (cap.x + cap.y + 0.075) * 0.7071);
  vec2 axis = normalize(vec2(p_rise, 0.14));
  float seam = dot(q - vec2(h.x, -h.y), axis);
  // Support lines for the extruded cap, including the two sloping side edges.
  vec2 limits = abs(q - lift * 0.5) - h - abs(lift) * 0.5;
  float side = abs(dot(q, axis)) - dot(h, axis) + 0.075 * min(axis.x, axis.y);
  float bevel = max(q.x - q.y, top.y - top.x) - h.x - h.y + 0.075;
  float d = max(max(limits.x, limits.y), max(side, bevel * 0.7071));
  vec3 col = mix(c1, c2, fillw(-seam, 0.2));
  vec3 surface = mix(c0, c2, 0.16 * vnoise(top * 7.0 + PLAY));
  surface = mix(surface, c1, stroke(lid + 0.14, 0.066));
  float notch = abs(top.x - 0.11 + abs(top.y) * 0.65) - 0.057;
  surface = mix(surface, c2, fillw(max(notch, abs(top.y) - 0.24), 0.11));
  surface = mix(surface, c2, fillw(-lid - 0.054, 0.12));
  col = mix(col, surface, fillw(lid, 0.18));
  return vec4(inked(col, d), fillw(d, 0.32));
}`,
});

export const plowPowder = defineShape({
  name: 'plow-powder',
  about: 'Speckled loose dust cut by a straight moving edge, with a pair of churned banks.',
  params: { front: 0, gap: 0.22, depth: 0.48, grit: 20, bank: 0.06, ridge: 0, decay: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv + vec2(0.0, 0.14 * p_gap / 0.62);
  vec2 st = p * p_grit + vec2(PLAY * 13.0, PLAY * 7.0);
  float grain = vnoise(st);
  float clump = vnoise(st * 0.36);
  float rough = grain * 0.58 + clump * 0.42;
  float edge = length(vec2(p.x / 0.78, p.y / p_depth));
  float ends = max(abs(p.x) - 0.76, abs(p.y) - p_depth) + 0.07 * edge * edge;
  float rim = abs(p.y) - p_gap;
  float clear = max(p.x - p_front, rim + (grain - 0.5) * 0.035);
  float d = max(ends + (0.48 - rough) * 0.49, -clear);
  vec3 col = mix(c0, c1, smoothstep(0.25, 0.79, rough));
  col = mix(col, c2, smoothstep(0.69, 0.84, grain));
  if (p_ridge > 0.5) {
    float pile = abs(rim - p_bank * (0.77 + clump)) - p_bank * (0.42 + grain);
    d = max(pile, max(p.x - p_front, -0.71 - p.x) + (0.55 - grain) * 0.09);
    col = mix(c0, c1, smoothstep(0.6 * p_bank, 1.55 * p_bank, rim));
    col = mix(col, c2, smoothstep(0.69, 0.86, grain));
  }
  d = max(d, (p_decay - rough) * 0.34);
  return vec4(col, fillw(d, 0.09));
}`,
});
