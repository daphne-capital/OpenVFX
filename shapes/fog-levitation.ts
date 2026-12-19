import { defineShape } from '../core/define.ts';

// The figure lies face up, in profile. Distances use the body's half length on both axes.
export const sleeper = defineShape({
  name: 'fog-sleeper',
  about: 'A reclining figure with a dropped wrist, loose hair, a bent knee and a narrow rim of light.',
  params: { sway: 0, knee: 0.16 },
  glsl: `float limb(vec2 v, vec2 a, vec2 b, float ra, float rb) {
  vec2 ab = b - a;
  float h = clamp(dot(v - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(v - a - h * ab) - mix(ra, rb, h);
}
vec4 shape(vec2 uv) {
  vec2 v = uv * vec2(1.0, 0.52);
  vec2 ankle = vec2(0.765, -0.115);
  vec2 knee = vec2(0.42, p_knee);
  float farLeg = min(limb(v, vec2(0.065, 0.0), knee, 0.094, 0.061),
                     limb(v, knee, ankle, 0.063, 0.029));
  farLeg = min(farLeg, limb(v, ankle, vec2(0.853, -0.044), 0.038, 0.025));
  float leg = min(limb(v, vec2(0.045, -0.02), vec2(0.46, -0.038), 0.101, 0.058),
                  limb(v, vec2(0.46, -0.038), vec2(0.832, -0.215), 0.058, 0.028));
  leg = min(leg, limb(v, vec2(0.832, -0.215), vec2(0.936, -0.184), 0.037, 0.024));
  float coat = min(limb(v, vec2(-0.441, 0.024), vec2(-0.14, 0.036), 0.124, 0.081),
                   limb(v, vec2(-0.14, 0.036), vec2(0.119, -0.017), 0.081, 0.125));
  float neck = limb(v, vec2(-0.659, -0.009), vec2(-0.45, 0.012), 0.054, 0.069);
  vec2 facePoint = v - vec2(-0.728, -0.012);
  float face = min(length(facePoint * vec2(0.87, 1.0)) - 0.111,
                   limb(v, vec2(-0.683, 0.064), vec2(-0.629, 0.065), 0.044, 0.029));
  face = min(face, limb(v, vec2(-0.717, 0.085), vec2(-0.703, 0.126), 0.022, 0.009));
  vec2 hairPoint = v;
  hairPoint.x += p_sway * pow(max(0.0, -v.y), 2.0);
  float hair = min(length((v - vec2(-0.787, -0.044)) * vec2(1.14, 0.91)) - 0.122,
                   limb(hairPoint, vec2(-0.826, -0.056), vec2(-0.879, -0.29), 0.076, 0.008));
  hair = min(hair, limb(hairPoint, vec2(-0.754, -0.088), vec2(-0.746, -0.231), 0.061, 0.005));
  vec2 elbow = vec2(-0.311, -0.183);
  vec2 wrist = vec2(-0.365 + 0.059 * p_sway, -0.36);
  float arm = min(limb(v, vec2(-0.437, 0.018), elbow, 0.07, 0.044),
                  limb(v, elbow, wrist, 0.044, 0.022));
  arm = min(arm, limb(v, wrist, wrist + vec2(0.034, -0.075), 0.029, 0.014));
  float torso = min(min(coat, neck), min(face, hair));
  float d = min(min(leg, farLeg), min(torso, arm));
  vec3 tint = mix(c0 * 0.48, c0, fillw(leg, 0.1));
  tint = mix(tint, mix(c0, c1, 0.26 + 0.45 * smoothstep(-0.12, 0.15, v.y)), fillw(torso, 0.12));
  tint = mix(tint, c1, fillw(min(face, neck), 0.1));
  tint = mix(tint, c0 * 0.55, fillw(hair, 0.1));
  tint = mix(tint, mix(c0, c1, 0.65), fillw(arm, 0.08));
  float rim = 1.0 - smoothstep(0.002, 0.024, -d);
  tint = mix(tint, c2, rim * 0.87);
  return vec4(inked(tint, d * 5.0), fillw(d, 0.105));
}`,
});

export const rollingVeil = defineShape({
  name: 'fog-levitation-veil',
  about: 'A low, tapered fog bank with curling ridges and a slower undercurrent.',
  params: { phase: 0, turns: 0, lobes: 4, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_turns;
  float x = uv.x;
  float y = uv.y;
  float a = x * p_lobes * 3.141593 + p_phase;
  vec2 orbit = vec2(cos(t), sin(t));
  vec2 q = vec2(3.8*x, 1.3*y) + p_phase;
  float fine = fbm(q * 1.8 + orbit * 0.64);
  float curl = 0.76 * sin(3.7 * y + 1.6 * sin(a - t)) + 1.3 * (fine - 0.5);
  float ridge = sin(a - t + curl) + 0.48 * sin(1.71*a - 2.0*t + 1.8*curl);
  float swell = sin(a - t + 0.44 * sin(0.63 * a + t));
  float swell2 = sin(1.71 * a - 2.0 * t + 0.47 * sin(a - t));
  float broad = 1.0 - 0.46 * smoothstep(3.0, 6.6, p_lobes);
  float height = (0.46 + broad * (0.105 * swell + 0.058 * swell2) + 0.19 * (fine - 0.5)) * p_depth;
  float mid = 0.075 * sin(a * 0.47 - t) + broad * (0.057 * swell + 0.035 * ridge);
  float dy = y - mid;
  float d = abs(dy) + 0.68 * pow(abs(x), 3.0) - height;
  d = max(d, abs(x) - 0.95);
  float w = clamp(0.44 + 0.55 * dy + 0.22 * ridge + 0.48 * (fine - 0.5), 0.0, 1.0);
  if (EDGE <= 0.2) w = floor(3.99 * w) / 3.0;
  vec3 fog = mix(c0, c1, w);
  float crest = smoothstep(-0.19, -0.045, d) * smoothstep(0.04, 0.3, dy);
  fog = mix(fog, c2, crest * 0.72);
  float coverage = EDGE > 0.2 ? 1.0 - smoothstep(-0.43, 0.14, d) : fill(d);
  return vec4(inked(fog, d * 1.7), coverage * (1.0 - smoothstep(0.86, 0.99, abs(x))));
}`,
});
