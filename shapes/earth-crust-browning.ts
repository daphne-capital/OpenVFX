import { defineShape } from '../core/define.ts';

// Both passes use the same coordinates. The cloud bank leads the stain by a narrow, broken lip.
export const browningCrust = defineShape({
  name: 'browning-crust',
  about: 'A baked, fissured surface with a rolling bank of dust and a dark wake.',
  params: { front: 0, cells: 3, thickness: 0.2, stain: 0.7, cloud: 0, phase: 0, depth: 0.72, erode: 0, natural: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(1.0, p_depth);
  vec2 shift = vec2(7.1, 3.8) * p_phase;
  float r = length(q);
  float n = fbm(q * 3.5 + shift);
  float grit = vnoise(q * 31.0 + shift);
  float rim = r - 0.79 + (n - 0.5) * 0.32 + (grit - 0.5) * 0.04;
  float drift = r + (n - 0.5) * 0.4 - p_front;
  if (p_cloud > 0.5) {
    float roll = fbm(q * 6.0 + shift + vec2(-1.5, 0.9) * U);
    float fold = drift + 0.36 * (roll - 0.5);
    float d = abs(fold) - p_thickness * (0.06 + 1.7 * roll) + p_erode;
    d = max(d, r - 0.9 + (n - 0.5) * 0.26);
    float crest = smoothstep(-0.45, 0.6, fold / p_thickness + roll - 0.48);
    float light = smoothstep(0.44, 0.78, roll + 0.14 * crest);
    vec3 dust = mix(c1 * 0.26, c0 * 0.62, crest);
    dust = mix(dust, c2, light * 0.45);
    dust *= 0.76 + 0.3 * roll;
    dust.g *= 1.0 - 0.26 * p_natural;
    dust.b *= 1.0 - 0.26 * p_natural;
    return vec4(inked(dust, d * 1.8), fillw(d, 0.46));
  }
  // The gap between the two nearest clay plates gives a continuous seam around each one.
  vec2 g = q * p_cells + shift + vec2(n, grit * 0.18) * 0.42;
  vec2 cell = floor(g);
  vec2 f = fract(g);
  float first = 5.0;
  float second = 5.0;
  float value = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 off = vec2(float(x), float(y));
      float h = hash21(cell + off);
      vec2 delta = off + 0.18 + 0.64 * vec2(h, hash21(cell + off + 9.3)) - f;
      float dist = dot(delta, delta);
      if (dist < first) { second = first; first = dist; value = h; }
      else { second = min(second, dist); }
    }
  }
  float seam = second - first;
  float darken = 1.0 - smoothstep(-0.23, 0.01, drift + 0.06 * grit);
  float groove = smoothstep(0.012, 0.062, seam);
  float fleck = smoothstep(0.68, 0.85, grit);
  vec3 clay = mix(c0, c2, 0.28 + 0.52 * value);
  vec3 baked = mix(clay, c1 * 0.36, darken * p_stain);
  baked *= (0.73 + 0.26 * n + 0.16 * fleck) * (0.38 + 0.62 * groove);
  baked += c2 * (1.0 - smoothstep(0.045, 0.11, seam)) * groove * 0.31;
  baked.g *= 1.0 - (0.17 + 0.23 * darken) * p_natural;
  baked.b *= 1.0 - (0.32 + 0.18 * darken) * p_natural;
  float edge = max(rim, p_erode - 1.03 + 0.34 * n + 0.34 * value + 0.26 * (1.0 - groove) + 0.17 * r);
  return vec4(inked(baked, edge * 2.0), fillw(edge, 0.22));
}`,
});
