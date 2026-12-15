// Rally River Ford Splash shape:
// - fordBowLip: a wide, rolling bow-wave lip of river water rising cleanly from the waterline on the rear ramp
//   and curling smoothly forward (+x) over a hollowed pocket into a frothy scalloped breaking lip.
import { defineShape } from '../core/define.ts';

const BOW_GLSL = `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float lift = clamp(p_lift, 0.0, 1.0);
  float thick = clamp(p_thickness, 0.4, 2.0);
  float curl = clamp(p_curl, 0.25, 2.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Cut cleanly once collapsed so no thin flat sliver lingers along the waterline.
  if (lift < mix(0.06, 0.20, S)) {
    return vec4(0.0);
  }

  // Broad, rolling forward-curling bow wave anchored along the river waterline (y = -0.62):
  // Smooth full water ramp rises from the left (-x), rounds broadly across the crest, and hooks forward (+x).
  float h = 1.02 * lift;
  float bandW = (0.22 + 0.14 * thick) * (0.44 + 0.56 * lift);

  // Broad rounded crown using power 2.4 (smooth rolling wave dome instead of a pointy peak), pitched forward (+x).
  float xOuter = (uv.x - 0.16 * lift * (uv.y + 0.62)) / (0.82 + 0.08 * lift);
  float axo = min(abs(xOuter), 1.4);
  float crown = max(0.0, 1.0 - pow(axo, 2.35));
  float scallop = (0.048 * curl * lift) * (sin(xOuter * 9.5 + p_phase * 6.2831853) * 0.6 + cos(xOuter * 16.5 - p_phase * 9.0) * 0.4);
  float yOuter = -0.62 + h * crown + scallop * max(0.0, 1.0 - axo * axo * 0.7);

  // Hollow curling pocket shifted forward (+x) so the left ramp stays lush & grounded while the right edge hooks over.
  float xInner = (uv.x - 0.15 - 0.20 * lift * (uv.y + 0.62)) / (0.64 + 0.08 * lift);
  float axi = min(abs(xInner), 1.4);
  float yInner = -0.62 + max(0.0, h - bandW) * max(0.0, 1.0 - pow(axi, 2.1));

  // Taper the forward breaking tip cleanly above the waterline so it reads as an airborne curling lip, not a stump.
  float tipLift = smoothstep(0.32, 0.88, xOuter) * (0.24 * lift);
  float dTop = uv.y - yOuter;
  float dBot = (-0.62 + tipLift) - uv.y;
  float dSides = (abs(xOuter) - 0.98) * 0.65;
  float dOuter = max(max(dTop, dBot), dSides);
  float dPocket = (yInner - uv.y) * 0.85;
  float d = max(dOuter, dPocket);

  float on = step(mix(0.01, 1.6 * px, S), bandW);
  float fillCov = fillw(d, 0.24) * on;

  // Soft sunlit water-spray glow on soft themes only, tapered cleanly before quad edge.
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloom = (1.0 - S) * EDGE * 0.46 * halo(max(d, 0.0), 0.13 * thick) * edgeFade * on;
  float cov = max(fillCov, bloom);

  // Water shading across the curling lip:
  // - c2 (secondary): deep river water along the lower ramp base
  // - c0 (primary): sunlit translucent wave arch body
  // - c1 (accent): bright frothy breaking foam crest along the upper folding rim
  float heightFrac = clamp((uv.y + 0.62) / max(h, 0.14), 0.0, 1.0);
  float foamRim = 1.0 - smoothstep(0.0, 0.12 + 0.07 * thick, abs(dTop));
  float foamFlat = fillw(abs(dTop) - (0.055 + 0.025 * thick), 0.16);
  float foamMask = mix(foamRim, foamFlat, S);

  float streak = (1.0 - S) * vnoise(vec2(xOuter * 5.0 + p_phase * 7.0, heightFrac * 4.5 - lift * 2.5));
  vec3 waterCol = mix(c2, c0, smoothstep(0.05, 0.58, heightFrac));
  waterCol = mix(waterCol, c1, clamp(foamMask * 0.92 + streak * 0.22 * heightFrac, 0.0, 1.0));

  vec3 rgb = mix(c0, inked(waterCol, d), clamp(fillCov / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}
`;

/** Curling bow-wave lip of water lifted over a rally car's front bumper as it enters a shallow river. */
export const fordBowLip = defineShape({
  name: 'ford-bow-lip',
  about:
    'A rolling, hollowed bow-wave water lip curling forward along +x: c0 sunlit wave body, c1 frothy foam crest, c2 deep river base.',
  params: {
    lift: 0.8,
    thickness: 1,
    curl: 1,
    solid: 0,
    phase: 0,
  },
  glsl: BOW_GLSL,
});
