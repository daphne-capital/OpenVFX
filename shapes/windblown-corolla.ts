import { defineShape } from '../core/define.ts';

/** A single flower head, folded into radial sectors so it can roll as one piece. */
export const windblownCorolla = defineShape({
  name: 'windblown-corolla',
  about: 'Rounded, creased petals around a raised disc of pollen.',
  params: { petals: 5, tilt: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / p_tilt);
  float r = length(q);
  float sector = 6.2831853 / p_petals;
  float a = mod(atan(q.y, q.x + 0.00001) + sector * 0.5, sector) - sector * 0.5;
  vec2 petal = r * vec2(cos(a), sin(a));
  float breadth = 0.29 * pow(5.0 / p_petals, 0.8);
  vec2 t = (petal - vec2(0.50, 0.0)) / vec2(0.42, breadth);
  float edge = (length(t) - 1.0) * breadth;
  float heart = r - 0.265;
  float d = min(edge, heart);
  float fold = 1.0 - smoothstep(0.0, 0.07, abs(petal.y));
  float shade = (1.0 - smoothstep(0.24, 0.79, r)) * (0.54 + 0.43 * fold);
  vec3 silk = mix(c0, c1, shade);
  silk = mix(silk, c2, 0.26 * smoothstep(0.58, 0.89, r));
  vec3 disc = mix(c1, c2, 1.0 - smoothstep(0.11, 0.26, length(q - vec2(-0.03, 0.04))));
  vec3 rgb = mix(silk, disc, fillw(heart, 0.24));
  return vec4(inked(rgb, d), fillw(d, 0.38));
}`,
});
