import { defineShape } from '../core/define.ts';

export const blockRoom = defineShape({
  name: 'chamber-block-room',
  about: 'Coursed stone walls, a recessed round arch and a flagstone floor in one-point perspective.',
  params: { courses: 8, span: 0.24, grain: 1, lamp: 1, reach: 0.9, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float wall = min(0.68, ASPECT * 0.74);
  float depth = max(1.0, max(abs(q.x) / wall, -q.y / 0.36));
  vec2 b = q / depth;
  float side = step(wall - 0.0001, abs(b.x));
  float floorPlane = step(b.y, -0.3599);
  float course = p_courses / 1.25;
  vec2 stone = vec2(mix(b.x, sign(q.x) * (wall + 1.3 - 1.3 / depth), side), b.y + 0.36);
  stone = mix(stone, vec2(b.x, 1.5 - 1.5 / depth), floorPlane);
  stone *= vec2(0.48, 1.0) * course;
  stone.x += 0.48 * mod(floor(stone.y), 2.0) + 0.16 * hash21(vec2(floor(stone.y), p_grain));
  vec2 id = floor(stone) + p_grain;
  vec2 local = fract(stone);
  vec2 edge = min(local, 1.0 - local) * vec2(2.0, 1.0);
  float joint = min(min(edge.x, edge.y), (edge.x + edge.y - 0.065) * 0.72);
  float face = smoothstep(0.018, 0.057, joint);
  float lip = (1.0 - smoothstep(0.055, 0.115, joint)) * step(0.5, local.y) * step(edge.y, edge.x);
  float rock = hash21(id);
  float chips = vnoise(39.0 * b + id);
  float tone = (0.54 + 0.28 * rock + 0.18 * chips + lip * 0.4) * (0.22 + 0.78 * face);
  tone *= (1.0 - 0.37 * side) * (1.0 - 0.22 * floorPlane);
  vec3 stoneColor = mix(c1, c0, 0.12 + 0.56 * rock + 0.21 * floorPlane);
  stoneColor = mix(stoneColor, c2, (0.33 + 0.42 * p_tint) * side + 0.15 * lip);
  vec3 rgb = stoneColor * mix(tone, 0.32 + 0.68 * face * (0.77 + 0.23 * rock), p_tint);

  // The same distance measures the straight jambs and the curved crown.
  vec2 arch = vec2(abs(q.x), max(0.0, q.y - 0.055));
  float dist = length(arch) - p_span;
  float seat = max(-q.y - 0.36, dist);
  float angle = atan(arch.y, max(arch.x, 0.0001));
  float key = smoothstep(1.43, 1.47, angle);
  float band = max(-q.y - 0.36, max(-dist, dist - 0.132 - 0.042 * key));
  float segment = q.y > 0.055 ? angle * 3.50141 : (q.y - 0.055) * 7.23;
  float seam = abs(fract(segment) - 0.5);
  float wedge = smoothstep(0.015, 0.06, 0.5 - seam) * smoothstep(0.0, 0.012, -band);
  float cut = 1.0 - smoothstep(0.005, 0.034, dist);
  vec3 trim = mix(c0, c2, 0.28 + 0.28 * hash21(vec2(floor(segment), p_grain)));
  rgb = mix(rgb, trim * (0.17 + wedge * (0.57 + 0.4 * cut)), fillw(band, 0.1));
  rgb = mix(rgb, c1 * (0.08 + 0.26 * cut), fillw(seat, 0.15));
  float falloff = length(q * vec2(1.0, 0.86)) / p_reach;
  float illumination = 0.17 + p_lamp * (0.84 - 0.58 * smoothstep(0.22, 1.15, falloff));
  rgb *= mix(illumination, 0.68 + 0.32 * illumination, p_tint);
  return vec4(rgb, 1.0);
}`,
});

export const thresholdLight = defineShape({
  name: 'chamber-threshold-light',
  about: 'A glowing arched opening with a spreading reflection over the paving.',
  params: { span: 0.24, lamp: 1, spread: 0.48, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float z = max(0.0, -q.y - 0.36);
  float x = abs(q.x - z * p_drift);
  float r = length(vec2(x, max(0.0, q.y - 0.055)));
  float opening = r - p_span * 0.92 - z * p_spread;
  float pool = smoothstep(0.0, 0.13, z);
  float penumbra = 0.012 + 0.16 * z;
  float body = 1.0 - smoothstep(-penumbra, penumbra, opening);
  float light = body * (1.0 - 0.36 * pool) * (1.0 - smoothstep(0.07, 0.72, z));
  float spill = halo(max(0.0, opening), 0.28) * (1.0 - smoothstep(0.0, 0.68, z));
  vec3 beam = mix(c0, c1, smoothstep(-0.34, 0.37, q.y));
  beam = mix(beam, c2, 0.58 * (1.0 - smoothstep(0.0, 0.24, abs(q.y + 0.32))));
  return vec4(beam * (0.52 + 0.48 * p_lamp), min(1.0, light + 0.22 * spill) * p_lamp);
}`,
});

export const chamberShade = defineShape({
  name: 'chamber-shade',
  about: 'A pool of visibility that recedes from the corners towards the last light.',
  params: { reach: 0.9, softness: 0.6, drift: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_drift, -0.09);
  float d = length(q * vec2(1.04, 0.95));
  float shade = smoothstep(p_reach * (1.0 - p_softness), p_reach + 0.19, d);
  float value = mix(0.16 - 0.13 * shade, 0.69 - 0.34 * shade, p_tint);
  return vec4(mix(c0, c1, 0.78 - 0.5 * shade) * value, shade);
}`,
});
