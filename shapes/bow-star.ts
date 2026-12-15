// A sharp four-point glint star for precision weapon charges (such as a bow draw at the arrow tip).
import { defineShape } from '../core/define.ts';

/**
 * A four-point needle star with subtle 45-degree inner facets: hot `c1` centre, `c0` cardinal blades, and `c2`
 * diagonal facets and blade tips. `shimmer` gently breathes horizontal and vertical needles in anti-phase over
 * `cycles` whole waves per period `U`, so looping layers wrap with no seam.
 */
export const bowStar = defineShape({
  name: 'bow-star',
  about: 'A sharp four-point glint star: c1 hot centre, c0 cardinal needles, c2 diagonal facets and outer blade trim.',
  params: {
    /** Outer reach of the horizontal needles, in quad half-size units. Leave margin below 1 for glow. */
    radius: 0.85,
    /** Half-width of the needles at the star's core, in quad half-size units. */
    waist: 0.16,
    /** Length of the 45-degree secondary diamond facets, as a share of radius; 0 leaves a pure four-point star. */
    sub: 0.38,
    /** Amplitude of the periodic shimmer, 0..1. */
    shimmer: 0,
    /** Whole shimmer cycles per layer period U. */
    cycles: 3,
    /** Soft outer halo strength on soft-edged themes. */
    bloom: 1,
  },
  glsl: `float bowNeedle(vec2 p, vec2 b) {
  vec2 q = abs(p);
  vec2 e = vec2(-b.x, b.y);
  vec2 v = q - vec2(b.x, 0.0);
  float ee = max(dot(e, e), 1e-5);
  float t = clamp(dot(v, e) / ee, 0.0, 1.0);
  float d = length(q - (vec2(b.x, 0.0) + e * t));
  return d * sign(q.x * b.y + q.y * b.x - b.x * b.y);
}

vec4 shape(vec2 uv) {
  float r = length(uv);
  float wave = sin(6.2831853 * p_cycles * U);
  float wave2 = cos(6.2831853 * p_cycles * U);
  float rad = max(p_radius, 0.02);
  float w = max(p_waist, max(PIXEL * 0.65, 0.018));
  float lenH = max(rad * (1.0 + 0.13 * p_shimmer * wave), w);
  float lenV = max(rad * 0.84 * (1.0 - 0.13 * p_shimmer * wave), w);

  float dH = bowNeedle(uv, vec2(lenH, w));
  float dV = bowNeedle(uv, vec2(w, lenV));
  float dMain = min(dH, dV);

  // Diagonal secondary diamond facets give jewel-like depth and carry c2 cleanly in every theme.
  vec2 uvD = rot2(0.78539816) * uv;
  float subR = max(rad * p_sub * (1.0 + 0.15 * p_shimmer * wave2), 0.002);
  float subW = max(w * 0.85, max(PIXEL * 0.65, 0.018));
  float dDiag = min(bowNeedle(uvD, vec2(subR, subW)), bowNeedle(uvD, vec2(subW, subR)));
  float useDiag = step(0.02, p_sub);
  float dSub = mix(2.0, dDiag, useDiag);
  float dAll = min(dMain, dSub);

  float body = fill(dAll);
  float glowA = EDGE * 0.62 * p_bloom * halo(max(dAll, 0.0), 0.16) * (1.0 - smoothstep(0.86, 1.0, r));
  float cover = max(body, glowA);

  // Paint: c1 hot centre, c0 cardinal needles, c2 diagonal facets, outer tips and outer halo fringe.
  float inDiag = useDiag * (1.0 - smoothstep(-0.015, 0.015, dSub - dMain));
  float tipMix = smoothstep(rad * 0.42, rad * 0.9, r);
  vec3 blade = mix(c0, c2, max(inDiag, tipMix * 0.65));
  float coreZone = 1.0 - smoothstep(w * 0.5, w * 1.2, r);
  vec3 solidRgb = inked(mix(blade, c1, coreZone), dAll);
  vec3 haloRgb = mix(c2, c0, clamp(1.0 - r / max(rad, 0.05), 0.0, 1.0));
  vec3 col = mix(haloRgb, solidRgb, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(col, cover);
}`,
});
