// A Christmas pyramid, drawn in four pieces so a game can restyle each one: the wooden frame, the carved figures that
// walk round its tiers, the candles at its foot and the small fan on top. The frame, the figures and the candles share
// one quad and one set of coordinates (`q`: 2 high, the table at y = -1 and the top of the pole at y = 0.82), so they
// line up when the effect gives them the same size and place. Every motion is a whole number of turns or cycles per
// layer period, so a looping layer repeats without a jump.
import { defineShape } from '../core/define.ts';

/** Where the two tiers stand in the shared coordinates, and how far the figures walk out on each. */
const TIERS = `
const float TIER_Y0 = -0.42;
const float TIER_Y1 = 0.05;
const float TIER_R0 = 0.44;
const float TIER_R1 = 0.26;
`;

/** The wooden frame: a base board, two slanted posts, a pole and two round tiers. */
export const pyramidFrame = defineShape({
  name: 'pyramid-frame',
  about: 'The wood of a Christmas pyramid: base board, two slanted posts, a centre pole and two tiers. c0 is the wood, c1 the lit edges.',
  params: { post: 1 },
  glsl: `${TIERS}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float box(vec2 p, vec2 c, vec2 h) {
  vec2 d = abs(p - c) - h;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float w = 0.026 * p_post;
  float base = box(q, vec2(0.0, -0.93), vec2(0.78, 0.04));
  float pole = box(q, vec2(0.0, -0.05), vec2(w * 0.8, 0.87));
  float postL = seg(q, vec2(-0.7, -0.9), vec2(-0.04, 0.8)) - w;
  float postR = seg(q, vec2(0.7, -0.9), vec2(0.04, 0.8)) - w;
  float t0 = box(q, vec2(0.0, TIER_Y0), vec2(0.54, 0.03));
  float t1 = box(q, vec2(0.0, TIER_Y1), vec2(0.35, 0.03));
  float cap = length(q - vec2(0.0, 0.86)) - 0.055;
  float wood = min(min(base, pole), min(min(postL, postR), cap));
  float tiers = min(t0, t1);
  float d = min(wood, tiers);
  // Thin lines inside a large quad: fillw keeps their edge crisp, and the ink is kept to a sliver of each line.
  float cover = fillw(d, 0.12);
  vec3 rgb = mix(c0, c1, step(tiers, wood));
  return vec4(inked(rgb, d * 5.0), cover);
}`,
});

/** The carved figures walking round the two tiers, one tier each way. */
export const pyramidFigures = defineShape({
  name: 'pyramid-figures',
  about: 'Small carved figures walking in a ring round each of two tiers, the upper tier the other way; c0 for those in front, c1 behind. turn is whole laps per layer period.',
  params: { count: 5, turn: 1 },
  glsl: `${TIERS}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float best = 1.0e3;
  float front = 0.0;
  for (int tier = 0; tier < 2; tier++) {
    float dir = tier == 0 ? 1.0 : -1.0;
    float y0 = tier == 0 ? TIER_Y0 + 0.03 : TIER_Y1 + 0.03;
    float rad = tier == 0 ? TIER_R0 : TIER_R1;
    float sc = tier == 0 ? 1.0 : 0.78;
    for (int i = 0; i < 8; i++) {
      float on = step(float(i) + 0.5, p_count);
      float a = 6.2831853 * (U * p_turn * dir + float(i) / max(p_count, 1.0) + 0.17 * float(tier));
      float c = cos(a);
      float s = 1.65 * sc * (0.82 + 0.18 * c) * (mod(float(i), 2.0) < 0.5 ? 1.0 : 0.82);
      vec2 foot = vec2(rad * sin(a), y0 - 0.035 * c);
      float body = seg(q, foot + vec2(0.0, 0.03 * s), foot + vec2(0.0, 0.12 * s)) - 0.036 * s;
      float head = length(q - foot - vec2(0.0, 0.205 * s)) - 0.034 * s;
      float d = mix(1.0e3, min(body, head), on);
      float nearer = step(d, best);
      front = mix(front, c * 0.5 + 0.5, nearer * step(d, 0.0));
      best = min(best, d);
    }
  }
  float cover = fillw(best, 0.1);
  return vec4(inked(mix(c1, c0, front), best * 4.0), cover);
}`,
});

/** Candles standing on the base board, each with a flickering flame. */
export const pyramidCandles = defineShape({
  name: 'pyramid-candles',
  about: 'A row of candles on a base board, each with a flame. c0 the wax, c1 the hot flame centre, c2 the flame. flicker is 0 for steady flames; they flicker in whole cycles per layer period.',
  params: { count: 4, height: 1, flicker: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float best = 1.0e3;
  float flameD = 1.0e3;
  float coreD = 1.0e3;
  float glowD = 1.0e3;
  float n = max(p_count, 1.0);
  for (int i = 0; i < 6; i++) {
    float on = step(float(i) + 0.5, p_count);
    float fi = float(i);
    float x = (n > 1.5 ? (fi / (n - 1.0) * 2.0 - 1.0) * 0.6 : 0.0);
    float top = -0.9 + 0.17 * p_height;
    vec2 wob = p_flicker * vec2(0.012 * sin(6.2831853 * (U * 3.0 + fi * 0.37)), 0.0);
    float live = 1.0 + 0.16 * p_flicker * sin(6.2831853 * (U * 6.0 + fi * 0.61));
    vec2 fc = vec2(x, top + 0.075 * live) + wob * 2.0;
    float wax = max(abs(q.x - x) - 0.04, abs(q.y - (-0.9 + top) * 0.5) - (top + 0.9) * 0.5);
    float flame = (length((q - fc) / vec2(0.036, 0.085 * live)) - 1.0) * 0.03;
    float inner = (length((q - fc + vec2(0.0, 0.012)) / vec2(0.018, 0.05 * live)) - 1.0) * 0.015;
    best = min(best, mix(1.0e3, wax, on));
    flameD = min(flameD, mix(1.0e3, flame, on));
    coreD = min(coreD, mix(1.0e3, inner, on));
    glowD = min(glowD, mix(1.0e3, length(q - fc) - 0.04, on));
  }
  float aWax = fillw(best, 0.1);
  float aFlame = fillw(flameD, 0.1);
  float aCore = fillw(coreD, 0.06);
  float bloom = EDGE * 0.7 * halo(max(glowD, 0.0), 0.16);
  vec3 rgb = c0;
  rgb = mix(rgb, c2, aFlame);
  rgb = mix(rgb, c1, aCore);
  float cover = max(max(aWax, aFlame), bloom);
  return vec4(inked(rgb, min(best, flameD) * 5.0), cover);
}`,
});

/** The fan on the top: blades on a hub, turned by `turn` whole turns, seen slightly from above. */
export const pyramidFan = defineShape({
  name: 'pyramid-fan',
  about: 'A small windmill fan seen a little from above: blades round a hub, each blade two-toned (c0, c2) so its turn reads; c1 the hub. turn is in turns (animate it; a whole number of turns per layer period repeats).',
  params: { blades: 4, turn: 0, width: 1, tilt: 0.62 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x, uv.y / max(p_tilt, 0.2));
  float r = length(p);
  float a = atan(p.y, p.x) - p_turn * 6.2831853;
  float sec = 6.2831853 / max(p_blades, 2.0);
  float la = mod(a + 0.5 * sec, sec) - 0.5 * sec;
  vec2 b = r * vec2(cos(la), sin(la));
  // A blade is an ellipse along the sector's middle line, pitched a little so it reads as a vane.
  vec2 cen = vec2(0.52, 0.0);
  vec2 ab = vec2(0.4, 0.17 * p_width);
  float cs = cos(0.38), sn = sin(0.38);
  vec2 e = b - cen;
  e = vec2(cs * e.x + sn * e.y, -sn * e.x + cs * e.y);
  float dBlade = (length(e / ab) - 1.0) * min(ab.x, ab.y);
  float dHub = r - 0.14;
  float d = min(dBlade, dHub);
  vec3 vane = mix(c0, c2, step(0.0, e.y));
  vec3 rgb = mix(vane, c1, step(dHub, dBlade));
  return vec4(inked(rgb, d * 1.6), fillw(d, 0.3));
}`,
});
