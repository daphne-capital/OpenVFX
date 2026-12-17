import { defineShape } from '../core/define.ts';

export const seamCloth = defineShape({
  name: 'seam-cloth',
  about: 'A swatch in perspective with interlaced yarn, pinked edges and a running seam.',
  params: { weave: 14, gather: 0 },
  glsl: `vec4 shape(vec2 uv) {
  uv *= 1.25;
  float tug = p_gather * exp(-7.0 * uv.x * uv.x);
  float y = uv.y - 0.15 * tug - 0.035 * sin(uv.x * 7.0 + PLAY * 3.0);
  float x = uv.x / (0.85 - 0.095 * y);
  float teeth = abs(fract(5.0 * y) - 0.5);
  float d = max((abs(x) - 0.99 + 0.095 * teeth) * 2.8, abs(y) - 0.77);
  vec2 loom = vec2(x, y * 0.31) * p_weave;
  vec2 yarn = abs(fract(loom) - 0.5);
  float over = mod(floor(loom.x) + floor(loom.y), 2.0);
  float relief = mix(yarn.x, yarn.y, over);
  float sheen = 0.23 * (1.0 - smoothstep(0.12, 0.49, relief));
  float crease = sin(15.0 * x + 0.9 * y) * (0.055 + 0.12 * tug);
  vec3 fabric = mix(c0, c1, 0.18 + sheen + crease + 0.1 * y);
  fabric *= 0.65 + 0.25 * smoothstep(-0.7, -0.5, y);
  float edge = abs(y + 0.51);
  fabric = mix(fabric, c2, (0.74 + 0.18 * sheen) * fillw(edge - 0.095, 0.08));
  vec2 stitch = vec2((fract(x * 5.5 + 0.5) - 0.5) * 0.56, y - 0.08);
  float dash = length(vec2(max(abs(stitch.x) - 0.105, 0.0), stitch.y));
  float side = smoothstep(0.28, 0.34, abs(x));
  fabric = mix(fabric, c2, side * fillw(dash - 0.077, 0.08));
  return vec4(inked(fabric, d), fillw(d, 0.24));
}`,
});

export const stitchBlade = defineShape({
  name: 'stitch-blade',
  about: 'A pointed, bevelled seam knife with a brass collar and a riveted grip.',
  params: { shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float point = clamp((x + 0.94) / 0.56, 0.0, 1.0);
  float belly = 0.41 - 0.84 * point * (2.0 - point);
  float metal = max(max(y - 0.42, belly - y), max(-x - 0.94, x - 0.22) * 3.0);
  float handle = length(vec2(max(abs(x - 0.55) - 0.22, 0.0) * 3.8, y)) - 0.66;
  float collar = max(abs(x - 0.21) * 3.8 - 0.19, abs(y) - 0.76);
  float d = min(metal, min(handle, collar));
  float polish = 1.0 - smoothstep(0.0, 0.12, abs(x - 0.12 * y - p_shine));
  vec3 steel = mix(c0, c1, 0.43 + 0.28 * y + 0.34 * polish);
  steel = mix(steel, c1, fillw(y - belly - 0.16, 0.1));
  float pin = length(vec2((x - 0.72) * 3.8, y));
  vec3 grip = c2 * (0.75 + 0.22 * y - 0.11 * cos(53.0 * x));
  grip = mix(grip, c1, fillw(pin - 0.19, 0.15));
  vec3 rgb = mix(steel, grip, fillw(handle, 0.15));
  rgb = mix(rgb, mix(c0, c1, 0.53 + 0.39 * y), fillw(collar, 0.16));
  return vec4(inked(rgb, d), fillw(d, 0.22));
}`,
});
