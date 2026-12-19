import { defineShape } from '../core/define.ts';

/** The blade and its gold overlay share the same outline, folds and branching ribs. */
export const gildedLeaf = defineShape({
  name: 'inward-gilded-leaf',
  about: 'A toothed leaf with a curved stalk and a gilding front measured from the margin.',
  params: { breadth: 0.44, bend: 0.1, overlay: 0, progress: 0, seam: 0.08, phase: 0, tinted: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.x + 0.61) / 1.5;
  float s = clamp(t, 0.0, 1.0);
  float y = uv.y - p_bend * (1.0 - uv.x * uv.x);
  float h = abs(y);
  float ribs = 5.0 * t - 1.7 * h - 0.72 * h * h + 0.12 * sign(y);
  float tooth = abs(fract(ribs * 2.0) - 0.5);
  float arch = sin(3.141593 * s);
  float span = p_breadth * arch * (1.41 - 0.83 * s) * (0.96 + 0.16 * tooth);
  float blade = max(h - span, max(-t, t - 1.0) * 1.5);
  float stem = max(h - (0.035 - 0.027 * s), max(-0.93 - uv.x, uv.x - 0.78));
  float d = min(blade, stem);
  float rib = abs(fract(ribs + 0.5) - 0.5);
  float branches = (1.0 - smoothstep(0.015, 0.065, rib)) * (1.0 - smoothstep(0.68, 1.0, h / max(span, 0.01)));
  float vein = max(branches * 0.72, fillw(stem, 0.08));
  float fold = smoothstep(-0.02, 0.02, y);
  float facet = 0.06 * cos(6.283185 * ribs) + 0.09 * sin(8.0 * t + p_phase);
  vec3 paint = mix(c0, c1, 0.12 + 0.23 * fold + facet * 0.65);
  paint = mix(paint, c2, 0.06 + 0.6 * vein);
  paint *= 0.56 + 0.22 * fold - 0.24 * vein;
  if (p_tinted > 0.5) {
    paint = mix(c0, c1, 0.05 + 0.72 * fold) * (0.92 + facet - 0.4 * vein);
  }
  float coverage = fillw(d, 0.38);
  if (p_overlay > 0.5) {
    // The stem catches first. Narrow teeth and the tip fill before the wide heart.
    float depth = -d / p_breadth;
    float ripple = 0.035 * sin(22.0 * t + p_phase + 8.0 * y) + 0.045 * rib;
    float front = depth * (1.0 + ripple) - p_progress;
    float rim = 1.0 - smoothstep(0.0, p_seam, abs(front));
    float shine = 0.5 + 0.5 * cos(6.0 * uv.x - 3.0 * y - 7.0 * p_progress);
    paint = c0 * (0.77 + 0.23 * fold + facet);
    paint = mix(paint, c2, 0.15 * shine + 0.18 * vein);
    paint = mix(paint, c1, 0.78 * rim + 0.13 * shine);
    if (p_tinted > 0.5) {
      vec3 reflection = mix(c1, c2, fold);
      paint = mix(c0, reflection, 0.22 + 0.28 * shine + 0.38 * rim);
    }
    paint *= 1.0 - 0.44 * vein;
    coverage *= 1.0 - smoothstep(-0.022, 0.012, front);
  }
  return vec4(inked(paint, 1.65 * d), coverage);
}`,
});
