// Thunderclap shapes: a jagged crackling ring of lightning racing outward along the ground.
// WGSL-safe GLSL ES 3.00: no loops, no break/continue, no literal colour vectors, no active/flat identifiers.
import { defineShape } from '../core/define.ts';

/**
 * A jagged electric ring for ground-space thunderclaps.
 * c0 is the white-hot centre line, c1 the main lightning body, c2 the intertwined secondary filament and outer aura.
 * Set `solid: 1` in flat/pixel themes (fx.look.solid > 0) so the ring draws opaque and cuts cleanly when thinned out.
 */
export const thunderRing = defineShape({
  name: 'thunder-ring',
  about:
    'A jagged, crackling ring of lightning along the floor: c0 hot core, c1 main bolt ring, c2 intertwined secondary ' +
    'arc and outer glow. Keep radius under 0.74 of the quad half-size so kinks and glow stay inside the quad.',
  params: {
    /** Ring radius as a share of the quad half-size. */
    radius: 0.65,
    /** Full width of the main lightning band in uv units. */
    width: 0.08,
    /** Radial jagged kink amplitude in uv units. */
    jag: 0.06,
    /** Number of coarse lightning corners around the ring (rounded to a whole number, >= 6). */
    segs: 18,
    /** Re-randomisation rate in Hz; 0 holds the pattern steady (reduced motion). */
    crackle: 18,
    /** Strength of the intertwined secondary filament in c2 (0 hides it, 1 full weight). */
    strand: 0.6,
    /** Soft glow halo multiplier (ignored when solid is 1). */
    bloom: 1,
    /** 1 draws opaque flat/pixel shapes with crisp thinning cutoff; 0 draws soft glowing light. */
    solid: 0,
    /** Per-play angular phase offset in turns, 0..1. */
    phase: 0,
  },
  glsl: `// Periodic piecewise-linear kink around a full circle, seam-free at 0/1.
float tcKink(float a, float segs, float s) {
  float x = fract(a) * segs;
  float i0 = floor(x);
  float i1 = mod(i0 + 1.0, segs);
  float f = x - i0;
  float v0 = hash21(vec2(i0, s));
  float v1 = hash21(vec2(i1, s));
  return mix(v0, v1, f) * 2.0 - 1.0;
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float a = fract(atan(uv.y, uv.x) / TURN + p_phase + 1.0);
  float segs = max(6.0, floor(p_segs + 0.5));
  float fineSegs = segs * 2.0;

  // Keep hash inputs small so precision holds on every GPU.
  float stepT = p_crackle > 0.01 ? floor(T * p_crackle) : 0.0;
  float s1 = 4.0 + mod(SEED * 83.0, 47.0);
  float s2 = s1 + 19.0 + mod(stepT * 7.0, 53.0);
  float s3 = s1 + 37.0 + mod(stepT * 11.0, 43.0);

  // Taper jaggedness near the origin so the ring opens cleanly without folding on itself.
  float jagAmp = p_jag * smoothstep(0.05, 0.22, p_radius);
  float kMain = tcKink(a, segs, s1) + 0.52 * tcKink(a, fineSegs, s2);
  float rMain = p_radius + jagAmp * kMain;

  float hw = p_width * 0.5;
  float liveMain = step(mix(1e-4, 0.75 * px, S), hw);
  float wDraw = max(hw, 0.75 * PIXEL * S);
  float dMain = abs(r - rMain) - wDraw;

  // Intertwined secondary lightning filament weaving across the main ring in c2.
  float kSub = tcKink(a + 0.13, segs, s3) + 0.55 * tcKink(a + 0.37, fineSegs, s2 + 13.0);
  float rSub = p_radius + jagAmp * (0.3 * kMain + 1.25 * kSub);
  float hwSub = hw * 0.72 * clamp(p_strand, 0.0, 1.0);
  float liveSub = step(mix(1e-4, 0.75 * px, S), hwSub) * step(0.05, p_strand);
  float wSubDraw = max(hwSub, 0.75 * PIXEL * S);
  float dSub = abs(r - rSub) - wSubDraw;

  // Crisp channels: sharpen soft edge slightly on glowing themes, solid on flat themes.
  float sharp = mix(2.2, 1.0, S);
  float bodyMain = fill(dMain * sharp) * liveMain;
  float coreMain = fill((abs(r - rMain) - wDraw * 0.38) * sharp) * liveMain;
  float bodySub = fill(dSub * sharp) * liveSub;

  // Fade soft glow out before the quad boundary so it never clips into flat sides.
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, r);
  float haloMain = (1.0 - S) * EDGE * p_bloom * 0.7 * halo(max(dMain, 0.0), p_width * 2.2 + 0.05) * liveMain * edgeFade;
  float haloSub = (1.0 - S) * EDGE * p_bloom * 0.48 * halo(max(dSub, 0.0), p_width * 1.6 + 0.04) * liveSub * edgeFade;

  float dMin = min(liveMain > 0.5 ? dMain : 9.0, liveSub > 0.5 ? dSub : 9.0);
  float solidCov = max(bodyMain, bodySub);
  float haloCov = max(haloMain, haloSub);
  float cov = max(solidCov, haloCov);

  // Colour: c2 secondary filament behind, c1 primary body with c0 hot core on top.
  vec3 mainRgb = mix(c1, c0, clamp(coreMain / max(bodyMain, 1e-4), 0.0, 1.0));
  vec3 bodyRgb = mix(c2, mainRgb, clamp(bodyMain / max(solidCov, 1e-4), 0.0, 1.0));
  // Keep ink outline proportional so thinning rings stay vibrant instead of turning all ink.
  float inkD = dMin * max(1.0, 0.09 / max(wDraw, 1e-4));
  bodyRgb = inked(bodyRgb, inkD);

  vec3 glowRgb = mix(c2, c1, clamp(haloMain / max(haloCov, 1e-4) * 0.65, 0.0, 1.0));
  float bodyShare = clamp(solidCov / max(cov, 1e-4), 0.0, 1.0);
  vec3 outRgb = mix(glowRgb, bodyRgb, bodyShare);
  return vec4(outRgb, cov);
}`,
});
