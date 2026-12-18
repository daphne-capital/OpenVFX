import { defineShape } from '../core/define.ts';

/** A narrow inlet rolls out into a turbulent cap. The underside cools first. */
export const breathBank = defineShape({
  name: 'breath-bank',
  about: 'A bank of condensation with a scalloped leading edge and a thinning wake.',
  params: { curl: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float seed = PLAY * 9.0;
  vec2 flow = vec2(2.7 * q.x - 1.65 * U, 2.1 * q.y + seed - U * 0.78);
  float folds = fbm(flow);
  float billow = vnoise(flow * 2.1 + vec2(seed, U));
  q.y += 0.075 * sin(q.x * 5.0 - U * 4.0 + seed) + 0.055 * q.x * q.x;
  float wake = 1.0 - smoothstep(-0.8, 0.08, q.x);
  float d = length(vec2((q.x - 0.1) * 0.99, q.y * (1.04 - 0.18 * q.x + 0.85 * wake))) - 0.65;
  d += p_curl * (0.31 * (folds - 0.5) + 0.14 * (billow - 0.5));
  float breakup = smoothstep(0.64, 1.0, U);
  d += breakup * (0.48 + folds * 0.43 - 0.35 * billow);
  float rim = smoothstep(-0.32, -0.04, d + 0.14 * q.y);
  float shade = smoothstep(-0.52, 0.47, q.y + (folds - 0.5) * 0.86);
  vec3 paint = mix(c1, c0, shade);
  paint = mix(paint, c2, rim * (0.45 + 0.55 * shade));
  float coverage = fill(d);
  if (EDGE > 0.2) {
    coverage = coverage * (0.46 + 0.32 * folds) + 0.18 * halo(max(0.0, d), 0.1);
  }
  return vec4(inked(paint, d), coverage);
}`,
});
