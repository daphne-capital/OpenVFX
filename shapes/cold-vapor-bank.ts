import { defineShape } from '../core/index.ts';

// Sample along the circumference, not in screen space: a fold travels with the expanding front.
export const coldVaporBank = defineShape({
  name: 'cold-vapor-bank',
  about: 'A hollow bank of vapor with a curled lip and a ragged, evaporating inner edge.',
  params: { radius: 0.6, width: 0.14, folds: 4, roll: 1, dissolve: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 n = uv / max(r, 0.001);
    vec2 cell = n * p_folds + vec2(PLAY * 13.0, PLAY * 7.0);
    float drift = p_roll * U;
    float bulge = vnoise(cell + drift * 0.42) - 0.5;
    float width = max(p_width, 0.001);
    float x = (r - p_radius) / width - bulge * 0.66;
    vec2 tangent = vec2(-n.y, n.x);
    vec2 q = cell * 1.28 + n * (x * 1.14 + drift);
    q += tangent * (bulge * 1.25 + 0.58 * sin(x * 2.45 + drift * 3.0));
    float curl = fbm(q);
    float lace = vnoise(q * 2.25 + 4.7);
    float fold = 0.65 * curl + 0.35 * lace;
    float ridge = x + 0.36 * (curl - 0.5);
    float depth = 0.49 + 0.72 * (fold - 0.4) + bulge * 0.19 - p_dissolve;
    float d = (abs(ridge) - depth) * width;
    float mist = fillw(d, width * 1.6);
    float frost = smoothstep(-0.55, 0.2, ridge + 0.85 * (fold - 0.5));
    vec3 body = mix(c1, c0, 0.22 + 0.78 * frost);
    float rim = smoothstep(-0.19, 0.42, ridge + 0.46 * (lace - 0.5));
    body = mix(body, c2, rim);
    if (EDGE > 0.2) {
      mist = mix(mist, halo(max(0.0, d), width * 0.6), 0.48);
      mist *= clamp(0.64 + 0.85 * (fold - 0.4) - 0.38 * abs(ridge), 0.0, 1.0);
    }
    return vec4(body, mist);
  }`,
});
