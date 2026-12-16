// Shape for nature.firefly-moss-glow: a lush asymmetric bed of woodland moss cushions whose
// rounded tufts softly illuminate underneath asynchronously blinking fireflies.
import { defineShape } from '../core/define.ts';

/**
 * Ground-plane moss cushion bed (`space: 'ground'`): seven nestled organic moss hummocks
 * painted in c0 (deep shaded moss), c1 (velvet lit moss crowns and scalloped edges), and
 * c2 (bioluminescent light pools brightening individual cushions as fireflies blink above them).
 * Padded inside -1..1 with edgeFade so soft halos never clip at the quad border.
 */
export const mossBed = defineShape({
  name: 'moss-bed',
  about:
    'A lush asymmetric bed of woodland moss cushions on the ground: c0 sculpted moss cushion body, ' +
    'c1 deeper shaded moss crevices and mossy rim, c2 localized glowing pools lit by blinking fireflies. ' +
    'Pass solid: 1 on flat themes.',
  params: {
    /** Blinking glow intensity (0..1) on the upper-left and lower-right moss cushions. */
    b1: 0.6,
    /** Blinking glow intensity (0..1) on the upper-right and far-left moss cushions. */
    b2: 0.3,
    /** Blinking glow intensity (0..1) on the central moss cushion. */
    b3: 0.8,
    /** Blinking glow intensity (0..1) on the far-right and lower-left moss cushions. */
    b4: 0.4,
    /** Overall luminous glow strength cast onto the moss (0.3..1.8). */
    glow: 1.0,
    /** Per-play gentle rotation offset in 0..1. */
    phase: 0.5,
    /** 1 draws crisp opaque flat-style cushions; 0 draws soft velvety glowing moss. */
    solid: 0,
  },
  glsl: `
float mbSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 mbOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float mbTuft(vec2 p, vec2 c, vec2 rad, float seedOff) {
  vec2 q = (p - c) / rad;
  float ang = atan(q.y, q.x);
  float lobe = 1.0 + 0.085 * sin(ang * 5.0 + seedOff) + 0.045 * cos(ang * 3.0 - seedOff * 1.4);
  return (length(q) - lobe) * min(rad.x, rad.y);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float G = clamp(p_glow, 0.25, 1.9);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, length(uv));

  // Pad inward so outer mossy glow and ink outlines never clip against the +-1 quad edge.
  vec2 p = rot2((p_phase - 0.5) * 0.24) * (uv * 1.18);

  // Seven distinct nestled woodland moss cushions arranged in an organic irregular bed.
  vec2 c1p = vec2(-0.37, 0.28);
  vec2 c2p = vec2(0.25, 0.31);
  vec2 c3p = vec2(0.49, -0.04);
  vec2 c4p = vec2(-0.01, 0.03);
  vec2 c5p = vec2(-0.48, -0.15);
  vec2 c6p = vec2(-0.14, -0.36);
  vec2 c7p = vec2(0.32, -0.33);

  float d1 = mbTuft(p, c1p, vec2(0.32, 0.24), 1.1);
  float d2 = mbTuft(p, c2p, vec2(0.33, 0.23), 2.4);
  float d3 = mbTuft(p, c3p, vec2(0.28, 0.23), 3.7);
  float d4 = mbTuft(p, c4p, vec2(0.38, 0.27), 0.5);
  float d5 = mbTuft(p, c5p, vec2(0.29, 0.23), 4.9);
  float d6 = mbTuft(p, c6p, vec2(0.32, 0.23), 2.0);
  float d7 = mbTuft(p, c7p, vec2(0.30, 0.22), 5.6);

  // Tighter smooth union keeps unmistakable scalloped cushion valleys between mounds.
  float dTop = mbSmin(d1, d2, 0.048);
  float dMid = mbSmin(mbSmin(d3, d4, 0.052), d5, 0.052);
  float dBot = mbSmin(d6, d7, 0.048);
  float dCluster = mbSmin(mbSmin(dTop, dMid, 0.055), dBot, 0.055);
  float inMoss = fill(dCluster);

  // Individual cushion blink pulses (synced with the hovering fireflies above each cushion).
  float g1 = clamp(p_b1, 0.0, 1.0);
  float g2 = clamp(p_b2, 0.0, 1.0);
  float g3 = clamp(p_b4, 0.0, 1.0);
  float g4 = clamp(p_b3, 0.0, 1.0);
  float g5 = clamp(p_b2 * 0.85 + p_b1 * 0.15, 0.0, 1.0);
  float g6 = clamp(p_b4 * 0.85 + p_b3 * 0.15, 0.0, 1.0);
  float g7 = clamp(p_b1 * 0.8 + p_b2 * 0.2, 0.0, 1.0);
  float avgGlow = (g1 + g2 + g3 + g4) * 0.25;

  // 1. Deep shaded moss under-bed and cushion crevices in c1 (secondary).
  float softOuter = (1.0 - S) * EDGE * (0.28 + 0.26 * avgGlow) * halo(max(dCluster, 0.0), 0.14 * G) * edgeFade;
  float baseA = max(inMoss * mix(0.84 + 0.14 * avgGlow, 1.0, S), softOuter);
  vec4 col = vec4(c1, clamp(baseA, 0.0, 1.0));

  // 2. Sculpted velvety moss cushion domes in c0 (primary), shifted upward so rich c1 (secondary)
  // moss shadow cradles the lower crescent and valleys of every cushion (gives strong 3D mound depth).
  vec2 pLit = p - vec2(0.0, 0.072);
  float dl1 = mbTuft(pLit, c1p, vec2(0.24, 0.16), 1.1);
  float dl2 = mbTuft(pLit, c2p, vec2(0.25, 0.16), 2.4);
  float dl3 = mbTuft(pLit, c3p, vec2(0.20, 0.16), 3.7);
  float dl4 = mbTuft(pLit, c4p, vec2(0.29, 0.18), 0.5);
  float dl5 = mbTuft(pLit, c5p, vec2(0.21, 0.16), 4.9);
  float dl6 = mbTuft(pLit, c6p, vec2(0.24, 0.16), 2.0);
  float dl7 = mbTuft(pLit, c7p, vec2(0.22, 0.15), 5.6);
  float dDomes = min(min(min(dl1, dl2), min(dl3, dl4)), min(min(dl5, dl6), dl7));
  float domeFill = fillw(dDomes, 0.14);
  float grain = 0.72 + 0.28 * vnoise(p * 13.0 + vec2(p_phase * 5.0, 1.9));
  float domeA = inMoss * domeFill * mix(0.80 * grain + 0.14 * avgGlow, 0.96, S);
  col = mbOver(vec4(c0, clamp(domeA, 0.0, 1.0)), col);

  // Subtle moss-crevice contour lines inside the patch so each hummock reads distinctly in toon & pixel.
  float ridgeW = max(0.022, 0.7 * PIXEL);
  float dCrevice = abs(dDomes - ridgeW * 0.5) - ridgeW * 0.45;
  col = mbOver(vec4(c1, clamp(inMoss * fillw(dCrevice, 0.06) * mix(0.28, 0.58, S), 0.0, 1.0)), col);

  // 3. Localized blinking firefly light pools cast onto individual moss cushions in c2 (accent).
  float poolRad = 0.14 + 0.10 * G;
  float l1 = exp(-pow(length(p - c1p) / (poolRad * (0.55 + 0.60 * g1)), 2.0)) * g1;
  float l2 = exp(-pow(length(p - c2p) / (poolRad * (0.55 + 0.60 * g2)), 2.0)) * g2;
  float l3 = exp(-pow(length(p - c3p) / (poolRad * (0.55 + 0.60 * g3)), 2.0)) * g3;
  float l4 = exp(-pow(length(p - c4p) / (poolRad * (0.62 + 0.62 * g4)), 2.0)) * g4;
  float l5 = exp(-pow(length(p - c5p) / (poolRad * (0.52 + 0.55 * g5)), 2.0)) * g5;
  float l6 = exp(-pow(length(p - c6p) / (poolRad * (0.52 + 0.55 * g6)), 2.0)) * g6;
  float l7 = exp(-pow(length(p - c7p) / (poolRad * (0.52 + 0.55 * g7)), 2.0)) * g7;
  float spotGlow = clamp(max(max(max(l1, l2), max(l3, l4)), max(max(l5, l6), l7)), 0.0, 1.0);

  // Flat themes draw crisp expanding light-dapple patches on each lit cushion; soft themes draw smooth pools.
  float spotSoft = inMoss * clamp(spotGlow * (0.58 + 0.42 * G), 0.0, 1.0);
  float spotFlat = inMoss * smoothstep(0.32, 0.46, spotGlow * (0.72 + 0.36 * G));
  col = mbOver(vec4(c2, clamp(mix(spotSoft, spotFlat, S), 0.0, 1.0)), col);

  // 4. Tiny glowing moss-spore buds nestled on cushion crowns in c2, brightening as nearby fireflies blink.
  float budR = max(0.030 + 0.020 * G, 0.85 * PIXEL);
  float dBuds = min(
    min(
      min(length(p - (c1p + vec2(0.03, 0.03))) - budR * (0.40 + 0.80 * g1),
          length(p - (c2p + vec2(-0.03, 0.04))) - budR * (0.40 + 0.80 * g2)),
      min(length(p - (c3p + vec2(-0.02, 0.02))) - budR * (0.40 + 0.80 * g3),
          length(p - (c4p + vec2(0.02, 0.03))) - budR * (0.48 + 0.84 * g4))
    ),
    min(
      length(p - (c5p + vec2(0.03, 0.02))) - budR * (0.40 + 0.76 * g5),
      min(length(p - (c6p + vec2(0.02, 0.03))) - budR * (0.40 + 0.76 * g6),
          length(p - (c7p + vec2(-0.03, 0.02))) - budR * (0.40 + 0.76 * g7))
    )
  );
  float budA = inMoss * max(fillw(dBuds, budR * 1.4), (1.0 - S) * EDGE * 0.70 * halo(max(dBuds, 0.0), 0.09 * G) * edgeFade);
  col = mbOver(vec4(c2, clamp(budA, 0.0, 1.0)), col);

  return vec4(inked(col.rgb, dCluster * 1.45), clamp(col.a, 0.0, 1.0));
}`,
});
