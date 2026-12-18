import { defineShape } from '../core/define.ts';

export const courtBoards = defineShape({
  name: 'court-stretch-boards',
  about: 'Staggered ends of varnished boards with a painted key and free throw arc.',
  params: { rows: 9, stripe: 0.03, sun: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Project the floor before laying out its boards and line paint.
  vec2 q = vec2(uv.x / (1.0 - 0.13 * uv.y), uv.y);
  float row = (q.y * 0.5 + 0.5) * p_rows;
  float plank = floor(row);
  float rnd = hash21(vec2(plank, p_grain));
  float x = q.x + 0.32 * rnd;
  float joint = abs(fract(x * 1.75) - 0.5);
  float rim = 0.83 - 0.105 * rnd;
  float d = max(abs(q.x) - rim, abs(q.y) - 0.91);
  float cut = min((0.5 - abs(fract(row) - 0.5)) * 2.0 / p_rows, joint * 0.57);
  float seam = stroke(cut, 0.018);
  float light = 0.5 + 0.5 * cos(3.1 * (q.x + 0.63 * p_sun));
  vec3 wood = mix(c1, c0, 0.33 + 0.23 * rnd + 0.22 * light);
  vec2 lane = vec2(q.x - 0.13, q.y * 0.49);
  float arc = length(lane) - 0.32;
  float box = max(lane.x, abs(lane.y) - 0.32);
  wood = mix(wood, c1, 0.53 * fillw(box, 0.25));
  wood *= (0.62 + 0.17 * light) * (1.0 - 0.3 * seam);
  float paint = min(abs(box), max(abs(arc), -lane.x));
  float tick = max(abs(abs(lane.y) - 0.36) - 0.035, abs(fract((q.x + 0.01) * 5.0) - 0.5) * 0.2);
  paint = min(paint, max(tick, lane.x));
  vec3 col = mix(wood, c2, stroke(paint, p_stripe));
  return vec4(inked(col, d), fillw(d, 0.12));
}`,
});

export const courtCast = defineShape({
  name: 'court-stretch-cast',
  about: 'An oblique elliptical cast with a sharp heel and a diffused far edge.',
  params: { blur: 0.15, shade: 0.22, flat: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 projected = uv * 1.25;
  float farEnd = clamp(0.5 + 0.5 * projected.x, 0.0, 1.0);
  float r = length(projected);
  float soft = (0.03 + farEnd * p_blur) * (1.0 - p_flat);
  float d = r - (0.94 - 0.65 * soft);
  float a = mix(fillw(d, 0.25), 1.0 - smoothstep(-soft, soft + 0.001, d), 1.0 - p_flat);
  vec3 shade = mix(c0, c1, 0.24 * farEnd + 0.08 * r);
  shade = mix(shade, c2, 0.13 * farEnd * farEnd);
  return vec4(inked(shade * mix(p_shade, 0.78, p_tint), d), a * (1.0 - (1.0 - p_flat) * 0.18 * farEnd));
}`,
});

export const courtBasketball = defineShape({
  name: 'court-stretch-basketball',
  about: 'Curved inset channels on a basketball under a descending side light.',
  params: { tilt: 0, sun: 0, flat: 0, channel: 0.045 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.93;
  float d = length(uv) - 0.93;
  float z = sqrt(max(0.0, 1.0 - dot(q, q)));
  vec2 v = rot2(p_tilt) * q;
  float lat = abs(v.y - 0.19 * z);
  float lon = abs(v.x + 0.23 * z);
  float sides = abs(abs(v.x + 0.08 * z) - (0.42 + 0.38 * z));
  float groove = min(min(lat, lon), sides);
  vec3 n = vec3(q, z);
  vec3 l = normalize(vec3(-0.37 - 0.55 * p_sun, 0.94 - 0.63 * p_sun, 0.56));
  float lit = dot(n, l);
  float tone = mix(smoothstep(-0.45, 0.85, lit), 0.25 + 0.65 * step(0.17, lit), p_flat);
  vec3 col = mix(c1 * 0.62, c0, tone);
  col = mix(col, c2, 0.67 * smoothstep(0.68, 1.0, lit) + 0.25 * smoothstep(0.77, 0.96, -lit));
  float edge = fillw(groove - 1.35 * p_channel, 0.06);
  col = mix(col, c2, 0.27 * edge);
  float line = min(groove - p_channel, -d - 0.046);
  col = mix(col, c1 * 0.14, fillw(line, 0.045));
  return vec4(inked(col, d), fillw(d, 0.23));
}`,
});
