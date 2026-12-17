import { defineShape } from '../core/define.ts';

export const smokyBeam = defineShape({
  name: 'smoky-beam',
  about: 'A shaft of light scattered by drifting banks of haze between a lens and the floor.',
  params: { lean: 0, spread: 0.5, haze: 1, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp(0.5 - uv.y * 0.55, 0.0, 1.0);
  float r = p_spread * (0.13 + 0.87 * t);
  float x = uv.x - p_lean * (2.0 * t - 1.0);
  float side = abs(x) - r;
  float edge = max(side, abs(uv.y) - 0.909);
  float a = U * 6.2831853;
  vec2 q = vec2(uv.x * SIZE.x, uv.y * SIZE.y) * vec2(1.5, 2.8);
  q += p_drift * vec2(cos(a), 0.64 * sin(a)) + 19.0 * PLAY;
  float swirl = vnoise(q + 1.5 * vnoise(q * 0.63));
  float fog = 0.68 * swirl + 0.32 * vnoise(2.7 * q + 2.0 * swirl);
  float cloud = smoothstep(0.25, 0.8, fog);
  float offAxis = abs(x) / max(0.001, r);
  float pool = 1.0 - smoothstep(0.12, 1.06, offAxis);
  float scattered = clamp(cloud * p_haze, 0.0, 1.0);
  float strength = 0.2 + 0.25 * pool + 0.55 * scattered;
  vec3 col = mix(c1, c0, clamp(0.18 + pool * 0.6 + 0.32 * scattered, 0.0, 1.0));
  col = mix(col, c2, 0.48 * scattered + 0.5 * (1.0 - smoothstep(0.0, 0.28, t)));
  if (EDGE < 0.2) {
    float streak = abs(x + 0.67 * r) - 0.135 * r;
    float body = abs(x - 0.15 * r) - r * (0.4 + 0.36 * scattered);
    float d = max(min(body, streak), abs(uv.y) - 0.909);
    vec3 band = mix(col, c2, 0.65 * (1.0 - step(0.0, streak)));
    return vec4(inked(band, d * 9.0), fillw(d, 0.2) * step(0.012, p_spread));
  }
  float shaft = fillw(edge, 0.36) * strength * (0.96 - 0.43 * t);
  float mist = halo(max(0.0, side), r * 0.54 + 0.05) * scattered * 0.4;
  return vec4(col, max(shaft, mist * (1.0 - smoothstep(0.74, 0.98, abs(uv.y)))));
}`,
});
