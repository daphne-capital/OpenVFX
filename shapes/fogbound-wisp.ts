import { defineShape } from '../core/define.ts';

// The same stream of vapour seen behind the light and, much thinner, in front of it.
export const wispFog = defineShape({
  name: 'wisp-fog',
  about: 'A wind-combed bank of mist lit from within by a passing light.',
  params: { flow: 1, lamp: 0, shine: 1, curl: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = x * 4.0 + U * p_flow + SEED * 17.0;
  vec2 q = vec2(t, uv.y * 1.6 + SEED * 9.0);
  float roll = 0.18 * sin(t * 1.7) + 0.32 * (vnoise(q) - 0.5);
  float y = uv.y - roll * p_curl;
  float body = 0.45 + 0.13 * sin(t * 2.4) + 0.24 * (vnoise(q * 3.1) - 0.5);
  float d = abs(y) - body * max(0.0, 1.0 - x*x*1.3);
  d = max(d, abs(x) - 0.91);
  float lit = p_shine * halo(abs(x - p_lamp), 0.48);
  float ridge = smoothstep(-0.35, 0.18, y);
  vec3 dye = mix(c0, c1, 0.18 + 0.54 * ridge);
  dye = mix(dye, c2, lit * (0.38 + 0.52 * ridge));
  if (EDGE < 0.2) {
    return vec4(inked(dye, d * 2.0), fill(d));
  }
  float gauze = halo(max(0.0, d + 0.26), 0.4) * fill(abs(x) - 0.85);
  return vec4(dye, gauze * (0.58 + 0.42 * vnoise(q * 5.0)));
}`,
});

export const wispAureole = defineShape({
  name: 'wisp-aureole',
  about: 'A diffused aureole with a four-point glimmer at its centre.',
  params: { gleam: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 v = sqrt(abs(uv));
  float d = v.x + v.y - 0.82 * p_gleam;
  float ray = fillw(d, 0.24);
  float a = EDGE < 0.2 ? ray : max(0.64 * ray, halo(r, 0.54) * fill(r - 0.92));
  return vec4(mix(c0, c1, smoothstep(0.12, 0.65, r)), a);
}`,
});
