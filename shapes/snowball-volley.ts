import { defineShape } from '../core/define.ts';

/** Rising lobes crumble in place while loose snow carries on past them. */
export const snowBloom = defineShape({
  name: 'snowball-powder-bloom',
  about: 'Low fans of snow open into overlapping scallops and break into flecks.',
  params: { scatter: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.14);
  float d = (length(q * vec2(1.2, 4.2)) - 0.82) * 0.26;
  for (int i = 0; i < 5; ++i) {
    float f = float(i) - 2.0;
    float h = hash21(vec2(float(i), SEED * 9.0));
    vec2 pos = vec2(0.29 * f, 0.42 - 0.17 * abs(f) + 0.13 * h);
    d = min(d, length(q - pos) - (0.22 + 0.09 * h));
  }
  float snow = vnoise(uv * 7.0 + 5.0 * SEED) - 0.5;
  float dust = vnoise(uv * 19.0 - 8.0 * SEED) - 0.5;
  d += snow * 0.19 + dust * 0.09 + p_scatter * (0.51 + 0.56 * dust);
  vec3 shade = mix(c1, c0, smoothstep(-0.17, 0.29, q.y + 0.33 * snow));
  shade = mix(shade, c2, smoothstep(-0.16, 0.04, d) * 0.52);
  return vec4(inked(shade, d), fillw(d, 0.57));
}`,
});

export const packedSnow = defineShape({
  name: 'packed-snowball',
  about: 'A hand-packed snowball with a broken crust and a shaded lower edge.',
  params: { roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_roll) * uv + vec2(11.0 * SEED, 3.0);
  float lumps = vnoise(5.0 * q) - 0.5;
  float grit = vnoise(14.0 * q);
  float d = length(uv) - 0.82 + 0.13 * lumps + 0.05 * (grit - 0.5);
  float band = length(uv + vec2(0.24, -0.32)) + 0.26 * lumps;
  vec3 crust = mix(c0, c1, smoothstep(0.54, 0.79, band));
  crust = mix(crust, c2, smoothstep(0.88, 1.05, band));
  crust = mix(crust, c0, smoothstep(0.68, 0.88, grit) * 0.82);
  return vec4(inked(crust, d), fillw(d, 0.37));
}`,
});
