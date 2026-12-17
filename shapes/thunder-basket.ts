import { defineShape } from '../core/define.ts';

export const willowBasket = defineShape({
  name: 'willow-basket',
  about: 'A flared basket with curved willow courses, a bound edge and a swinging hoop.',
  params: { courses: 5, hoop: 0.78, flex: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y + 0.03;
  vec2 arch = vec2((uv.x - p_flex * max(y, 0.0)) / 0.68, y / p_hoop);
  float handle = max(abs(length(arch) - 1.0) * 0.68 - 0.077, -y - 0.08);
  float cane = smoothstep(0.0, 0.35, cos(atan(arch.y, arch.x + 0.0001) * 40.0));
  vec3 loopColor = mix(c1, c0, 0.28 + 0.52 * cane);
  loopColor *= 0.65 + 0.35 * smoothstep(0.93, 1.04, length(arch));

  // Curve each course down at the front. Alternate which strip passes on top.
  float v = clamp((y + 0.82 - 0.16 * x * x) / 0.70, 0.0, 1.0);
  float halfSpan = 0.61 + 0.22 * v;
  float wall = x - halfSpan;
  float base = -0.82 - y + 0.16 * x * x;
  float bowl = min(max(wall, base) + 0.085, 0.0) + length(max(vec2(wall, base) + 0.085, 0.0)) - 0.085;
  bowl = max(bowl, y + 0.12 - 0.16 * x * x);
  float col = uv.x / halfSpan * 5.5 + 0.5;
  float row = v * p_courses;
  float crossOver = mod(floor(col) + floor(row), 2.0);
  float longAxis = mix(fract(col), fract(row), crossOver);
  float shortAxis = mix(fract(row), fract(col), crossOver);
  float reed = smoothstep(0.0, 0.22, min(shortAxis, 1.0 - shortAxis));
  float bow = 1.0 - abs(2.0 * longAxis - 1.0);
  vec3 weave = mix(c1, mix(c0, c2, 0.62 * crossOver), reed * (0.68 + 0.32 * bow));
  weave *= 0.69 + 0.31 * v - 0.26 * x * x;

  float lip = (length(vec2(uv.x, y * 5.0)) - 0.82) * 0.2;
  float edge = abs(y + 0.16 - 0.22 * x * x) - 0.075;
  edge = max(edge, x - 0.89);
  float binding = sin(uv.x * 52.0 + y * 16.0);
  vec3 braid = mix(c2, c0, 0.56 * smoothstep(-0.4, 0.4, binding));
  float pin = length(vec2(x - 0.68, y + 0.07)) - 0.095;
  float rim = min(edge, pin);

  vec3 rgb = mix(loopColor, weave, fillw(bowl, 0.28));
  rgb = mix(rgb, c1 * 0.47, fillw(lip, 0.21));
  rgb = mix(rgb, braid, fillw(edge, 0.13));
  rgb = mix(rgb, mix(c2, c1, smoothstep(-0.04, -0.02, pin)), fillw(pin, 0.13));
  float d = min(min(bowl, handle), min(lip, rim));
  return vec4(inked(rgb, d), fillw(d, 0.32));
}`,
});

export const thunderFork = defineShape({
  name: 'basket-thunder-fork',
  about: 'A broad lightning zigzag with a bright facet and a pointed tip.',
  params: { side: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float axis = p_side * uv.x - 0.85 * uv.y;
  float upper = max(max(-axis - 0.72, axis + 0.03), max(uv.y - 0.85, -uv.y - 0.13));
  float lower = max(max(-axis + 0.33 - (uv.y + 0.91) * 0.51, axis - 0.33 - 0.26 * (uv.y + 0.91)), max(uv.y - 0.13, -0.91 - uv.y));
  float d = min(upper, lower);
  vec3 body = mix(c0, c1, smoothstep(-0.22, -0.05, d));
  return vec4(inked(body, d), fillw(d, 0.42));
}`,
});
