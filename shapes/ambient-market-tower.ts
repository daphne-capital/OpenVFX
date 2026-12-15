// Shapes for a market clock tower: the tower itself, seen from the market below, and the wedge of shadow it casts
// along the ground.
import { defineShape } from '../core/define.ts';

/** A square clock tower with a pointed cap and a round clock face near its top. Body c0, face and trim c1. */
export const marketTower = defineShape({
  name: 'market-tower',
  about: 'A square clock tower with a pointed cap, seen from below. Body c0, clock face and trim c1.',
  params: { face: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x), uv.y);
  float shaftTop = 0.55;
  float shaft = max(p.x - 0.4, max(-1.0 - uv.y, uv.y - shaftTop));
  float k = clamp((uv.y - shaftTop) / (1.0 - shaftTop), 0.0, 1.0);
  float cap = max(p.x - 0.4 * (1.0 - k), max(shaftTop - uv.y, uv.y - 1.0));
  float body = min(shaft, cap);
  vec2 c = vec2(0.0, 0.15);
  float ring = abs(length(uv - c) - p_face) - 0.04;
  float dot = length(uv - c) - p_face * 0.12;
  float trim = min(ring, dot);
  vec3 col = mix(c0, c1, step(trim, 0.0));
  return vec4(inked(col, body), fill(body));
}`,
});

/**
 * A flat wedge of shadow on the ground, wide at the tower's base (local x -1) and tapering to a point (local x +1).
 * Animate `reach` 0..1 to grow or shrink it; at 0 it draws nothing.
 */
export const shadowWedge = defineShape({
  name: 'shadow-wedge',
  about: 'A flat wedge of shadow, wide at the base and tapering to a point. Animate reach 0 to 1 to grow or shrink it.',
  params: { reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The quad is drawn a little larger than the wedge (shapes/ambient-market-tower.ts), so its soft edge never
  // meets the quad's own border: the wedge itself lives in the inner 1.0 / 1.2 of the quad.
  vec2 q = uv * 1.2;
  float r = clamp(p_reach, 0.0, 1.0);
  if (r <= 0.004) return vec4(0.0);
  float tipX = -1.0 + 2.0 * r;
  float t = clamp((q.x + 1.0) / max(tipX + 1.0, 1e-4), 0.0, 1.0);
  float hw = (1.0 - t) * 0.5;
  float d = max(abs(q.y) - hw, q.x - tipX);
  d = max(d, -1.0 - q.x);
  return vec4(c0, fill(d));
}`,
});
