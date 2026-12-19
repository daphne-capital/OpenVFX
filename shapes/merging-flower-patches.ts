import { defineShape } from '../core/define.ts';

// Fold each sector onto one petal. The open corolla has a small cleft at each tip.
export const patchFlower = defineShape({
  name: 'patch-flower',
  about: 'A cupped wildflower with paired petal lips, pale nectar guides and a button of pollen.',
  params: { petals: 5, open: 1, count: 1, orbit: 0, bloom: 1, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // One angular cell per satellite: the whole outer whorl costs one quad.
  float sector = 6.2831853 / p_count;
  float az = atan(uv.y, uv.x + 0.00001);
  float local = mod(az + 0.5 * sector, sector) - 0.5 * sector;
  vec2 cell = length(uv) * vec2(cos(local), sin(local)) - vec2(p_orbit, 0.0);
  vec2 point = cell / max(p_bloom, 0.001);
  float r = length(point);
  float stepAngle = 6.2831853 / p_petals;
  float a = mod(atan(point.y, point.x + 0.00001) + p_turn + stepAngle * 0.5, stepAngle) - stepAngle * 0.5;
  vec2 q = vec2(cos(a), sin(a)) * r;
  float w = (0.25 + 0.09 * p_open) * 5.0 / p_petals;
  float x = q.x - 0.47;
  float y = abs(q.y) / w;
  float tip = 0.055 * p_open * (1.0 - smoothstep(0.0, 0.34, y));
  float d = (length(vec2((x + tip) / 0.435, y / (0.78 + 0.46 * q.x))) - 1.0) * w;
  d = min(d, r - 0.31);
  float shade = smoothstep(0.22, 0.78, q.x) * (0.74 + 0.22 * smoothstep(-w, w, q.y));
  vec3 col = mix(c1, c0, shade);
  float guide = length(vec2((q.x - 0.285) * 0.42, q.y)) - 0.068;
  col = mix(col, c2, 0.83 * fillw(guide, 0.15));
  col = mix(col, c1, fillw(r - 0.28, 0.25));
  col = mix(col, c2, fillw(r - max(0.204, PIXEL * 0.65), 0.18));
  col *= 0.68 + 0.32 * smoothstep(0.0, 0.095, -d);
  return vec4(inked(col, d), fillw(d, 0.42));
}`,
});

export const patchLeaves = defineShape({
  name: 'patch-leaves',
  about: 'A wheel of pointed leaves split into a lit and a shaded face along each midrib.',
  params: { breadth: 0.22, growth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv) / max(0.001, p_growth);
  float a = mod(atan(uv.y, uv.x + 0.00001) + 0.523599, 1.047198) - 0.523599;
  vec2 q = vec2(cos(a), sin(a)) * r * 1.16;
  float halfLeaf = p_breadth * max(0.0, 1.0 - pow(abs(q.x - 0.46) / 0.48, 2.0));
  float d = max(abs(q.y) - halfLeaf, q.x - 0.94);
  vec3 col = mix(c0, c1, 0.48 * smoothstep(-0.018, 0.018, q.y) + 0.22 * r);
  col = mix(col, c2, 0.34 * fillw(abs(q.y) - 0.017, 0.05));
  return vec4(inked(col, d), fillw(d, 0.26));
}`,
});
