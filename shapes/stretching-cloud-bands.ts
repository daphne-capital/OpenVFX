import { defineShape } from '../core/define.ts';

// The cap and the long, flatter base share a contour, so stretching the bank
// carries its scallops, shadow line and sunlit lip along with it.
export const cloudRibbon = defineShape({
  name: 'stretching-cloud-bank',
  about: 'A shelf of vapour with rolling lobes, a level shadow and a lit upper edge.',
  params: { offset: 0, roll: 0, billow: 1, shear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_shear * x;
  float seed = p_offset;
  float w = sin(5.0*x + seed + p_roll);
  float base = length(vec2(x * 1.06, (y + 0.15 - 0.045*w) * 4.6)) - 1.0;
  float ridge = 4.0;
  for (int i = 0; i < 7; i++) {
    float t = float(i) - 3.0;
    float a = seed + t * 2.36;
    float cx = t * 0.212 + 0.037 * sin(a + p_roll);
    float h = (1.0 - 0.14 * abs(t)) * (0.53 + 0.15 * sin(a) + 0.075 * cos(a + p_roll));
    float dx = (x - cx) / (0.13 + h * 0.21);
    float dy = (y + 0.065) / (h * p_billow * 1.12);
    ridge = min(ridge, length(vec2(dx, dy)) - 1.0);
  }
  float ripple = 0.035 * sin(24.0*x + seed + p_roll) + 0.018 * sin(53.0*x - seed);
  float floorLine = (-0.31 - y + 0.036 * w + 0.36 * ripple) * 3.8;
  float d = min(base, max(floorLine, ridge)) + ripple;
  float tailX = (x - 0.49 * cos(seed) - 0.06 * p_roll) * 2.85;
  float tail = length(vec2(tailX, (y + 0.51 + 0.025*w) * 15.0)) - 1.0;
  d = min(d, tail * 0.48);
  float shade = y + 0.075 + 0.043 * sin(9.0*x + seed) + 0.034 * w;
  float soft = 0.018 + EDGE * 0.12;
  vec3 body = mix(c1, c0, smoothstep(-soft, soft, shade));
  float lip = smoothstep(-0.39 - soft, -0.39 + soft, ridge + 0.13 * w);
  body = mix(body, c2, lip * smoothstep(0.01, 0.15, shade));
  return vec4(inked(body, d * 0.58), fillw(d, 0.73));
}`,
});
