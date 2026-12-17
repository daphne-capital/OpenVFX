import { defineShape } from '../core/define.ts';

export const sandStar = defineShape({
  name: 'sand-star',
  about: 'A five-pointed star with a bright heart.',
  params: { inner: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
  float a = abs(fract(atan(uv.x, uv.y) * 0.79577472 + 0.5) - 0.5) * 1.256637;
  vec2 p = length(uv) * 1.35 * vec2(sin(a), cos(a));
  vec2 edge = vec2(0.587785, 0.809017) * p_inner - vec2(0.0, 0.89);
  float d = dot(p - vec2(0.0, 0.89), normalize(vec2(-edge.y, edge.x)));
  float coverage = max(fillw(d, 0.3), EDGE * 0.48 * halo(max(d, 0.0), 0.12));
  return vec4(inked(mix(c1, c0, smoothstep(0.14, 0.7, p.y)), d), coverage);
}`,
});

/** A windrow of sand. The outer lip catches light and breaks into separate banks as it settles. */
export const sandCrest = defineShape({
  name: 'sand-crest',
  about: 'A ragged circular bank of powder with a pale ridge and a darker inner edge.',
  params: { width: 0.14, rough: 1, settle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 point = uv * 1.25;
  vec2 q = point / max(length(point), 0.05);
  vec2 drift = vec2(SEED * 11.0, U * 0.55);
  float bank = vnoise(q * 6.0 + drift);
  float clump = vnoise(point * 18.0 - drift);
  float grain = vnoise(point * 44.0 + drift);
  float sand = 0.55 * bank + 0.3 * clump + 0.15 * grain;
  float r = length(point) - 0.76 - (bank - 0.5) * 0.085 * p_rough;
  float span = p_width * (0.5 + p_rough * (sand - 0.5) * 1.35);
  float d = abs(r) - span + p_settle * p_width * 0.95;
  float face = r / max(p_width, 0.001) + (clump - 0.5) * 0.7 * p_rough;
  vec3 pigment = mix(c1, c0, smoothstep(-0.32, -0.1, face));
  pigment = mix(pigment, c2, smoothstep(0.1, 0.26, face));
  float a = fillw(d, 0.23);
  a = max(a, EDGE * 0.48 * halo(max(d, 0.0), p_width * 0.8));
  return vec4(inked(pigment, d * 3.8), a);
}`,
});
