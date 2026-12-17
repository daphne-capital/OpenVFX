import { defineShape } from '../core/define.ts';

/** The inner slope reflects the sky, the outer one reflects the bowl. */
export const basinWave = defineShape({
  name: 'basin-wave',
  about: 'A shallow wave with a shaded trough and a broken line of reflected light.',
  params: { radius: 0.5, band: 0.09, strength: 1, drift: 0.018, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  float angle = atan(n.y, n.x + 0.0001);
  float a = angle * 3.0 + p_phase;
  float b = angle * 7.0 - p_phase;
  float curl = sin(a) + 0.4 * sin(b);
  float x = r - p_radius + p_drift * curl;
  float light = dot(n, vec2(-0.6, 0.8));
  float gleam = smoothstep(0.45, 0.96, abs(light) + 0.19 * sin(b));
  float crest = clamp(0.48 + 0.28 * cos(a) + 0.16 * sin(b) + 0.18 * gleam, 0.0, 1.0);
  float life = smoothstep(0.0, 0.42, p_strength - (1.0 - crest) * 0.55);
  float w = max(PIXEL, p_band * (0.68 + 0.32 * crest));
  float d = abs(x) - 0.5 * w * life;
  float slope = x / max(w, 0.001);
  vec3 color = mix(c0, c1, smoothstep(-0.05, 0.27, slope - 0.12 * light));
  float reflection = 1.0 - smoothstep(0.08, 0.36, abs(slope + 0.14 - 0.14 * light));
  color = mix(color, c2, reflection * (0.39 + 0.61 * gleam));
  float cover = fillw(d, 0.08) * smoothstep(0.0, 0.15, life);
  if (EDGE > 0.2) {
    cover = max(cover, 0.23 * life * halo(abs(x), w * 1.25)) * p_strength;
  }
  return vec4(inked(color, d * 3.5), cover);
}`,
});
