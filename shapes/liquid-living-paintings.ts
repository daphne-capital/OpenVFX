// Shapes for a flat brush that lays a stroke of separate bristle tracks, each filling with pigment at its own speed.
import { defineShape } from '../core/define.ts';

/**
 * A brushstroke made of parallel bristle tracks. The brush sweeps along +x over `sweep` seconds; behind it each track
 * thickens from a thin dry line to a full lane at its own speed (the colour `c0` to `c1` to `c2` across the lanes), and
 * once all are full the stroke is solid. From `wipeAt` the stroke is lifted off the canvas, left end first.
 * The quad is wider than tall: `band` is the stroke's half-height and `bow` its arch, both as fractions of the half-height.
 */
export const bristleTracks = defineShape({
  name: 'bristle-tracks',
  about: 'A brushstroke of parallel tracks: c0 to c1 to c2 across the lanes. Tracks fill at their own speeds behind a brush sweeping along +x, then the stroke lifts off from its left end.',
  params: { bristles: 6, band: 0.6, bow: 0, sweep: 0.5, rate: 3.6, spread: 0.5, grain: 1, wipeAt: 1.2, wipeDur: 0.35, ridge: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(floor(p_bristles + 0.5), 1.0);
  float xn = (uv.x + 0.92) / 1.84;
  float arch = 1.0 - (2.0 * xn - 1.0) * (2.0 * xn - 1.0);
  float y = uv.y - p_bow * arch;
  // The lane this point is in, and the lane's own random numbers (fixed for the play).
  float lane = clamp(floor((y / p_band * 0.5 + 0.5) * n), 0.0, n - 1.0);
  float lh = p_band / n;
  float dy = y - p_band * ((lane + 0.5) * 2.0 / n - 1.0);
  float salt = floor(PLAY * 97.0);
  float h1 = hash21(vec2(lane + 1.0, salt));
  float h2 = hash21(vec2(lane + 7.0, salt + 3.0));
  float h3 = hash21(vec2(lane + 13.0, salt + 9.0));
  // How far this lane trails or leads the others, and how fast it fills.
  float lag = h2 * 0.09;
  float spd = p_rate * (1.0 + p_spread * 0.6 * (h1 * 2.0 - 1.0));
  float passed = T - p_sweep * (xn + lag);
  float f = clamp(passed * spd, 0.0, 1.0);
  float fe = f * f * (3.0 - 2.0 * f);
  // Dry-brush streaking: the part of the lane not yet filled is ragged along its length.
  float g = vnoise(vec2(xn * 14.0 + h3 * 31.0, lane * 3.7 + 0.5));
  float hw = lh * mix(0.2, 1.0, fe) - lh * (1.0 - fe) * p_grain * 0.55 * g;
  hw = max(hw, lh * 0.06 * (1.0 - fe) + lh * 0.04);
  // Distances in the quad's own units (x stretched by the quad's shape so edges are even all round).
  float tip = (xn + lag - T / p_sweep) * 1.84 * ASPECT;
  float wipe = clamp((T - p_wipeAt) / p_wipeDur * 1.2, 0.0, 1.0);
  float lift = (wipe * 1.14 - 0.14 * h3 - xn) * 1.84 * ASPECT;
  float ends = max(-xn, xn - 1.0) * 1.84 * ASPECT;
  float dLane = max(abs(dy) - hw, max(tip, max(lift, ends)));
  float dOuter = max(abs(y) - p_band, max(tip, max(lift, ends)));
  float d = mix(dLane, dOuter, smoothstep(0.8, 1.0, fe));
  float dInk = mix(dLane, dOuter, smoothstep(0.7, 1.0, fe));
  // Colour runs c0 to c1 to c2 across the lanes, with each lane a little off.
  float t = clamp((lane + 0.5) / n + (h1 - 0.5) * 0.35, 0.0, 1.0);
  vec3 col = t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, t * 2.0 - 1.0);
  // A brighter ridge down the middle of each lane: the bristle's own line, still there when the lane is full.
  float rd = abs(dy) / max(hw, 0.0001);
  col = mix(col, col * 1.22 + 0.04, p_ridge * (1.0 - smoothstep(0.1, 0.34, rd)) * (0.35 + 0.65 * fe));
  // The ink outline of one lane in a stroke that is not yet full, of the whole stroke once it is.
  return vec4(inked(col, dInk), fillw(d, clamp(lh * 2.5, 0.04, 1.0)));
}`,
});

/** A flat brush seen from above: a block of bristles loaded with paint at its tip, a ferrule and a handle slanting back. */
export const flatBrush = defineShape({
  name: 'flat-brush',
  about: 'A flat brush moving along +x: c0 the bristles, c1 the paint on their tip, c2 the ferrule and handle. h is the bristle block\'s half-height as a fraction of the quad.',
  params: { h: 0.55, bristles: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(floor(p_bristles + 0.5), 1.0);
  vec2 q = uv - vec2(0.12, 0.0);
  vec2 bq = abs(q) - vec2(0.3, p_h) + 0.05;
  float dBlock = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.05;
  vec2 a = vec2(-0.2, 0.0);
  vec2 b = vec2(-0.74, 0.68);
  vec2 pa = uv - a;
  vec2 ba = b - a;
  float th = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float dStick = length(pa - ba * th) - mix(0.12 * p_h + 0.04, 0.08, th);
  float d = min(dBlock, dStick);
  float lane = floor(clamp((uv.y / p_h * 0.5 + 0.5) * n, 0.0, n - 1.0));
  vec3 bristle = mix(c0, c0 * 0.86, mod(lane, 2.0));
  vec3 paint = mix(bristle, c1, smoothstep(0.1, 0.3, uv.x));
  vec3 metal = mix(c2, c0, 0.4);
  vec3 stick = mix(metal, c2, smoothstep(0.12, 0.3, th));
  vec3 col = dBlock < dStick ? paint : stick;
  return vec4(inked(col, d), fill(d));
}`,
});
