import { defineShape } from '../core/define.ts';

// The wet skin samples the same relief as the dry face, even if the host hides the face.
export const rainOnBrick = defineShape({
  name: 'rain-on-brick',
  about: 'Staggered masonry or creased canvas, with a second pass for capillary stains and their moving beads.',
  params: { reveal: 1, courses: 8, relief: 1, lanes: 0, breadth: 1, soak: 1, flow: 1, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = vec2(0.95, 0.80);
  vec2 q = uv / a;
  vec2 st = q * vec2(0.5, -0.5) + 0.5;
  float grain = hash21(floor(uv * 95.0) + PLAY);
  float tooth = vnoise(uv * 24.0 + PLAY * 9.0);
  float edge = max(abs(uv.x) - a.x, abs(uv.y) - a.y) + (tooth - 0.5) * 0.013;
  float face = fillw(edge, 0.045) * fillw(1.68 * (1.0 - p_reveal) - 0.84 - 1.6 * (st.y - 0.5), 0.035);
  float row = st.y * p_courses;
  vec2 bond = vec2(st.x * p_courses * 0.49 + 0.5 * mod(floor(row), 2.0) + 0.27, row);
  vec2 cell = (fract(bond) - 0.5) * vec2(2.42, 1.0);
  float fired = hash21(floor(bond) + PLAY * 12.0);
  vec2 corner = abs(cell) - vec2(1.065, 0.366);
  float d = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - 0.081 + (tooth - 0.5) * 0.06;
  float brick = fillw(d * 1.6 / p_courses, 0.037);
  float bevel = smoothstep(-0.14, -0.03, d) * (-cell.y - cell.x * 0.22);
  vec3 clay = mix(c0, c1, 0.12 + fired * 0.55) * (0.78 + 0.4 * bevel + 0.19 * tooth);
  vec3 mortar = mix(c2, c1, 0.28) * (0.54 + 0.20 * tooth);
  vec3 base = mix(mortar, clay, brick);
  if (p_relief < 1.0) {
    float sag = sin(st.x * 9.425) * sin(st.x * 9.425);
    float fold = st.x * 28.0 + 1.8 * sin(st.y * 3.1 + q.x * 3.0) + sag * st.y;
    float crease = sin(fold) * 0.17 + sin(fold * 2.0 + st.y) * 0.09;
    float seam = abs(st.y - 0.075 - 0.032 * sag);
    vec3 cloth = mix(c0, c1, 0.48 + crease + 0.16 * sin(st.y * 4.0 + q.x));
    cloth *= 0.86 + crease - 0.35 * fillw(seam - 0.009, 0.02);
    vec2 eye = vec2((fract(st.x * 5.0) - 0.5) * 0.238, st.y - 0.044);
    cloth = mix(cloth, c2 * 0.78, stroke(length(eye) - 0.016, 0.008));
    base = mix(cloth, base, p_relief);
  }
  base *= 0.90 + grain * 0.14 + tooth * 0.06;
  if (p_lanes < 0.5) { return vec4(inked(base, edge * 3.0), face); }

  // At a joint the advancing stain fans sideways; the thin vein wanders through it.
  float y = p_flow < 0.0 ? 1.0 - st.y : st.y;
  float joint = 1.0 - smoothstep(0.02, 0.22, abs(fract(row + 0.5) - 0.5));
  float x = st.x - p_drift * y * (1.0 - y);
  float lane = x * p_lanes;
  float id = floor(lane);
  float r = hash21(vec2(id, PLAY * 14.0));
  float h = hash21(vec2(PLAY * 17.0, id + 3.0));
  float turn = vnoise(vec2(y * 11.0, id + PLAY * 24.0)) - 0.5;
  float divert = (vnoise(vec2(id * 2.0, row + PLAY)) - 0.5) * joint * p_relief;
  float dx = fract(lane) - 0.5 - (r - 0.5) * 0.26 - 0.32 * turn - 0.24 * divert;
  float t = fract(h + T * abs(p_flow) * (1.0 + step(0.6, r)) * 0.25);
  float head = 1.75 * t * (0.65 + 0.35 * t);
  float age = head - y;
  float trail = max(0.0, 1.0 - max(age, 0.0) / (0.59 + h * 0.16));
  float spread = (0.125 + r * 0.155 + 0.11 * joint * p_relief + tooth * 0.06) * p_breadth;
  float width = min(0.35, spread * sqrt(trail));
  float stain = max((abs(dx) - width) * 1.9 / p_lanes, -age * 1.6 - 0.009);
  float bead = length(vec2(dx * 1.9 / p_lanes, age * 1.12)) - (0.021 + 0.013 * r) * p_breadth;
  float wet = fillw(min(stain, bead), 0.036) * smoothstep(0.0, 0.09, trail);
  float vein = fillw((abs(dx) - width * 0.38) * 1.9 / p_lanes, 0.02);
  vec3 damp = mix(base, c1, 0.19) * (1.0 - p_soak * (0.43 + 0.21 * vein));
  float shine = fillw(abs(dx + 0.035) * 1.9 / p_lanes - 0.005, 0.012) * smoothstep(0.54, 0.81, tooth) * trail;
  float pearl = fillw(bead + 0.01, 0.014) * 0.83;
  return vec4(mix(damp, c2, max(shine, pearl)), wet * face);
}`,
});
