import { defineShape } from '../core/define.ts';

// Share the paper grain between the impression, rim and the scratches over the type.
export const brokenInkStamp = defineShape({
  name: 'broken-ink-stamp',
  about: 'A dry rubber impression with a chipped double rule, registration diamonds and scoring across the ink.',
  params: { layer: 0, tooth: 0.5, weight: 0.05, salt: 0, loss: 0 },
  glsl: `float stampBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.41);
  vec2 p = q + vec2(p_salt, -0.7 * p_salt);
  float flake = vnoise(p * vec2(16.0, 29.0));
  float dust = hash21(floor(p * vec2(91.0, 128.0)));
  float grain = 0.58 * flake + 0.42 * dust;
  float scratch = vnoise(vec2(8.0 * p.x, 116.0 * (p.y + p.x * 0.135)));
  float dry = 0.24 * p_tooth + 0.06 + p_loss;
  float bite = max(0.0, dry + 0.16 - grain) * 0.085;
  float a = smoothstep(dry - 0.03, dry + 0.04, grain);
  float edge = stampBox(q, vec2(0.846, 0.255), 0.035);
  if (p_layer < 0.5) {
    float windowEdge = stampBox(q, vec2(0.638, 0.211), 0.026);
    float d = max(edge, -windowEdge) + bite + (dust - 0.5) * 0.012;
    vec3 col = mix(c0, c1, 0.32 * smoothstep(0.28, 0.83, grain));
    return vec4(inked(col, d * 3.0), fillw(d, 0.07) * a);
  }
  if (p_layer < 1.5) {
    float rim = abs(stampBox(q, vec2(0.933, 0.343), 0.075)) - p_weight * 0.5;
    float line = abs(edge - 0.026) - max(0.009, p_weight * 0.22);
    float d = min(rim, line) + bite + 0.012 * (dust - 0.5);
    float coverage = fillw(d, 0.06) * smoothstep(dry + 0.03, dry + 0.12, grain);
    vec2 jewel = vec2(abs(q.x) - 0.739, q.y);
    float diamond = abs(jewel.x) + abs(jewel.y) * 0.67;
    float stud = fillw(abs(diamond - 0.053) - 0.02, 0.06) * a;
    vec3 col = mix(c0, c1, smoothstep(0.35, 0.7, grain));
    return vec4(mix(col, c2, max(stud, step(line, rim))), max(coverage, stud));
  }
  // Short, broken drag marks run at a different angle from the cut edge of the stamp.
  float score = abs(q.y + 0.13 * q.x - 0.04 + 0.017 * (flake - 0.5));
  float cut = fillw(score - (0.004 + p_tooth * 0.014), 0.025) * step(0.34, grain);
  float grit = step(0.93 - 0.17 * p_tooth, scratch * 0.68 + 0.32 * dust);
  return vec4(mix(c0, c1, 0.22 * dust), max(grit, cut) * fillw(edge + 0.018, 0.08) * a);
}`,
});
