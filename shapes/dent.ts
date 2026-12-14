// A shallow pounded ground dent ring left under a heavy landing: a subtly darkened concave basin bordered
// by a compacted circular lip, with no glowing cracks and no star. Uses c0 (primary), c1 (dark), c2 (secondary).
import { defineShape } from '../core/define.ts';

export const groundDent = defineShape({
  name: 'ground-dent',
  about:
    'A shallow dark circular dent ring pressed into the ground: a darkened basin inside a compacted rim of c0/c2, shaded with c1. No glow, no cracks.',
  params: {
    /** Outer radius of the dent in uv units (keep <= 0.76 so it never clips the quad). */
    radius: 0.72,
    /** Width of the compacted rim ring in uv units. */
    rim: 0.15,
    /** Opacity of the inner darkened depression on soft themes, 0..1. */
    depth: 0.72,
    /** Visibility 1..0 as the dent settles back out: fades on soft themes while flat themes shrink the quad cleanly. */
    stay: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float s = fract(SEED) * 29.0 + 2.0;
  // Gentle organic bumpiness around the pounded earth rim (no sharp spikes or glowing cracks).
  float wobble = (vnoise(uv * 3.5 + vec2(s, s * 1.7)) - 0.5) * 0.08;
  float stay = clamp(p_stay, 0.0, 1.0);
  float isSoft = smoothstep(0.15, 0.45, EDGE);

  float rad = p_radius * (1.0 + wobble);
  float rimW = p_rim;

  // Compacted outer ring lip.
  float dOuter = r - rad;
  float dRim = abs(r - (rad - rimW * 0.48)) - rimW * 0.52;
  float rimA = fill(dRim);

  // Recessed inner shadow band just inside the rim (solid on flat themes so no transparent grey patch forms).
  float innerR = max(rad - rimW * 0.9, 0.001);
  float dShadowBand = abs(r - (innerR - rimW * 0.36)) - rimW * 0.42;
  float flatShadowA = fill(dShadowBand);

  // Soft themes also get a smooth concave darkened basin inside the ring.
  float dBasin = r - innerR;
  float hollow = smoothstep(0.05, 0.95, r / innerR);
  float softBasinA = fill(dBasin) * p_depth * (0.45 + 0.45 * hollow);
  float basinA = mix(flatShadowA, softBasinA, isSoft);

  // Colour strictly from theme roles: rim uses c2/c0, recessed inner band deepens c2 toward c1 so recolours reach it.
  vec3 rimCol = mix(c2, c0, 0.45 + 0.3 * smoothstep(rad - rimW, rad, r));
  vec3 basinCol = mix(c2 * 0.56, mix(c1, c2 * 0.4, 0.55), hollow);
  vec3 col = rimA >= basinA ? inked(rimCol, dOuter) : basinCol;

  float a = max(rimA, basinA) * mix(1.0, stay, isSoft);
  // Keep cleanly inside quad bounds.
  a *= 1.0 - smoothstep(0.88, 0.98, r);
  return vec4(col, a);
}`,
});
