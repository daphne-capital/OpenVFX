// A plain outline of a head and torso that a travelling light picks out, for the digestion route effect.
import { defineShape } from '../core/define.ts';

/**
 * A plain head-and-shoulders outline, drawn as a thin line in c0. Around the height `at` (in the quad's own -1..1) it
 * lights up: thicker and in c1, as strongly as `lit` says, over a stretch of `reach` either side. The line is `width`
 * of the quad thick.
 */
export const bodyOutline = defineShape({
  name: 'ambient-digestion-body-outline',
  about: 'A plain head and torso outline in c0 that lights in c1, thicker, around the height at (strength lit, stretch reach).',
  params: { width: 0.035, at: 0, lit: 0, reach: 0.3 },
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 shape(vec2 uv0) {
  vec2 uv = uv0 * 1.12;
  float head = length((uv - vec2(0.0, 0.7)) * vec2(1.0, 0.9)) - 0.23;
  float neck = sdBox(uv - vec2(0.0, 0.46), vec2(0.1, 0.12));
  float chest = length((uv - vec2(0.0, 0.14)) * vec2(0.8, 1.35)) - 0.4;
  float hips = sdBox(uv - vec2(0.0, -0.42), vec2(0.27, 0.4)) - 0.1;
  float body = smin(smin(head, neck, 0.08), smin(chest, hips, 0.2), 0.1) * 0.9 / 1.12;
  float k = (uv0.y - p_at) / max(p_reach, 0.02);
  float m = clamp(p_lit, 0.0, 1.0) * exp(-k * k);
  float w = p_width * (1.0 + 1.3 * m);
  float d = abs(body) - w * 0.5;
  return vec4(mix(c0, c1, clamp(m * 1.3, 0.0, 1.0)), fillw(d, p_width));
}`,
});
