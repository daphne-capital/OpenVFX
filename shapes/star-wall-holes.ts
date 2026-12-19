import { defineShape } from '../core/define.ts';

export const starMasonry = defineShape({
  name: 'star-masonry',
  about: 'A staggered patch of bevelled masonry revealed in courses from the middle.',
  params: { reveal: 1, grain: 0.5, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = uv * vec2(3.35, 3.4) + vec2(0.5);
  float row = floor(grid.y);
  grid.x += 0.5 * mod(row, 2.0);
  vec2 cell = floor(grid);
  vec2 q = fract(grid) - 0.5;
  vec2 center = uv - q / vec2(3.35, 3.4);
  float key = hash21(cell + p_grain * 7.0);
  float growth = clamp(p_reveal * 2.4 - length(center * vec2(1.0, 1.24)) * 1.55, 0.0, 1.0);
  vec2 box = abs(q) - vec2(0.477, 0.467) * growth + 0.045;
  float d = (length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.045) / 3.2;
  float edge = smoothstep(-0.024, -0.009, d);
  float top = smoothstep(0.18, 0.44, q.y - q.x * 0.22);
  float stone = 0.26 + 0.14 * key + 0.055 * vnoise(uv * 24.0 + p_grain);
  vec3 course = mix(c0, c1, 0.14 + 0.17 * key);
  float fleck = smoothstep(0.075, 0.34, q.y - 0.12 * q.x) * 0.68 + 0.16 * key;
  vec3 face = mix(course, c2, fleck) * mix(stone, 0.84 + 0.14 * key, p_tint);
  vec3 bevel = mix(c0 * 0.27, c2 * 0.84, top);
  float margin = max(abs(center.x) - 0.86, abs(center.y) - 0.65);
  vec3 brick = inked(mix(face, bevel, edge), d * 4.0);
  float joint = max(abs(q.x), abs(q.y)) - 0.54 * growth;
  vec3 surface = mix(c0 * 0.09, brick, fillw(d, 0.08));
  return vec4(surface, fillw(max(joint / 3.2, margin), 0.06) * step(0.02, growth));
}`,
});

export const starOpening = defineShape({
  name: 'star-opening',
  about: 'Five straight-sided points cut into a deep jamb, lit from behind.',
  params: { waist: 0.44, depth: 0.1, shine: 1 },
  glsl: `float starEdge(vec2 p) {
  float a = abs(mod(atan(p.x, p.y + 0.00001) + 0.62831853, 1.25663706) - 0.62831853);
  vec2 q = length(p) * vec2(sin(a), cos(a)) - vec2(0.0, 0.76);
  vec2 side = 0.76 * (p_waist * vec2(0.58778525, 0.80901699) - vec2(0.0, 1.0));
  vec2 nearest = q - side * clamp(dot(q, side) / dot(side, side), 0.0, 1.0);
  return length(nearest) * sign(side.x * q.y - side.y * q.x);
}
vec4 shape(vec2 uv) {
  float mouth = starEdge(uv);
  float back = starEdge(uv + vec2(0.54, 0.85) * p_depth);
  float d = max(mouth + 0.043, back);
  float slope = smoothstep(-0.065, 0.075, mouth - back);
  vec3 jamb = mix(c1 * 0.095, c0 * 0.68, slope);
  vec3 source = mix(c0, c2, smoothstep(0.0, 0.12, -d) * p_shine);
  vec3 body = mix(jamb, source, fillw(d, 0.08));
  float rim = mouth - 0.062;
  float spill = EDGE * 0.56 * p_shine * halo(max(rim, 0.0), 0.14);
  vec3 lip = mix(c1 * 0.1, c0, smoothstep(-0.03, 0.06, mouth - back));
  vec3 rgb = mix(lip, body, fillw(mouth, 0.1));
  return vec4(inked(mix(rgb, c0, smoothstep(0.0, 0.065, rim)), rim * 1.8), max(fillw(rim, 0.18), spill));
}`,
});
