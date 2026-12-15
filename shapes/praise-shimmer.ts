// A diagonal sheen and crest glint sweeping along a praise word.
import { defineShape } from '../core/define.ts';

/**
 * A sleek slanted highlight bar with an optional trailing companion stripe and a 4-point crest glint,
 * masked tightly to the letters' pill envelope so it sweeps cleanly along the word without washing it out.
 */
export const praiseShimmer = defineShape({
  name: 'praise-shimmer',
  about: 'A slanted specular shimmer bar with an optional twin stripe and star glint, sweeping horizontally across text.',
  params: { sweep: 0, width: 0.1, slant: 0.34, twin: 0.5, glint: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.004) return vec4(c1, 0.0);
  // Tight horizontal pill envelope matching the letters so the sheen hugs the typography.
  vec2 q = abs(uv) - vec2(0.56, 0.18);
  float dEnv = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.32;

  // Sleek main diagonal sheen bar and a crisp trailing companion bar for higher ratings.
  float x = uv.x - uv.y * p_slant - p_sweep;
  float dMain = max(abs(x) - p_width, dEnv);
  float w2 = p_width * 0.36 * clamp(p_twin, 0.0, 1.0);
  float dTwin = max(abs(x + p_width * 2.35 + 0.09) - w2, dEnv);
  float dBar = w2 > 0.004 ? min(dMain, dTwin) : dMain;

  float barFill = fillw(dBar, 0.24);
  float barGlow = EDGE * 0.36 * halo(max(dBar, 0.0), p_width * 1.15 + 0.035);
  float aBar = max(barFill, barGlow);

  // A crisp 4-point star glint riding along the upper crest of the sweep, kept round despite quad aspect.
  float edgeFade = 1.0 - smoothstep(0.46, 0.82, abs(p_sweep));
  float gRad = 0.32 * clamp(p_glint, 0.0, 1.0) * edgeFade * clamp(p_width * 7.0, 0.0, 1.0);
  float aStar = 0.0;
  float starCore = 0.0;
  if (gRad > 0.008) {
    vec2 gp = (uv - vec2(p_sweep + p_slant * 0.38, 0.42)) * vec2(ASPECT, 1.0);
    vec2 ag = abs(gp);
    float e = sqrt(ag.x) + sqrt(ag.y);
    float dStar = (e * e - gRad) * 0.5;
    starCore = fillw(dStar, 0.2);
    aStar = max(starCore, EDGE * 0.5 * halo(max(dStar, 0.0), gRad * 1.25 + 0.035));
  }

  float a = max(aBar, aStar);
  float center = clamp(1.0 - abs(x) / max(p_width, 0.005), 0.0, 1.0);
  vec3 rgb = mix(c0, c1, max(center * 0.88, starCore));
  return vec4(rgb, a);
}`,
});
