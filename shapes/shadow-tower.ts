// A stone watchtower seen from the side, for the bat swarm that wheels over it.
// The quad is the tower's bounding box: its half-width and half-height (in units) are the shape's SIZE, and the
// tower is drawn in those units, so a taller quad is a taller tower of the same stone, not a stretched one.
import { defineShape } from '../core/define.ts';

export const watchTower = defineShape({
  name: 'watch-tower',
  about: 'A stone tower: a tapering shaft, an overhanging parapet with merlons, two arched window slits and a moonlit right edge.',
  params: { merlons: 5, lit: 1, moon: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float top = SIZE.y - 0.1;
  float mh = 0.2;
  float band = 0.17;
  float t = (p.y + SIZE.y) / (2.0 * SIZE.y);
  float hw = mix(0.62, 0.5, t);
  float yb = top - mh - band;
  float dShaft = max(max(abs(p.x) - hw, p.y - yb - 0.02), -p.y - (SIZE.y - 0.1));
  float wp = hw + 0.12;
  float dBand = max(abs(p.x) - wp, abs(p.y - (yb + top - mh) * 0.5) - band * 0.5);
  float cells = (p.x + wp) / (2.0 * wp) * p_merlons;
  float local = (fract(cells) - 0.5) * (2.0 * wp / p_merlons);
  float dMer = max(max(abs(local) - (wp / p_merlons) * 0.55, abs(p.x) - wp), max(p.y - top, (top - mh) - p.y));
  float d = min(dShaft, min(dBand, dMer));
  float scale = max(SIZE.x, SIZE.y);
  d = d / scale;
  vec3 col = c0;
  // The edge the moon touches: a narrow band along the right side of the shaft and the parapet.
  float rim = smoothstep(wp - 0.1, wp - 0.07, p.x) * step(yb - 0.02, p.y);
  float rimShaft = smoothstep(hw - 0.09, hw - 0.06, p.x) * step(p.y, yb);
  col = mix(col, c2, max(rim, rimShaft) * p_moon);
  // Two arched slits with a light in them.
  float w1 = length(vec2(p.x, p.y - clamp(p.y, yb - 0.55, yb - 0.31))) - 0.065;
  float w2 = length(vec2(p.x, p.y - clamp(p.y, yb - 1.55, yb - 1.31))) - 0.065;
  float win = min(w1, w2) / scale;
  float lit = fillw(win, 0.08) * p_lit;
  col = mix(col, c1, lit);
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});
