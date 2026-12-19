import { defineShape } from '../core/define.ts';

export const numeralStone = defineShape({
  name: 'numeral-stone',
  about: 'A hand-hewn tablet with split corners, a recessed border and mineral seams.',
  params: { grain: 0, wear: 0.7, trim: 0.14, tint: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 rock = uv + vec2(18.0, 7.0) * p_grain;
  float grit = vnoise(rock * 77.0);
  float grain = vnoise(rock * 21.0);
  float grain2 = vnoise(rock * 8.0);
  float seam = abs(vnoise(rock * vec2(3.7, 5.2) + grain * 0.12) - 0.51);
  float split = (1.0 - smoothstep(0.002, 0.015, seam)) * smoothstep(0.38, 0.74, grain2);
  vec2 p = uv - vec2(0.0, 0.034);
  vec2 edge = abs(p) - vec2(0.69, 0.875);
  float chip = p_wear * (0.032 * (grain - 0.5) + 0.015 * (grit - 0.5) + 0.08 * split);
  float face = max(max(edge.x, edge.y), (edge.x + edge.y + 0.24) * 0.707) + chip;
  vec2 foot = abs(p + vec2(0.0, 0.075)) - vec2(0.68, 0.87);
  float base = max(max(foot.x, foot.y), (foot.x + foot.y + 0.24) * 0.707) + chip;
  float d = min(face, base);
  vec3 pigment = mix(c0, c1, 0.27 + 0.21 * grain2 + 0.16 * p.y);
  float mineral = (pigment.r + pigment.g + pigment.b) / 3.0;
  vec3 rockColor = mix(vec3(mineral), pigment, p_tint);
  float facet = edge.x > edge.y ? -sign(p.x) : sign(p.y);
  if (abs(edge.x - edge.y) < 0.23) facet = 0.66 * (sign(p.y) - sign(p.x));
  float strata = (grit - 0.5) * 0.31 + (grain - 0.5) * 0.26 + (grain2 - 0.5) * 0.34 - split * 0.44;
  vec3 stone = rockColor * (0.81 + p_wear * strata);
  float bevel = smoothstep(-0.091, -0.078, face);
  vec3 rim = mix(rockColor, c2, 0.55 + 0.16 * grain2);
  stone = mix(stone, rim * (0.72 + 0.34 * facet + p_wear * strata), bevel);
  stone = mix(stone, c0 * (0.19 + grain * 0.11), smoothstep(-0.008, 0.002, face));
  float groove = face + p_trim;
  stone *= 1.0 - 0.67 * fillw(abs(groove) - 0.012, 0.05);
  stone = mix(stone, c2, 0.62 * fillw(abs(groove + 0.02) - 0.007, 0.04));
  vec2 gem = abs(p) - vec2(0.535, 0.694);
  float diamond = abs(gem.x) + abs(gem.y);
  stone *= 1.0 - 0.75 * fillw(diamond - 0.08, 0.09);
  stone = mix(stone, c2 * (gem.y > gem.x ? 1.0 : 0.58), fillw(diamond - 0.05, 0.06));
  return vec4(inked(stone, d), fillw(d, 0.18));
}`,
});

export const numeralCut = defineShape({
  name: 'numeral-cut',
  about: 'A continuous chisel path bending between three, two and one with a V-cut rim.',
  params: { phase: 0, half: 0.1, depth: 0.04, grain: 0, light: 0, span: 1, inlay: 0 },
  glsl: `vec2 bend(vec2 a, vec2 b, vec2 c) {
  return mix(mix(a, b, min(p_phase, 1.0)), c, max(p_phase - 1.0, 0.0));
}
vec2 closestCut(vec2 q, vec2 a, vec2 b, vec2 prev) {
  vec2 v = b - a;
  vec2 off = q - a;
  vec2 gap = off - v * clamp(dot(off, v) / max(dot(v, v), 0.00001), 0.0, 1.0);
  return dot(gap, gap) < dot(prev, prev) ? gap : prev;
}
vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(0.0, 0.034)) / vec2(p_span, 1.0);
  // Corresponding knots keep the top shoulder anchored while the lower bowl unfolds into a foot.
  vec2 a = bend(vec2(-0.28, 0.50), vec2(-0.28, 0.35), vec2(-0.23, 0.32));
  vec2 b = bend(vec2( 0.15, 0.50), vec2(-0.14, 0.50), vec2(-0.12, 0.40));
  vec2 c = bend(vec2( 0.29, 0.36), vec2( 0.14, 0.50), vec2( 0.03, 0.50));
  vec2 e = bend(vec2( 0.29, 0.16), vec2( 0.29, 0.36), vec2( 0.03, 0.34));
  vec2 f = bend(vec2( 0.13, 0.01), vec2( 0.29, 0.22), vec2( 0.03, 0.18));
  vec2 g = bend(vec2(-0.08, 0.01), vec2( 0.18, 0.10), vec2( 0.03, 0.00));
  vec2 h = bend(vec2( 0.13, 0.01), vec2(-0.04,-0.08), vec2( 0.03,-0.18));
  vec2 j = bend(vec2( 0.30,-0.15), vec2(-0.28,-0.30), vec2( 0.03,-0.34));
  vec2 k = bend(vec2( 0.30,-0.35), vec2(-0.28,-0.50), vec2( 0.03,-0.50));
  vec2 l = bend(vec2( 0.15,-0.50), vec2(-0.09,-0.50), vec2(-0.23,-0.50));
  vec2 m = bend(vec2(-0.16,-0.50), vec2( 0.11,-0.50), vec2( 0.01,-0.50));
  vec2 n = bend(vec2(-0.29,-0.37), vec2( 0.30,-0.50), vec2( 0.28,-0.50));
  // Swing the end around the bend instead of folding it back over the stem.
  float sweep = 4.0 * p_phase * max(0.0, 1.0 - p_phase);
  k.y += 0.12 * sweep;
  l.y += 0.05 * sweep;
  m += vec2(0.10, -0.035) * sweep;
  n += vec2(0.18, -0.06) * sweep;
  vec2 gap = closestCut(q, a, b, vec2(2.0));
  gap = closestCut(q, b, c, gap);
  gap = closestCut(q, c, e, gap);
  gap = closestCut(q, e, f, gap);
  gap = closestCut(q, f, g, gap);
  gap = closestCut(q, g, h, gap);
  gap = closestCut(q, h, j, gap);
  gap = closestCut(q, j, k, gap);
  gap = closestCut(q, k, l, gap);
  gap = closestCut(q, l, m, gap);
  gap = closestCut(q, m, n, gap);
  float grit = vnoise(q * 58.0 + p_grain * 16.0);
  float d = length(gap) - p_half + 0.012 * (grit - 0.5);
  float slope = dot(gap, vec2(0.61, -0.79)) / max(0.001, length(gap));
  float wall = smoothstep(-p_depth * 0.77 - 0.006, -p_depth * 0.77 + 0.006, d);
  vec3 recess = c0 * (0.06 + 0.06 * grit);
  vec3 facet = mix(c0 * 0.16, c1, smoothstep(-0.18, 0.9, slope)) * (0.69 + 0.38 * grit);
  vec3 chisel = mix(recess, facet, wall);
  chisel = mix(chisel, c2, 0.74 * max(slope, 0.0) * smoothstep(-0.012, 0.0, d));
  if (p_inlay > 0.5) {
    float line = d + p_depth + 0.016;
    vec3 gold = mix(c0, c1, smoothstep(-0.46, 0.52, q.y + 0.25 * (grit - 0.5)));
    gold = mix(gold, c2, p_light * 0.82) * (0.76 + p_light * 0.55);
    return vec4(gold, fillw(line, 0.065));
  }
  return vec4(inked(chisel, 4.0 * d), fillw(d, 0.1));
}`,
});
