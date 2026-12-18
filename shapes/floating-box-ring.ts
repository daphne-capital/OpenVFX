import { defineShape } from '../core/index.ts';

// In oblique projection both side panels have the same local coordinates.
// Shear the lid separately so its lip overhangs the two side panels.
export const hoveringCase = defineShape({
  name: 'hovering-case',
  about: 'A floating supply case with a raised lid, bevels and a luminous diamond clasp.',
  params: { bob: 0, depth: 0.32, height: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_bob);
  float x = abs(q.x);
  float side = step(0.0, q.x);
  float v = q.y - x * p_depth;
  float bottom = -p_height * 0.5 - 0.29 * p_depth;
  float lip = bottom + p_height * 0.78;
  float top = bottom + p_height;
  float wall = max(x - 0.51, max(bottom - v, v - top));
  float roof = q.y - top - (1.1 - x) * p_depth;
  float lid = max(x - 0.55, max(lip - v, roof));
  float d = min(wall, lid);
  float face = (v - bottom) / p_height;
  vec3 paint = mix(c0, c1, 0.13 + 0.74 * side);
  paint *= 0.64 + 0.26 * clamp(face, 0.0, 1.0);
  float inset = max(abs(x - 0.255) - 0.19, (abs(face - 0.4) - 0.28) * p_height);
  paint *= 1.0 - 0.38 * fillw(inset, 0.22);
  float rail = max(abs(x - 0.40) - 0.035, max(bottom - v, v - top));
  paint = mix(paint, mix(c0, c2, 0.24), fillw(rail, 0.07));
  paint = mix(paint, mix(c0, c1, 0.14 + side * 0.5), step(lip, v));
  paint = mix(paint, mix(c0, c2, 0.58), step(top, v));
  float seam = min(abs(v - lip), x + max(v - top, 0.0));
  paint *= 1.0 - 0.61 * stroke(seam, 0.028);
  float rim = min(abs(v - top), abs(roof));
  paint = mix(paint, c2, 0.94 * stroke(rim, 0.024));
  float insetTop = max(top - v, roof) + 0.085;
  paint = mix(paint, c0, 0.72 * stroke(insetTop, 0.026));
  float clasp = x + abs(q.y - lip) * 0.84;
  paint = mix(paint, 0.38 * c1, fillw(clasp - 0.132, 0.12));
  paint = mix(paint, c2, fillw(clasp - 0.083, 0.08));
  return vec4(inked(paint, d), fillw(d, 0.52));
}`,
});

export const caseOrbit = defineShape({
  name: 'case-orbit',
  about: 'Near and far arcs of an inclined orbit with running highlights.',
  params: { nearArc: 1, tilt: 0.27, band: 0.052, phase: 0, count: 3, bob: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - p_bob - 0.145 * uv.x);
  vec2 circle = vec2(q.x, q.y / p_tilt);
  float rad = max(length(circle), 0.0001);
  vec2 n = circle / rad;
  float slope = length(vec2(n.x, n.y / p_tilt));
  float d = abs(rad - 0.82) / mix(1.0 / sqrt(p_tilt), slope, 0.63);
  float angle = atan(circle.y, circle.x + 0.00001);
  float wave = 0.5 + 0.5 * cos((angle + p_phase) * p_count);
  float hot = pow(wave, 8.0);
  float band = p_band * (0.93 + 0.13 * hot);
  float line = stroke(d, band);
  float shine = stroke(d, band * 0.30);
  vec3 paint = mix(c0, c1, 0.24 + 0.52 * wave);
  paint = mix(paint, c2, shine * (0.28 + 0.72 * hot));
  float aura = halo(d, 2.1 * band) * EDGE * (0.24 + 0.36 * hot);
  float front = 1.0 - step(0.0, q.y);
  return vec4(paint, max(line, aura) * mix(1.0 - front, front, p_nearArc));
}`,
});
