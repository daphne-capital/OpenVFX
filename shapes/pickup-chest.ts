// The two shapes of a chest opening: the chest seen from the side with its lid on a hinge, and the wedge of light
// that spills from the opening across the floor. Colours come only from c0, c1 and c2.
import { defineShape } from '../core/define.ts';

/**
 * A chest seen from the side: a body (c0), a lid (c1) hinged at the top of its back (the right) and a latch plate and
 * clasp (c2). `open` is the lid's angle in radians, 0 shut and about 1.75 standing up. The lid is a rounded bar and the
 * body a rounded box, both thick enough to hold their shape at game size and in pixel art.
 */
export const lootChest = defineShape({
  name: 'loot-chest',
  about: 'A chest in side view, hinged at the right: c0 body, c1 lid, c2 latch and clasp. open is the lid angle in radians.',
  params: { open: 0, lid: 0.9 },
  glsl: `float box2(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float seg2(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a; vec2 ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
vec4 shape(vec2 uv) {
  uv *= 1.18;
  float dBody = box2(uv - vec2(-0.04, -0.4), vec2(0.58, 0.3), 0.05);
  // Pivot on the rim so the rounded end overlaps the box at every angle.
  vec2 hinge = vec2(0.42, -0.1);
  float a = 3.14159265 - p_open;
  vec2 dir = vec2(cos(a), sin(a));
  vec2 tip = hinge + dir * p_lid;
  float dLid = seg2(uv, hinge, tip) - 0.13;
  float dLatch = box2(uv - vec2(-0.52, -0.16), vec2(0.075, 0.13), 0.03);
  float dClasp = length(uv - tip) - 0.11;
  float dBand = box2(uv - vec2(-0.04, -0.4), vec2(0.06, 0.3), 0.0);
  float d = min(min(dBody, dLid), min(dLatch, dClasp));
  vec3 col = c0;
  col = mix(col, c2, 0.8 * step(dBand, 0.0) * step(dBody, 0.0));
  col = mix(col, c1, step(dLid, dBody));
  // The clasp sits on the lid and meets the latch when shut.
  col = mix(col, c2, fillw(min(dLatch, dClasp), 0.15));
  // Soften the silhouette at the scale of the lid, not the whole quad.
  return vec4(inked(col, d), fillw(d, 0.26));
}`,
});

/**
 * A wedge of light on the floor, narrow at the chest and widening toward the viewer (down the quad), growing to
 * `reach` and brightest where it starts (c1) and warm (c0) at its far edge. Soft themes fade it out along its length;
 * flat ones keep it solid. `width` is its half-width at the start, `slope` how fast it widens.
 */
export const lootSpill = defineShape({
  name: 'loot-spill',
  about: 'A wedge of light narrow at the top of the quad and widening down it: c1 hot near the start, c0 at the far end. reach grows it.',
  params: { reach: 1, width: 0.22, slope: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 0.9 - uv.y;
  float L = max(p_reach, 0.001) * 1.5;
  float w = p_width + t * p_slope;
  float d = max((abs(uv.x) - w) * 0.9, max(-t, t - L));
  float x = clamp(t / L, 0.0, 1.0);
  float soft = clamp((EDGE - 0.2) * 2.0, 0.0, 1.0);
  float lit = mix(1.0, 0.25 + 0.75 * (1.0 - x), soft);
  return vec4(mix(c1, c0, smoothstep(0.0, 0.8, x)), fill(d) * lit);
}`,
});
