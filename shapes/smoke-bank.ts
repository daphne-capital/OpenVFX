import { defineShape } from '../core/index.ts';

// The far bank and the soot in front share a contour, but eddies roll at
// different speeds through each. Light leaks out between their lower edges.
export const smokeBank = defineShape({
  name: 'smoke-bank',
  about: 'Rolling banks of soot lit from below and behind.',
  params: { bank: 0, roll: 1, spread: 1, rim: 0.1, drift: 0, erosion: 0, softness: 1, tint: 0 },
  glsl: `
float joinSmoke(float a, float b) {
  float h = max(0.13 - abs(a - b), 0.0);
  return min(a, b) - h * h / 0.52;
}
vec4 shape(vec2 uv) {
  float front = p_bank;
  float age = U * p_roll;
  vec2 q = uv - vec2(p_drift * (2.0 * PLAY - 1.0), -0.16 + 0.31 * U);
  q.x /= p_spread;
  q += front * vec2(0.025, -0.075);
  vec2 flow = q * 3.7 + vec2(PLAY * 7.0, -age * 1.8 + front * 2.0);
  vec2 bend = vec2(vnoise(flow), vnoise(flow.yx + 4.7)) - 0.5;
  vec2 w = q + 0.19 * bend;
  float billow = fbm(flow * 1.5 + bend * 2.1);
  float grain = vnoise(flow * 6.0 + 4.0 * bend);
  float d = length(w - vec2(-0.09, 0.075)) - 0.39;
  d = joinSmoke(d, length(w - vec2(0.23, 0.015)) - 0.32);
  d = joinSmoke(d, length(w - vec2(-0.40, -0.065)) - 0.24);
  d = joinSmoke(d, length(w - vec2(0.46, -0.11)) - 0.21);
  d = joinSmoke(d, length(w - vec2(-0.18, -0.21)) - 0.235);
  d = joinSmoke(d, length(w - vec2(0.18, -0.21)) - 0.19);
  float breakup = smoothstep(0.04, 0.55, p_erosion);
  d += (0.19 * (billow - 0.5) + 0.042 * (grain - 0.5)) * (1.0 - 0.8 * breakup);
  d += p_erosion * (0.55 + 0.29 * billow);
  float shine = 1.0 - smoothstep(-0.38, 0.42, q.y + 0.21 * q.x);
  float lip = p_rim * (0.23 + 0.94 * shine);
  float hot = smoothstep(-lip, 0.025, d) * (0.35 + 0.65 * shine);
  vec3 fire = mix(c0, c1, 0.5 + 0.31 * billow);
  vec3 light = mix(fire, c2, hot * 0.49);
  float folds = smoothstep(0.17, 0.77, billow + 0.18 * bend.x);
  float trough = smoothstep(0.48, 0.82, folds) * (1.0 - smoothstep(0.82, 1.0, folds));
  vec3 pigment = mix(c1, c0, smoothstep(0.18, 0.66, folds));
  pigment = mix(pigment, c2, 0.8 * smoothstep(0.65, 0.94, folds));
  vec3 soot = mix(c1, c0, folds) * (0.065 + 0.21 * folds);
  soot = mix(soot, pigment * (0.55 + 0.39 * folds), p_tint);
  vec3 smoke = mix(soot, light, hot * hot * 0.86 + 0.23 * trough * (0.32 + shine));
  vec3 rgb = mix(light, smoke, front);
  float alpha = fillw(d, 0.52);
  if (front < 0.5 && p_softness > 0.5) {
    alpha = max(alpha, halo(max(d, 0.0), 0.15) * (0.34 + 0.28 * billow));
  }
  return vec4(inked(rgb, d), alpha);
}`,
});
