import { defineShape } from '../core/define.ts';

// A low bank rolls ahead of the pressure line. As it thins the valleys open first,
// leaving isolated scallops rather than a shrinking hoop.
export const rollingMist = defineShape({
  name: 'rolling-mist-front',
  about: 'A broken ridge of ground fog with a lit lip and a hollow wake.',
  params: { radius: 0.58, bank: 0.15, erosion: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 ray = uv / max(0.025, r);
  vec2 drift = vec2(p_phase + U * 0.46, p_phase * 0.63 - U * 0.25);
  float fold = vnoise(ray * 2.75 + drift);
  float curl = vnoise(uv * 8.0 + drift + fold * 1.7);
  float roll = fold * 0.65 + curl * 0.35;
  float ridge = p_radius + p_bank * (roll - 0.45) * 0.84;
  float halfBank = p_bank * (0.23 + roll - p_erosion);
  float d = abs(r - ridge) - halfBank;
  float cover = fillw(d, 0.45);
  float haze = halo(max(d, 0.0), p_bank * 0.48 + 0.005);
  float lip = smoothstep(-0.65, 0.8, (ridge - r) / p_bank + (curl - 0.5) * 0.9);
  float light = smoothstep(0.42, 0.86, roll + lip * 0.22);
  vec3 tint = mix(c0, c1, lip * 0.72);
  tint = mix(tint, c2, light * lip * 0.7);
  float mist = mix(cover, (0.36 * cover + 0.42 * haze) * (0.4 + 0.6 * curl), EDGE);
  return vec4(inked(tint, d * 2.8), mist);
}`,
});

export const stepTread = defineShape({
  name: 'fog-step-tread',
  about: 'A split heel and rounded forefoot with angled grooves in the sole.',
  params: { side: 1, wear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * p_side);
  float heel = length(max(abs(q - vec2(-0.57, 0.0)) - vec2(0.115, 0.26), 0.0)) - 0.18;
  vec2 toe = q - vec2(0.31, 0.10);
  toe.y -= 0.13 * toe.x;
  float ball = length(toe * vec2(1.04, 0.84)) - 0.56;
  ball = max(ball, -0.14 - q.x - q.y * 0.1);
  float groove = max(abs(q.x - 0.27 - abs(q.y - 0.08) * 0.34) - 0.037, 0.09 - abs(q.y - 0.08));
  float d = min(heel, max(ball, -groove)) + p_wear;
  vec3 tint = mix(c0, c1, smoothstep(-0.23, 0.02, d));
  return vec4(inked(tint, d), fillw(d, 0.42));
}`,
});
