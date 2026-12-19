import { defineShape } from '../core/define.ts';

/** A rounded fuel pocket pulled into a curling tip, with two shorter folds along its edges. */
export const pilotFlame = defineShape({
  name: 'pilot-flame',
  about: 'A growing flame with a travelling colour front and a scalloped skirt.',
  params: { phase: 0, bend: 1, heat: 0, folds: 1, lean: 0, ridge: 0.12 },
  glsl: `float lick(float x, float y, float w) {
  float t = clamp(y, 0.0, 1.0);
  float r = w * sqrt(max(0.0, 1.0 - pow(max(0.0, 1.0 - t * 4.5), 2.0))) * (1.0 - t);
  return max(abs(x) - r, max(-y, y - 1.0) * 1.6);
}
vec4 shape(vec2 uv) {
  float y = (uv.y + 0.84) / 1.68;
  float h = clamp(y, 0.0, 1.0);
  float a = p_phase - h * 7.8;
  float x = uv.x - p_lean * h * h - p_bend * h * (0.31 * sin(a) + 0.1 * sin(a * 1.7 + 2.1));
  float d = lick(x, y, 0.56 + 0.046 * sin(1.6 * a));
  float skirt = p_folds * (0.52 + 0.1 * sin(p_phase));
  float left = lick(x + 0.21 + 0.39 * h + 0.055 * sin(a), (y - 0.08) / skirt, 0.232);
  float right = lick(x - 0.22 - 0.35 * h, (y - 0.11) / (p_folds * 1.04 - skirt), 0.24);
  d = min(d, min(left, right));
  float front = h + 0.45 * abs(x) + 0.06 * sin(a + 5.0 * x) + 1.44 * p_heat - 1.26;
  float soft = 0.025 + 0.14 * EDGE;
  vec3 body = mix(c0, c1, smoothstep(-soft, soft, front));
  float ridge = lick(x + 0.06 * sin(a + 0.8) * h, (y - 0.04) * 1.53, 0.36);
  float ridgeLight = mix(0.85, p_ridge, p_heat);
  body = mix(body, c2, ridgeLight * (1.0 - smoothstep(-soft, soft, ridge)));
  float cover = max(fillw(d, 0.55), EDGE * 0.35 * halo(max(d, 0.0), 0.14));
  return vec4(inked(body, d), cover);
}`,
});
