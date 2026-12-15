// A liquid crown seen from the side: a thin wall that rises from a splash, flaring outward, with a ragged rim of
// points. The front wall is solid (c0) with a wet line along its front rim (c1); through the open top the dark
// inside shows (c2). Distances are in effect units, so the shape keeps its weight at any quad size. The quad must be
// square (pass one size). The base of the crown sits `lift` units below the quad's centre.
import { defineShape } from '../core/define.ts';

export const liquidCrown = defineShape({
  name: 'liquid-mud-liquid-crown',
  about:
    'A crown of liquid seen from the side: c0 the front wall, c1 the wet line on its front rim and a streak of light, ' +
    'c2 the dark inside seen through the open top. Sizes are in units; the base of the crown sits `lift` units below ' +
    'the quad centre.',
  params: {
    /** Distance from the quad centre down to the crown's base, units. */
    lift: 1,
    /** Half-width at the base and at the rim, units. */
    w0: 0.5,
    w1: 0.9,
    /** Height of the wall's rim above the base, units. */
    h: 0.8,
    /** How flat the rim's opening looks from the side: its depth as a share of its half-width. */
    tilt: 0.3,
    /** Points on the rim across the front, and how tall they are, units. */
    points: 8,
    tall: 0.2,
    /** Slides the points sideways, in points, so they do not hold still. */
    shift: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float Q = SIZE.x;
  vec2 q = vec2(uv.x * Q, uv.y * Q + p_lift);
  float h = max(p_h, 1e-3);
  float t = clamp(q.y / h, 0.0, 1.0);
  float w = mix(p_w0, p_w1, pow(t, 0.75));
  float s = clamp(q.x / max(p_w1, 1e-3), -1.0, 1.0);
  float ry = p_tilt * p_w1 * sqrt(max(0.0, 1.0 - s * s));
  // Points along the rim: a sawtooth of rounded peaks, strongest at the middle of the front.
  float ph = (s * 0.5 + 0.5) * p_points + p_shift;
  float pk = 1.0 - abs(fract(ph) - 0.5) * 2.0;
  float tip = p_tall * pk * pk * (1.0 - 0.6 * s * s);
  float top = p_h + ry + tip;
  float dSide = abs(q.x) - w;
  // The base is the lower half of an ellipse, so the wall sinks into the surface instead of ending on a flat line.
  float bx = clamp(q.x / max(p_w0, 1e-3), -1.0, 1.0);
  float bot = 0.3 * p_tilt * p_w0 * 2.0 * sqrt(1.0 - bx * bx);
  float d = max(dSide, max(q.y - top, -(q.y + bot))) / Q;
  float frontEdge = p_h - ry;
  // The opening: above the front rim and inside the far rim, so the dark inside shows.
  float open = step(frontEdge, q.y) * step(q.y, p_h + ry);
  vec3 col = mix(c0, c2, open * 0.85);
  // Wet line along the front rim, and a streak of light down the wall.
  float rimLine = 1.0 - smoothstep(0.0, 0.07 + 0.02 * p_h, abs(q.y - frontEdge));
  float streak = (1.0 - smoothstep(0.0, 0.1, abs(q.x + 0.4 * w))) * (1.0 - open) * step(0.1 * h, q.y) * (1.0 - t * 0.6);
  col = mix(col, c1, clamp(rimLine * step(abs(q.x), w) + 0.55 * streak, 0.0, 1.0));
  // Fades darker toward the base, where the wall is thickest.
  col = mix(col, c2, (1.0 - t) * (1.0 - open) * 0.35);
  float a = fill(d);
  return vec4(inked(col, d), a);
}`,
});
