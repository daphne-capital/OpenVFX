import { defineShape } from '../core/define.ts';

// All four shapes use lane coordinates. The painted strip spans -1..1 on both axes;
// the margin outside it holds the two projecting ends of the scanning light.
export const laneWash = defineShape({
  name: 'lane-wash',
  about: 'A chamfered lane with a new colour spreading out behind a crossing light.',
  params: { front: 0, calm: 0, progress: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.24, 1.9);
  vec2 b = abs(q);
  float d = max(max(b.x - 1.0, b.y - 0.86), b.x + 0.24*b.y - 1.145);
  float wet = mix(smoothstep(-0.035, 0.035, p_front - q.x), p_progress, p_calm);
  float sheen = 1.0 - smoothstep(0.0, 0.55, abs(p_front - q.x));
  vec3 paint = mix(c0, c1, wet);
  paint = mix(paint, c2, 0.16 * sheen + 0.11 * b.y);
  paint *= 0.58 + 0.18 * wet + 0.16 * b.y;
  return vec4(inked(paint, d * 3.0), fillw(d, 0.15));
}`,
});

export const laneRails = defineShape({
  name: 'lane-sweep-rails',
  about: 'Two guide rails with paired outboard reflectors that catch the moving light.',
  params: { front: 0, count: 5, rail: 0.1, calm: 0, progress: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.24, 1.9);
  vec2 b = abs(q);
  float rail = max(b.x - 1.0, abs(b.y - 0.96) - p_rail);
  float cell = abs(fract((q.x + 1.0) * p_count * 0.5) - 0.5);
  float studs = max(max((cell - 0.24) / p_count * 2.0, abs(b.y - 1.2) - p_rail * 0.76), b.x - 1.0);
  float d = min(rail, studs);
  float wet = mix(smoothstep(-0.025, 0.025, p_front - q.x), p_progress, p_calm);
  vec3 rgb = mix(c0, c1, wet);
  float glint = 1.0 - smoothstep(0.0, 0.23, abs(q.x - p_front));
  rgb = mix(rgb, c2, max(glint, studs < rail ? 0.42 : 0.0));
  return vec4(rgb, max(fillw(d, 0.045), 0.35 * EDGE * halo(max(d, 0.0), 0.09)));
}`,
});

export const laneArrows = defineShape({
  name: 'lane-sweep-arrows',
  about: 'Inset direction chevrons lighting up one by one as the line passes.',
  params: { front: 0, count: 5, calm: 0, progress: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.24, 1.9);
  float cell = fract((q.x + 1.0) * p_count * 0.5) - 0.5;
  float d = abs(cell + abs(q.y) * 0.56 - 0.13) - (0.09 + 0.006 * p_count);
  d = max(max(d, abs(q.y) - 0.52), (abs(q.x) - 0.985) * p_count);
  float wet = mix(smoothstep(-0.04, 0.04, p_front - q.x), p_progress, p_calm);
  vec3 rgb = mix(c0, c1, wet);
  rgb = mix(rgb, c2, 0.64 * (1.0 - smoothstep(0.0, 0.3, abs(p_front - q.x))));
  return vec4(rgb, fillw(d, 0.12));
}`,
});

export const laneCrossbar = defineShape({
  name: 'lane-sweep-crossbar',
  about: 'A luminous transverse stripe with diamond contacts and a soft wake.',
  params: { front: 0, width: 0.045, reach: 1.32, wake: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.24, 1.9);
  float x = q.x - p_front;
  float y = abs(q.y);
  float tip = abs(x) + 0.46 * abs(y - p_reach) - 1.9 * p_width;
  float d = min(tip, max(abs(x) - p_width, (y - p_reach) * 0.32));
  float z = min(abs(x), tip + 1.45 * p_width);
  vec3 rgb = mix(c2, c1, smoothstep(0.18, 0.86, z / p_width));
  float spread = mix(p_wake, 0.085, smoothstep(-0.02, 0.03, x));
  // The wake builds over the painted surface, with just a short spill beyond the lane ends.
  float spill = 1.0 - smoothstep(1.015, 1.21, abs(q.x));
  float bloom = halo(max(d, 0.0), spread) * spill * (1.0 - smoothstep(p_reach + 0.1, 1.87, y));
  float body = fillw(d, 0.035);
  return vec4(mix(c0, rgb, body), max(body, EDGE * 0.94 * bloom));
}`,
});
