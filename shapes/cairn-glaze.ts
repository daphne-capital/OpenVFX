import { defineShape } from '../core/define.ts';

/** Two passes over the same cobble: rough slate and a smooth ice lip with frozen runnels. */
export const cairnGlaze = defineShape({
  name: 'cairn-glaze',
  about: 'A waterworn stone or its spreading cap of clear ice, in matching coordinates.',
  params: { ice: 0, lean: 0, grain: 1, cover: 0, lip: 0.18, drip: 0.6, sweep: 0, tint: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.80;
  float y = uv.y / 0.44 - p_lean * x;
  float a = abs(x);
  float b = pow(max(0.0, 1.0 - pow(a, 2.6)), 0.40);
  vec2 q = vec2(x * 4.5 + p_grain, y * 2.5 - p_grain);
  float chip = vnoise(q) - 0.5;
  float ridge = b * (0.94 + 0.08 * sin(x * 5.0 + p_grain)) + 0.09 * chip;
  float edge = max((a - 1.0) * 0.8, max(y - ridge, -b - y + 0.15 * chip) * 0.44);
  if (p_ice < 0.5) {
    float seam = y + 0.22 * x + 0.24 * chip + 0.15 * sin(q.x * 1.3);
    float split = vnoise(q * vec2(2.7, 5.5));
    float grain = vnoise(q * 8.0);
    float shade = 0.21 + 0.13 * chip + 0.10 * grain + 0.15 * step(-0.32, seam);
    shade += 0.22 * smoothstep(0.22, 0.39, seam - 0.16 * x) + 0.09 * step(0.66, split);
    shade += 0.15 * (1.0 - smoothstep(0.012, 0.043, abs(seam + 0.44 - 0.1 * split)));
    vec3 slate = mix(c0, c1, clamp(0.17 + 0.5 * chip - 0.18 * x, 0.0, 1.0));
    float value = slate.r * 0.30 + slate.g * 0.56 + slate.b * 0.14;
    slate = mix(vec3(value), slate, p_tint) * mix(shade, 0.38 + shade * 0.68, p_tint * p_tint);
    slate = mix(slate, c2, 0.18 * smoothstep(0.74, 0.98, grain) * step(0.0, seam));
    return vec4(inked(slate, edge * 1.8), fillw(edge, 0.22));
  }
  // A row of unequal, tapered drips grows out of the lower meniscus.
  float cell = x * 5.6 + p_grain;
  float r = hash21(vec2(floor(cell), p_grain));
  float tooth = max(0.0, 1.0 - abs(fract(cell) - 0.5) * (2.9 + 2.0 * r));
  float shoulder = 1.0 - smoothstep(0.88, 1.045, a);
  float depth = p_cover * (0.69 + 0.34 * chip + 0.19 * a) * shoulder;
  float run = p_drip * tooth * r * r * smoothstep(0.15, 0.85, p_cover) * shoulder;
  float top = ridge + p_lip * p_cover * shoulder;
  float base = max(-2.18, ridge - depth - run);
  float front = max(a - 1.0 - 0.042 * p_cover, max(y - top, base - y) * 0.44);
  float freezeEdge = 0.25 * chip + 0.22 * abs(sin(4.3 * x + p_grain)) - p_cover * 1.65;
  float d = max(front, freezeEdge);
  float band = (top - y) / max(0.02, top - base);
  float reflection = abs(x + 0.17 * y - p_sweep);
  float shine = 1.0 - smoothstep(0.035, 0.12, reflection);
  float lip = 1.0 - smoothstep(0.02, 0.085, abs(y - top + 0.095));
  float rim = 1.0 - smoothstep(0.012, 0.062, abs(y - base - 0.055));
  vec3 shadeIce = mix(mix(c0, c2, 0.48), c1, p_tint);
  vec3 ice = mix(c0, shadeIce, smoothstep(0.25, 0.87, band + 0.16 * chip));
  ice *= 0.68 + 0.27 * smoothstep(0.18, 0.64, band) + 0.15 * step(0.52, tooth);
  ice = mix(ice, c2, clamp(lip + 0.72 * rim + shine + 0.32 * step(0.86, r), 0.0, 1.0));
  return vec4(inked(ice, d * 3.5), fillw(d, 0.09) * step(0.012, p_cover));
}`,
});
