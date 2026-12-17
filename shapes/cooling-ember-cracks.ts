import { defineShape } from '../core/define.ts';

/** Both passes use the same warped cell edges so the hot seams stay in the rock. */
export const coolingCrust = defineShape({
  name: 'cooling-crust',
  about: 'Chipped stone plates with heat retreating into the deepest cracks.',
  params: { stone: 0, grain: 3, width: 0.08, heat: 1, wave: 0, reach: 1, shift: 0, tone: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.18);
  float grain = vnoise(q * 17.0 + p_shift);
  float chip = vnoise(q * 6.0 - p_shift);
  float radius = length(q);
  float edge = radius + 0.24 * chip + 0.06 * grain - 0.96 * p_reach;
  vec2 point = p_grain * (q + 0.082 * vec2(chip, grain * 0.53)) + p_shift;
  vec2 base = floor(point);
  float first = 8.0;
  float second = 8.0;
  float third = 8.0;
  vec2 facet = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = base + vec2(float(i), float(j));
      vec2 offset = vec2(hash21(cell), hash21(cell + 4.3));
      vec2 delta = point - cell - 0.12 - 0.76 * offset;
      float d = dot(delta, delta);
      if (d < first) { facet = delta; }
      third = min(third, max(second, d));
      second = min(second, max(first, d));
      first = min(first, d);
    }
  }
  float seam = (second - first) / (0.4 + sqrt(second));
  float node = 1.0 - smoothstep(0.0, 0.37, third - first);
  float wave = sin(22.0 * radius - U * 14.0 + 1.4 * chip);
  float fire = clamp(p_heat - 0.68 * radius + 0.23 * node + 0.35 * (grain - 0.5)
                     + p_wave * wave, 0.0, 1.0);
  float gap = p_width * (0.54 + grain + 0.6 * node);
  if (p_stone > 0.5) {
    float bevel = smoothstep(gap + 0.045, gap + 0.17, seam);
    float sun = clamp(0.45 + facet.y - 0.47 * facet.x, 0.0, 1.0);
    vec3 rock = mix(c0, c1, smoothstep(0.38, 0.64, sun + 0.18 * grain));
    rock = mix(rock, c2, smoothstep(0.58, 0.85, sun + 0.28 * (1.0 - bevel)));
    float shade = 0.13 + 0.34 * chip + 0.4 * sun * (1.0 - bevel);
    rock *= mix(shade, 0.72 + 0.22 * chip + 0.18 * sun * (1.0 - bevel), p_tone);
    rock *= smoothstep(gap * 0.52, gap + 0.05, seam);
    rock += c2 * (0.3 * fire * halo(seam, 0.32));
    return vec4(inked(rock, edge), fillw(edge, 0.12));
  }
  float channel = gap * (0.38 + 1.07 * fire);
  float cutoff = max(edge + 0.025, 0.13 * (0.09 - fire));
  float ridge = seam / max(channel, 0.001);
  vec3 ember = mix(c1, c0, smoothstep(0.0, 0.7, fire));
  ember = mix(ember, c2, smoothstep(0.26, 0.96, fire) * (1.0 - smoothstep(0.08, 0.72, ridge)));
  float coverage = fillw(max((seam - channel) / p_grain, cutoff), 0.036);
  float warmth = 0.46 * fire * halo(seam, gap * 3.5) * fillw(edge, 0.1);
  return vec4(ember, max(coverage, EDGE > 0.2 ? warmth : 0.0));
}`,
});
