import { defineShape } from '../core/define.ts';

// The same fracture coordinate runs down the shaft and around the hoop. Offset
// it by a cell field so adjacent flakes separate before the edge reaches them.
export const brittleCharm = defineShape({
  name: 'brittle-charm',
  about: 'A star wand or a chased hoop with a granular edge eating through its enamel.',
  params: { front: 0, hoop: 0, gauge: 1, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(dot(uv, vec2(0.8, 0.6)), dot(uv, vec2(-0.6, 0.8)));
  float x = q.x;
  float y = q.y / p_gauge;
  float grip = 1.0 - smoothstep(-0.47, -0.42, x);
  float band = min(abs(x + 0.46), min(abs(x + 0.80), abs(x - 0.49)));
  float width = 0.042 - 0.013*x + 0.027*grip;
  float shaft = max(abs(y) - width, abs(x + 0.13) - 0.71);
  float ferrule = max(abs(y) - 0.093, band - 0.027);
  float cap = length(vec2(x + 0.84, y)) - 0.078;
  vec2 gem = q - vec2(0.67, 0.0);
  float sector = abs(fract(atan(gem.y, gem.x) * 0.7957747 + 0.5) - 0.5) * 1.256637;
  vec2 facet = vec2(cos(sector), sin(sector)) * length(gem);
  float star = max(dot(facet, vec2(0.458, 0.889)) - 0.116, length(gem) - 0.251);
  float d = min(min(shaft, ferrule), min(cap, star));
  float s = (0.92 - x) / 1.84;
  float wrap = step(0.54, fract(11.0*x + y*3.5)) * grip;
  vec3 body = mix(c1, c0, smoothstep(-0.035, 0.015, y));
  body = mix(body, c1, 0.68*wrap);
  if (ferrule < 0.0 || cap < 0.0) body = mix(c2, c0, step(0.027, abs(y)));
  if (star < 0.0) body = mix(c2, c0, step(0.0, sin(5.0*atan(gem.y,gem.x))));
  if (length(gem) < 0.069) body = c1;
  if (p_hoop > 0.5) {
    float r = length(uv) - 0.684;
    float turn = atan(uv.x, uv.y)*0.15915494 + 1.0;
    s = fract(turn + r*0.12 + 0.007*sin(96.0*r));
    float notch = abs(fract(turn * 12.0 + 0.5) - 0.5);
    d = abs(r) - p_gauge * (0.066 + 0.037 * max(0.0, 1.0 - notch*8.0));
    body = mix(c1, c0, smoothstep(-0.045, 0.035, r));
    body = mix(body, c2, 1.0 - smoothstep(0.0, 0.29, U));
    if (abs(r) < 0.013 || notch < 0.045) body = c2;
  }
  vec2 cell = floor(uv * 29.0 + p_grain);
  float grit = hash21(cell) - 0.5;
  float edge = s - p_front + 0.105*grit + 0.018*sin(uv.y*85.0 + uv.x*42.0);
  d = max(d, -edge);
  body = mix(body, c2, 1.0 - smoothstep(0.0, 0.042, edge));
  return vec4(inked(body, d*2.7), fillw(d, 0.075));
}`,
});
