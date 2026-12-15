// Shapes for slapstick gags: a banana skin that curls open and a sneaker seen from the side.
import { defineShape } from '../core/define.ts';

/**
 * A banana skin seen from above: a short stem with a few tapering flaps that curl open as `open` grows from 0 (a
 * closed bud) to 1 (fully spread). The whole skin turns by `turn` radians. c0 is the skin, c1 the stem and the spot on each flap, c2 the tips'
 * underside, c2 a small spot on each flap. radius and width are fractions of the quad's half-size.
 */
export const bananaPeel = defineShape({
  name: 'banana-peel',
  about: 'A banana skin from above: flaps curling open round a stem. open 0..1, curl bends the flaps, turn spins it.',
  params: { open: 1, flaps: 3, curl: 1, turn: 0, width: 0.3, radius: 0.74, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = rot2(-p_turn) * uv;
  float n = clamp(floor(p_flaps + 0.5), 2.0, 6.0);
  float seg = 6.2831853 / n;
  float k0 = floor(atan(p.y, p.x) / seg + 0.5);
  float len = p_radius * (0.3 + 0.7 * clamp(p_open, 0.0, 1.0));
  float best = 1e3;
  float tBest = 0.0;
  float spot = 1e3;
  for (int i = -1; i <= 1; i++) {
    float ang = (k0 + float(i)) * seg;
    vec2 q = rot2(ang) * p;
    // the flap bends towards one side the further out it goes, more as the skin opens
    float t = clamp(q.x / max(len, 0.02), 0.0, 1.0);
    q.y -= p_curl * 0.36 * q.x * q.x * (0.35 + 0.65 * clamp(p_open, 0.0, 1.0));
    float hw = p_width * (1.0 - 0.8 * t * t) * (0.45 + 0.55 * clamp(p_open * 1.6, 0.0, 1.0));
    float d = max(abs(q.y) - hw, max(0.03 - q.x, q.x - len));
    d = max(d, 0.0) + min(d, 0.0);
    // round the tip off
    float tip = length(vec2(q.x - (len - hw), q.y)) - hw;
    d = (q.x > len - hw) ? tip : d;
    if (d < best) { best = d; tBest = t; }
    spot = min(spot, length(vec2(q.x - len * 0.5, q.y)) - hw * 0.28);
  }
  float stem = length(p) - (0.1 + 0.03 * p_open);
  float dAll = min(best, stem);
  float a = max(fill(dAll), EDGE * 0.4 * p_bloom * halo(max(dAll, 0.0), 0.16));
  vec3 skin = c0 * (1.0 - 0.28 * tBest * tBest);
  vec3 col = mix(skin, c2, 0.75 * smoothstep(0.5, 0.9, tBest) * clamp(p_open, 0.0, 1.0));
  col = mix(col, c1, 0.8 * fillw(spot, 0.1) * step(0.2, p_open));
  col = mix(col, c1, fill(stem));
  return vec4(inked(col, dAll), a);
}`,
});

/**
 * A sneaker in profile, toe towards +x, its sole on y = -0.54 of the quad's half-width. c0 is the upper, c1 the sole
 * and toe cap, c2 the stripe. The quad should be about 0.62 as high as it is wide, so the shoe keeps its proportions.
 */
export const sneaker = defineShape({
  name: 'sneaker',
  about: 'A sneaker seen from the side, toe to the right: upper, sole and a stripe.',
  params: { stripe: 1, bloom: 1 },
  glsl: `float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float box(vec2 q, vec2 h, float r) {
  vec2 e = abs(q) - h + r;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x, uv.y * 0.62);
  float sole = box(p - vec2(0.02, -0.43), vec2(0.93, 0.1), 0.08);
  float heel = box(p - vec2(-0.48, -0.02), vec2(0.4, 0.36), 0.16);
  vec2 te = (p - vec2(0.36, -0.2)) / vec2(0.56, 0.26);
  float toe = (length(te) - 1.0) * 0.26;
  float mid = box(p - vec2(0.0, -0.18), vec2(0.5, 0.2), 0.1);
  float upper = smin(smin(heel, toe, 0.16), mid, 0.1);
  // the opening at the ankle
  float hole = box(p - vec2(-0.5, 0.36), vec2(0.2, 0.08), 0.05);
  upper = max(upper, -hole);
  float dAll = min(sole, upper);
  float a = max(fill(dAll), EDGE * 0.4 * p_bloom * halo(max(dAll, 0.0), 0.16));
  vec3 col = c0;
  float band = abs(p.x * 0.62 + p.y * 0.78 - 0.04) - 0.11;
  col = mix(col, c2, fillw(max(band, upper + 0.03), 0.2) * step(0.5, p_stripe));
  float cap = (length((p - vec2(0.62, -0.25)) / vec2(0.4, 0.26)) - 1.0) * 0.26;
  col = mix(col, c2, fillw(max(cap, upper + 0.02), 0.2));
  col = mix(col, c1, fill(sole + 0.02));
  return vec4(inked(col, dAll), a);
}`,
});
