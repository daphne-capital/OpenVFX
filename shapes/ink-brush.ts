// Painterly ink-brush tip shape: an opaque tapered calligraphy brush tuft with dry-brush bristle tines.
import { defineShape } from '../core/define.ts';

/**
 * A sleek calligraphy brush tuft pointing along +x: pointed wet tip at +x, smooth painted belly that blends
 * into the stroke width, and ragged dry-brush bristle tines trailing along -x. Painted with c0 (main pigment),
 * c1 (deep core) and c2 (dry bristle edge accent).
 */
export const brushNib = defineShape({
  name: 'brush-nib',
  about: 'A tapered calligraphy brush tuft with ragged dry-brush bristle tines pointing along +x.',
  params: { dryness: 0.45, taper: 0.72, width: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  // Longitudinal position along the tuft: 0 at frayed heel (-0.82), 1 at pointed tip (+0.82).
  float along = clamp((q.x + 0.82) / 1.64, 0.0, 1.0);
  // Sleek tapered calligraphy silhouette: fine tip at +x, smooth wet body, gently splaying into bristles at -x.
  float tipCurve = pow(max(0.0, 1.0 - max(0.0, (along - 0.35) / 0.65)), p_taper);
  float heelCurve = smoothstep(0.0, 0.22, along);
  float profile = p_width * 0.56 * tipCurve * (0.62 + 0.38 * heelCurve);

  // Distinct bristle tines across y, modulated by subtle painterly noise.
  float tineWave = sin(q.y * 26.0 + SEED * 17.0) * 0.5 + 0.5;
  float grainNoise = vnoise(vec2(q.x * 3.2 + SEED * 7.0, q.y * 11.0 + PLAY * 13.0));
  float bristle = tineWave * 0.58 + grainNoise * 0.42;

  // Dryness carves deeper ragged notches into the trailing heel and flanks.
  float rearMask = 1.0 - smoothstep(0.06, 0.7, along);
  float notch = p_dryness * (0.34 * rearMask + 0.1) * (1.0 - bristle);
  float halfW = max(0.0, profile - notch);

  // Signed distance to the tuft silhouette.
  float dx = max(q.x - 0.82, -0.82 - q.x);
  float dy = abs(q.y) - halfW;
  float d = max(dx, dy);

  // Internal dry-brush bristle splits near the heel when dryness is high.
  float splitMask = p_dryness * rearMask * smoothstep(0.42, 0.84, 1.0 - bristle);
  float dBrush = d + splitMask * 0.16;

  // Crisp opaque paint coverage with strictly empty outer quad border.
  float cov = fillw(dBrush, 0.35);
  float border = 1.0 - smoothstep(0.84, 0.96, max(abs(q.x), abs(q.y)));
  float a = cov * border;

  // Painterly pigment layering: c1 deep ink body, c0 wet brush belly, c2 ragged outer bristle edge.
  float flank = clamp(abs(q.y) / max(halfW, 0.04), 0.0, 1.0);
  float edgeBand = smoothstep(0.28, 0.8, flank) * (0.5 + 0.5 * bristle);
  float belly = smoothstep(0.18, 0.78, along) * (1.0 - smoothstep(0.16, 0.68, flank));
  vec3 pig = mix(c1, c0, belly);
  pig = mix(pig, c2, clamp(edgeBand * (0.55 + 0.35 * p_dryness), 0.0, 0.9));
  return vec4(inked(pig, dBrush), a);
}`,
});
