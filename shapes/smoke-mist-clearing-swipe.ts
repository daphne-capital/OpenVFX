import { defineShape } from '../core/define.ts';

/** The cut is a hole, not a painted streak: the scene shows through it. */
export const partedMist = defineShape({
  name: 'parted-mist',
  about: 'A rolling bank of mist split by a rounded brush following a parabola.',
  params: { front: -1.3, arch: 0.5, gap: 0.2, phase: 1, dissolve: 0, drift: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * 1.43);
  vec2 cloud = q * vec2(3.5, 4.8) + vec2(p_phase, -p_drift);
  float curl = fbm(cloud + 0.6 * vnoise(cloud.yx + p_phase));
  float roll = vnoise(cloud * 1.8 + vec2(curl, p_phase));
  float veil = length(q) - 0.73 + (curl - 0.5) * 0.4 + (roll - 0.5) * 0.12;
  veil = max(veil, (curl - 0.66) * 0.65 - 0.07 * EDGE);
  float x = min(uv.x, p_front);
  float trail = p_arch * (0.31 - 1.45 * x * x);
  vec2 delta = vec2((uv.x - x) * 2.1, uv.y - trail);
  delta.y /= sqrt(1.0 + 8.41 * p_arch * p_arch * x * x);
  float cut = length(delta) - p_gap + (roll - 0.5) * 0.024;
  float d = max(veil, -cut) + p_dissolve * (0.72 + 0.48 * curl);
  float body = 0.65 * curl + 0.35 * roll - 0.16 * q.y;
  float soft = smoothstep(0.2, 0.78, body);
  vec3 tint = mix(c0, c1, mix(smoothstep(0.43, 0.49, body), soft, EDGE));
  float rim = 1.0 - smoothstep(0.02, 0.105, abs(cut));
  tint = mix(tint, c2, max(rim, smoothstep(0.59, 0.66 + 0.12 * EDGE, body)));
  float coverage = mix(fill(d), 1.0 - smoothstep(-0.17, 0.06, d), EDGE);
  return vec4(inked(tint, d * 2.4), coverage * (1.0 - EDGE * (0.18 + 0.36 * soft)));
}`,
});
