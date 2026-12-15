// Shapes for a ring of couples circling a dance floor, seen from above (use them with space: 'ground'). Inside the
// quad the floor lane is a circle of radius p_lane and the couples travel counterclockwise along it. A turn of the
// line is whole couples, so a layer that repeats every period closes without a seam.
import { defineShape } from '../core/define.ts';

/**
 * Couples as pairs of dots, side by side across the lane and joined by a thin thread. `count` couples evenly spaced on
 * the lane, `steps` of their spacings travelled counterclockwise over one layer period, `gap` the distance between the
 * partners, `dot` the size of a partner. c0 is the lead partner, c1 the follower, c2 the thread.
 */
export const tangoCouples = defineShape({
  name: 'tango-couples',
  about: 'Couples circling a floor lane counterclockwise: two partners (c0 lead, c1 follower) joined by a thread (c2).',
  params: { count: 6, steps: 1, lane: 0.7, gap: 0.2, dot: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float cell = 6.2831853 / max(p_count, 1.0);
  float base = U * p_steps * cell;
  float k = floor((atan(uv.y, uv.x) - base) / cell + 0.5);
  float a = base + k * cell;
  float ca = cos(a);
  float sa = sin(a);
  vec2 q = vec2(ca * uv.x + sa * uv.y, -sa * uv.x + ca * uv.y);
  float dr = 0.05 * p_dot;
  float dLead = length(q - vec2(p_lane + p_gap * 0.5, 0.0)) - dr;
  float dFollow = length(q - vec2(p_lane - p_gap * 0.5, 0.0)) - dr;
  float dThread = max(abs(q.y) - 0.012, abs(q.x - p_lane) - p_gap * 0.5);
  float dBody = min(dLead, dFollow);
  float fb = fillw(dBody, 0.05);
  float ft = fillw(dThread, 0.02);
  float bloom = EDGE * p_bloom * 0.6 * halo(max(min(dBody, dThread), 0.0), 0.07);
  float cover = max(max(fb, ft), bloom);
  vec3 partner = dLead < dFollow ? c0 : c1;
  vec3 body = inked(partner, dBody);
  vec3 col = mix(c2, body, step(0.001, fb));
  return vec4(mix(col, mix(c0, c1, 0.5), step(fb, 0.001) * step(ft, 0.001)), cover);
}`,
});

/**
 * The arc of light each couple leaves: it runs back from the couple along the lane for `trail` of the spacing between
 * couples (under 1, so it is gone before the next pair arrives), thinning to a point. Soft themes draw it faint; flat
 * themes draw it solid and let it thin away. c0 is its old end, c1 the end at the couple.
 */
export const tangoTrails = defineShape({
  name: 'tango-trails',
  about: 'The fading arc behind each couple on a circular lane: c0 the old end, c1 at the couple. Same turn as tango-couples.',
  params: { count: 6, steps: 1, lane: 0.7, gap: 0.2, trail: 0.7, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float cell = 6.2831853 / max(p_count, 1.0);
  float base = U * p_steps * cell;
  float t = fract((atan(uv.y, uv.x) - base) / cell);
  float f = clamp(1.0 - (1.0 - t) / max(p_trail, 0.05), 0.0, 1.0);
  float hw = (EDGE > 0.2 ? p_gap * 0.5 + 0.02 : p_gap * 0.2 + 0.012) * sqrt(f);
  float d = abs(length(uv) - p_lane) - hw;
  float live = step(0.02, f);
  float body = fillw(d, 0.05) * live * (EDGE > 0.2 ? 0.5 * f : 1.0);
  float bloom = EDGE * p_bloom * 0.3 * f * live * halo(max(d, 0.0), 0.06);
  vec3 col = inked(mix(c0, c1, f), d * max(1.0, 0.1 / max(hw, 1e-4)));
  return vec4(col, max(body, bloom));
}`,
});
