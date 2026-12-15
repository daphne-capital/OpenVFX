// Shapes for the wet paint drip (arcane.glyphs).
import { defineShape } from '../core/define.ts';

/**
 * A bead of glossy paint hanging from a line: a round bulb at the middle of the quad and, above it, a neck that
 * stretches up toward the line as the bead gathers weight. Shaded from c0 (the paint) to c2 (the deeper colour toward
 * the bottom), with a highlight in c1 where a streetlight catches it.
 */
export const paintBead = defineShape({
  name: 'paint-bead',
  about: 'A glossy bead of paint: a bulb of radius r (a share of the quad half-size) at the centre with a neck of length neck reaching up from it, thin as a share of r. c0 paint, c2 the shade at the bottom, c1 the streetlight highlight, sized by gloss (0 for none).',
  params: { r: 0.3, neck: 0, thin: 0.4, gloss: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float bulb = length(uv) - p_r;
  float t = clamp(uv.y / max(p_neck, 0.001), 0.0, 1.0);
  float rn = p_r * p_thin * mix(1.0, 0.45, t);
  float neck = length(vec2(uv.x, uv.y - t * p_neck)) - rn;
  neck = p_neck > 0.001 ? neck : 1.0;
  // A smooth union, so the neck flows into the bulb like paint.
  float k = 0.16;
  float h = clamp(0.5 + 0.5 * (neck - bulb) / k, 0.0, 1.0);
  float d = mix(neck, bulb, h) - k * h * (1.0 - h);
  float low = smoothstep(0.25 * p_r, -0.7 * p_r, uv.y);
  vec3 col = mix(c0, c2, low * 0.85);
  float hl = length((uv - vec2(-0.36 * p_r, 0.34 * p_r)) * vec2(1.0, 1.8)) - 0.24 * p_r * p_gloss;
  col = mix(col, c1, fillw(hl, 0.15) * step(0.001, p_gloss) * step(0.001, p_r));
  return vec4(inked(col, d), fill(d));
}`,
});
