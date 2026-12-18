import { defineShape } from '../core/index.ts';

// Running bond with staggered ends. The projection uses the same joints as the wall.
const masonry = `
vec3 brickFace(vec2 v) {
  float h = 1.68 / p_courses;
  vec2 tile = vec2(h * 2.12, h);
  float shift = 0.5 * mod(p_courses, 2.0);
  float row = floor(v.y / h + shift);
  float odd = mod(row, 2.0);
  vec2 cell = floor(v / tile + vec2(0.5 * odd, shift));
  vec2 center = (cell + vec2(0.5 - 0.5 * odd, 0.5 - shift)) * tile;
  float tint = hash21(cell + 7.0 * PLAY);
  vec2 q = v - center;
  float limit = 0.905 - 0.085 * odd - 0.04 * abs(row) / p_courses;
  float l = max(-limit, center.x - 0.5 * tile.x);
  float r = min(limit, center.x + 0.5 * tile.x);
  q.x = v.x - 0.5 * (l + r);
  vec2 halfBrick = vec2(0.5 * (r - l), h * 0.5);
  float bevel = 0.012 + tint * 0.009;
  vec2 lip = abs(q) - halfBrick + p_joint + bevel;
  float d = length(max(lip, 0.0)) + min(max(lip.x, lip.y), 0.0) - bevel;
  d = max(d, abs(v.y) - 0.84 + p_joint);
  if (r - l < 0.065) d = 1.0;
  return vec3(d, tint, q.y / h);
}`;

export const brickBond = defineShape({
  name: 'glass-pipe-brick-bond',
  about: 'A staggered swatch of fired brick with worn lips and flecked faces.',
  params: { courses: 7, joint: 0.009, beam: 0 },
  glsl: `${masonry}
vec4 shape(vec2 uv) {
  vec3 b = brickFace(uv);
  float grain = vnoise(uv * vec2(42.0, 85.0) + PLAY * 5.0);
  float grit = smoothstep(0.72, 0.93, grain);
  float key = 1.0 - smoothstep(0.1, 0.88, abs(uv.x + 0.34 * uv.y - p_beam));
  vec3 clay = mix(c0, c1, 0.18 + 0.52 * b.y + 0.12 * grain);
  clay = mix(clay, c2, 0.39 * key + 0.16 * grit);
  float rim = smoothstep(-0.034, -0.008, b.x);
  clay *= (0.54 + 0.27 * key + 0.12 * b.z - 0.18 * grit);
  clay *= 1.0 + rim * (b.z > 0.24 ? 0.3 : -0.36);
  return vec4(inked(clay, b.x * 3.4), fillw(b.x, 0.13));
}`,
});

// A quarter circle tangent to both straight runs. z measures the distance
// inwards from the nearest open end so the two rolled lips stay in register.
const elbow = `
vec3 conduit(vec2 v) {
  vec2 q = v - vec2(-0.20, 0.015);
  vec2 corner = min(q, vec2(0.0));
  float side = length(corner) - 0.315;
  float along = q.y > q.x ? 0.715 - q.y : 0.69 - q.x;
  float flare = 1.0 - smoothstep(0.025, 0.09, along);
  float radius = p_bore * (1.0 + 0.21 * flare);
  float endD = length(vec2(side, min(0.0, along) * 2.8)) - radius;
  return vec3(endD, side / radius, along);
}`;

export const castElbow = defineShape({
  name: 'glass-pipe-cast',
  about: 'The two dark edges of a projected tube straddle a wavering line of focused light.',
  params: { courses: 7, joint: 0.009, bore: 0.112, dx: 0.26, dy: 0.18, focus: 0.2, drift: 0 },
  glsl: `${masonry}${elbow}
vec4 shape(vec2 uv) {
  vec3 b = brickFace(uv);
  float recess = smoothstep(-0.04, 0.0, b.x);
  vec2 v = uv - vec2(p_dx, -p_dy) * (1.0 + 0.065 * recess);
  vec3 tube = conduit(v);
  float edge = abs(tube.y);
  float fold = 0.13 * sin((v.x - v.y) * 6.0 + p_drift) + 0.06 * (b.y - 0.5);
  float ray = abs(tube.y - fold) * p_bore;
  float line = fillw(ray - p_focus * p_bore, 0.095);
  float endRing = stroke(length(vec2(tube.y, tube.z * 2.8 / p_bore)) - 0.85, 0.30);
  float shade = smoothstep(0.10, 0.82, edge);
  vec3 col = mix(c0 * 0.42, c1, 0.15 * (1.0 - shade));
  col = mix(col, c2 * (1.25 - p_focus), line * (1.0 - endRing) * (0.9 - 0.5 * recess));
  float coverage = max(line, max(endRing, 0.68 + 0.32 * shade));
  if (EDGE < 0.2) coverage = max(line, max(endRing, step(0.22, edge)));
  return vec4(col, fillw(tube.x, 0.33) * fillw(b.x, 0.12) * coverage);
}`,
});

export const blownElbow = defineShape({
  name: 'glass-pipe-elbow',
  about: 'Bent hollow glass with transparent walls, rolled elliptical mouths and sliding reflections.',
  params: { bore: 0.112, glint: 0.0, silver: 0.16 },
  glsl: `${elbow}
vec4 shape(vec2 uv) {
  vec3 tube = conduit(uv);
  float side = tube.y;
  float edge = abs(side);
  float mouth = length(vec2(side, tube.z * 2.8 / (1.21 * p_bore)));
  float ring = fillw((mouth - 0.99) * p_bore, 0.065);
  float hole = fillw((mouth - 0.68) * p_bore, 0.04);
  float lip = stroke(tube.z - 0.068, 0.015);
  float travel = uv.x - uv.y;
  float flare = 1.0 - smoothstep(0.04, 0.24, abs(travel - p_glint));
  float stripe = fillw((abs(side - 0.62) - p_silver * (0.72 + flare)) * p_bore, 0.055);
  float reflect = fillw((abs(side + 0.69) - 0.06) * p_bore, 0.035);
  vec3 glass = mix(c1, c0, 0.35 + 0.5 * smoothstep(-0.8, 0.6, side));
  glass = mix(glass, c2, max(stripe, max(reflect * 0.78, lip * 0.9)));
  glass = mix(glass, mix(c0, c2, step(0.0, tube.z)), ring);
  glass = mix(glass, c1 * 0.34, hole);
  float shell = smoothstep(0.22, 0.86, edge);
  float alpha = max(max(ring, lip), max(stripe, reflect));
  alpha = max(alpha, EDGE < 0.2 ? step(0.46, edge) : 0.18 + shell * 0.8);
  return vec4(inked(glass, tube.x * 5.0), fillw(tube.x, 0.095) * alpha);
}`,
});
