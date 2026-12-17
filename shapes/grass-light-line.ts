import { defineShape } from '../core/define.ts';

/** Test the adjacent roots too, so bent blades can reach into the next cell. */
export const litSward = defineShape({
  name: 'lit-sward',
  about: 'A row of curved grass blades that bend and catch light as a stripe passes.',
  params: { count: 36, growth: 1, bend: 0.5, head: 0, tail: 0, light: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float s = uv.x * 0.54 + 0.5;
  float x = s * p_count;
  float d = 1.0;
  vec3 rgb = c0;
  for (int j = -1; j <= 1; ++j) {
    float i = floor(x) + float(j);
    float q = (i + 0.5) / p_count;
    float a = hash21(vec2(i, SEED * 53.0));
    float b = hash21(vec2(i, SEED * 27.0 + 5.0));
    float lit = p_light * smoothstep(-0.02, 0.03, p_head - q)
                        * smoothstep(-0.02, 0.03, q - p_tail);
    float tip = lit * (1.0 - smoothstep(0.0, 0.14, p_head - q));
    float tuft = 0.78 + 0.22 * sin(q * 31.0 + PLAY * 6.28);
    float base = (-0.66 + b * 0.14 + 0.11 * sin(q * 18.0 + PLAY * 6.28)) * p_growth;
    float h = (1.0 + 0.49 * a) * tuft * p_growth * (1.0 - 0.22 * tip);
    float t = clamp((uv.y - base) / max(h, 0.001), 0.0, 1.0);
    float fan = mod(i, 3.0) - 1.0;
    float lean = p_bend * (0.96 * fan + 0.68 * b - 0.21 + tip * 0.39);
    float dx = x - i - 0.5 + 0.38 * fan - (a - 0.5) * 0.44 - lean * t * t;
    float w = (0.51 + 0.18 * b) * (1.0 - t * t) * sqrt(p_growth);
    float edge = max((abs(dx) - w) * 0.23, max(base - uv.y, uv.y - base - h));
    if (edge < d && q > 0.0 && q < 1.0) {
      d = edge;
      vec3 leaf = mix(c0, c1, smoothstep(0.02, 0.9, t) * (0.52 + a * 0.48));
      rgb = mix(leaf, c2, lit * smoothstep(0.55, 1.0, t));
    }
  }
  return vec4(inked(rgb, d * 2.5), fillw(d, 0.14) * smoothstep(0.0, 0.06, p_growth));
}`,
});
