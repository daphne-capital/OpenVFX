import { defineShape } from '../core/define.ts';

// The leading lip holds together while the lower, scuffed side tears into crescents.
export const pressureLip = defineShape({
  name: 'ground-pressure-lip',
  about: 'A compressed leading edge with a ridged flank that splits as the wave spends itself.',
  params: { radius: 0.65, width: 0.1, roughness: 0.5, erosion: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 bearing = uv / max(r, 0.001);
  vec2 offset = vec2(12.0 * SEED, 7.0 * PLAY);
  float rolls = vnoise(bearing * 5.0 + offset);
  float grit = vnoise(bearing * 19.0 - offset + uv * 3.0);
  float ridge = 0.65 * rolls + 0.35 * grit;
  float depth = p_radius - r + p_roughness * (ridge - 0.5) * 0.072;
  float band = p_width * (0.8 + p_roughness * (ridge * 1.6 - 0.45));
  float t = clamp(depth / max(band, 0.001), 0.0, 1.0);
  float d = max(-depth, depth - band);
  d = max(d, (p_erosion - ridge - 0.16 * (1.0 - t)) * 0.2);
  vec3 paint = mix(c2, c0, smoothstep(0.04, 0.34, t));
  paint = mix(paint, c1, smoothstep(0.38, 0.92, t));
  float cover = fillw(d, 0.16);
  float gleam = EDGE * 0.38 * halo(max(0.0, d), 0.6 * band);
  return vec4(inked(paint, d * 5.0), max(cover, gleam));
}`,
});
