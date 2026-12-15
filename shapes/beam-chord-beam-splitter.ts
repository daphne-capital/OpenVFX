// Bespoke faceted spinning thrumstone crystal prism shape for beam.chord-beam-splitter.
import { defineShape } from '../core/define.ts';

/**
 * A rotating regular N-faceted crystal prism (`p_facets` in 3..8) with bevelled inner facet planes,
 * sharp refractive edge lines, and a bright sweeping polish glare across each face controlled by `p_polish` and `p_spin`.
 * All geometry stays inside uv [-0.78, 0.78] so soft glow halos never clip on quad borders.
 */
export const thrumstonePrism = defineShape({
  name: 'thrumstone-prism',
  about: 'A rotating faceted crystal prism with inner bevel planes and a sharp sweeping polish glare.',
  params: {
    radius: 0.56,
    facets: 5,
    spin: 0,
    polish: 1,
    bloom: 0.9,
  },
  glsl: `float sdPoly(vec2 p, float r, float n) {
  float a = atan(p.y, p.x);
  float seg = 6.2831853 / max(n, 3.0);
  float local = mod(a + seg * 0.5, seg) - seg * 0.5;
  return length(p) * cos(local) - r * cos(seg * 0.5);
}

vec4 shape(vec2 uv) {
  float n = floor(p_facets + 0.5);
  vec2 q = rot2(-p_spin) * uv;
  float dOuter = sdPoly(q, p_radius, n);
  float dInner = sdPoly(q, p_radius * 0.56, n);

  float a = fill(dOuter);
  if (EDGE > 0.2) {
    a = max(a, EDGE * 0.5 * p_bloom * clamp(p_polish, 0.35, 1.5) * halo(max(dOuter, 0.0), 0.16));
  }

  // Per-facet angular cell shading so each turned crystal face catches light distinctly.
  float seg = 6.2831853 / max(n, 3.0);
  float ang = atan(q.y, q.x);
  float faceId = floor((ang + 3.14159265) / seg);
  float faceMid = (faceId + 0.5) * seg - 3.14159265 + p_spin;
  float faceLight = 0.5 + 0.5 * cos(faceMid - 0.65);

  // Thin bright polish glare sharpening across each crystal face as polish-depth increases.
  float glareSharp = mix(1.8, 7.5, clamp((p_polish - 0.3) / 1.5, 0.0, 1.0));
  float faceGlare = pow(faceLight, glareSharp) * clamp(p_polish * 0.85, 0.2, 1.1);

  // Crisp inner facet bevel ridge and radial spoke ridges from corners to inner table.
  float bevelRidge = stroke(dInner, 0.028);
  float cornerDist = abs(mod(ang + seg * 0.5, seg) - seg * 0.5) * length(q);
  float spokes = stroke(cornerDist, 0.022) * step(0.0, dInner) * step(dOuter, 0.0);
  float table = step(dInner, 0.0);

  vec3 facetCol = mix(c1, c0, 0.32 + 0.68 * faceLight);
  vec3 tableCol = mix(facetCol, mix(c0, c2, 0.45), table * 0.65);
  vec3 ridged = mix(tableCol, c2, clamp(max(bevelRidge * 0.72, spokes * 0.6) + faceGlare * 0.75, 0.0, 0.96));

  float inkD = dOuter * max(1.0, 0.1 / 0.045);
  return vec4(inked(ridged, inkD), a);
}`,
});
