import { defineShape } from '../core/define.ts';

// One row in a shallow three-quarter view. The same coordinates register the
// passing reflection with the timber even when the player hides the furniture.
export const benchSlats = defineShape({
  name: 'bench-slats',
  about: 'A slatted bench, a pool of passing light or the highlights caught along its edges.',
  params: { layer: 0, front: 0, breadth: 0.4, reveal: 1, rake: 0.1, power: 1, still: 0, lag: 0 },
  glsl: `float plank(vec2 pt, vec2 halfSpan, float r) {
  vec2 d = abs(pt) - halfSpan + vec2(r);
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 local = uv * vec2(1.16, 1.24);
  float y = local.y + local.x * p_rake;
  float x = local.x + 0.15 * clamp(y + 0.26, 0.0, 0.7) - 0.04;
  float ends = abs(x) - 0.86;
  float post = abs(x) - 0.69;
  float back = plank(vec2(x, abs(y - 0.39) - 0.137), vec2(0.84, 0.099), 0.034);
  float seat = plank(vec2(x, y + 0.185), vec2(0.87, 0.145), 0.038);
  float support = max(0.054, 0.56 * PIXEL / ASPECT);
  float legs = plank(vec2(post - 0.026 * y, y + 0.04), vec2(support, 0.708), 0.026);
  float feet = plank(vec2(post, y + 0.725), vec2(0.094, max(0.05, 0.53 * PIXEL)), 0.025);
  float brace = plank(vec2(x, y + 0.383), vec2(0.733, 0.05), 0.02);
  float trim = min(abs(y - 0.592), min(abs(y - 0.32), abs(y + 0.077)));
  float edges = max(trim - 0.026, ends + 0.043);
  float frame = min(legs, min(feet, brace));
  float boards = min(back, seat);
  float body = min(frame, boards);
  float sweep = x + 0.115 * y + 0.038 * sin(9.0 * y + p_lag * 4.0);
  float start = sweep + 1.06 - (p_reveal - p_lag * 0.25) * 11.0;
  float finish = 1.06 - sweep - (1.0 - p_reveal) * 6.8 / (1.0 + 0.6 * (0.32 - p_lag));
  float wipe = p_still > 0.5 ? abs(x) - 0.97 * p_reveal : max(start, finish);
  if (p_layer < 0.5) {
    float face = fillw(boards, 0.08);
    float top = fillw(max(seat, -y - 0.212), 0.06);
    float bolts = length(vec2(post * ASPECT, abs(y - 0.39) - 0.137)) - 0.038;
    vec3 wood = mix(c0, c1, top * 0.8 + 0.12);
    wood = mix(wood, c2, 0.66 * fillw(min(edges, bolts), 0.035));
    vec3 paint = mix(c0 * 0.53, wood, face) * (0.59 + top * 0.19);
    return vec4(inked(paint, body * 2.7), fillw(max(body, wipe), 0.085));
  }
  float dx = x - p_front + 0.16 * y + 0.075 * sin(4.3 * y + p_front * 2.0);
  float band = dx / p_breadth;
  float shine = exp(-band * band * 2.8);
  if (p_layer < 1.5) {
    float zone = min(boards, frame + 0.016);
    float soft = halo(max(0.0, zone), 0.28) * shine;
    float solidBand = fillw(max(zone, abs(band) - 0.58), 0.055);
    float wash = EDGE > 0.2 ? 0.58 * soft : solidBand;
    return vec4(mix(c0, c1, clamp(0.36 + y * 0.54, 0.0, 1.0)), wash * p_power * fillw(wipe, 0.07));
  }
  float gleam = max(edges, abs(band + 0.12) - 0.75);
  float lip = max(abs(y + 0.252) - 0.036, ends);
  float stripe = min(gleam, max(lip, abs(band - 0.12) - 0.48));
  float bead = max(boards, (abs(band) - 0.13) * 0.27);
  float crest = min(stripe, bead);
  float a = fillw(max(crest, wipe), 0.042);
  float bloom = EDGE * 0.46 * halo(max(crest, 0.0), 0.087) * shine;
  return vec4(mix(c1, c0, shine), max(a, bloom) * p_power);
}`,
});
