// Shape for earth.clay-golem-drying-cracks: a chiseled clay golem bust (head, broad shoulders & chest)
// whose glossy wet-clay patches dim one by one as dusk air dries the surface and jagged drying cracks spread.
import { defineShape } from '../core/define.ts';

/**
 * Sculpted clay golem bust (`space: 'view'`): heavy clay head, broad shoulders and tapered chest (`c2`),
 * staggered glossy wet-clay sheen patches (`c1`) that shrink and dull patch-by-patch as `dry` rises
 * from 0 to 1, and a branching network of hairline drying cracks (`c0`) spreading across the dried
 * matte surface. Padded inward inside -1..1 with edgeFade so it never clips the quad border.
 */
export const clayGolemShell = defineShape({
  name: 'clay-golem-shell',
  about:
    'A sculpted clay golem bust (head, shoulders and chest): c0 branching hairline drying cracks and bevel highlights, ' +
    'c1 glossy wet-clay sheen patches dimming patch-by-patch, c2 matte clay body. Pass solid: 1 on flat themes.',
  params: {
    /** Drying progress 0..1: 0 is freshly glistening wet clay, 1 is matte and fractured. */
    dry: 0.4,
    /** Strength of the wet clay glossy sheen patches (0.25..1.5). */
    sheen: 0.95,
    /** Number of glossy wet patches across head, chest and shoulders (2..6). */
    patches: 5,
    /** Reach of the branching hairline drying cracks across the body (0.35..1.35). */
    spread: 0.95,
    /** Width multiplier for the drying crack seams (0.55..1.65). */
    crackW: 1.0,
    /** Per-play seed phase in 0..1 for subtle patch/crack variation. */
    phase: 0,
    /** 1 draws crisp opaque flat-style clay bands; 0 draws soft glowing wet/dry clay. */
    solid: 0,
  },
  glsl: `
float cgSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 cgOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float cgSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
float cgBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
float cgWetPatch(vec2 p, vec2 c, vec2 rad, float dryVal, float order, float idx, float count) {
  float onPatch = step(idx, count + 0.25);
  // Staggered patch-by-patch dimming: earlier patches dull first, last patches hold a thin gleam longer.
  float tStart = order * 0.42;
  float wetness = clamp(1.0 - smoothstep(tStart, tStart + 0.46, dryVal), 0.0, 1.0) * onPatch;
  vec2 q = (p - c) / max(rad * (0.38 + 0.62 * wetness), vec2(0.02));
  float ang = atan(q.y, q.x);
  float organic = 1.0 + 0.11 * sin(ang * 3.0 + idx * 2.1) + 0.06 * cos(ang * 5.0 - idx * 1.7);
  float d = (length(q) - organic) * min(rad.x, rad.y);
  return mix(1.0, d, step(0.04, wetness)) + (1.0 - wetness) * 0.09;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float D = clamp(p_dry, 0.0, 1.0);
  float SH = clamp(p_sheen, 0.2, 1.6);
  float PC = clamp(p_patches, 2.0, 6.0);
  float SP = clamp(p_spread, 0.3, 1.4);
  float CW = clamp(p_crackW, 0.5, 1.75);
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, length(uv));

  // Pad inside -1..1 so chiseled shoulders and soft aura never touch quad borders.
  vec2 p = rot2((p_phase - 0.5) * 0.12) * (uv * 1.16);

  // Sculpted clay golem bust: heavy chiseled head + broad rounded shoulders + tapered solid torso base.
  vec2 pt = p;
  pt.x *= 1.0 + 0.24 * clamp(-p.y + 0.15, 0.0, 0.85);
  float dTorso = cgBox(pt - vec2(0.0, -0.14), vec2(0.56, 0.48), 0.13);
  float dLeftSh = cgBox(p - vec2(-0.52, 0.06), vec2(0.24, 0.28), 0.15);
  float dRightSh = cgBox(p - vec2(0.52, 0.06), vec2(0.24, 0.28), 0.15);
  float dHead = cgBox(p - vec2(0.0, 0.49), vec2(0.26, 0.23), 0.11);
  float dBody = cgSmin(cgSmin(dTorso, dLeftSh, 0.10), dRightSh, 0.10);
  dBody = cgSmin(dBody, dHead, 0.08);
  // Subtle hand-molded clay surface undulation (suppressed at the flat bottom pedestal edge).
  float angB = atan(p.y, p.x);
  float flatFoot = smoothstep(-0.62, -0.38, p.y);
  dBody += flatFoot * (0.013 * sin(angB * 7.0 + p_phase * 6.2831853) + 0.008 * cos(angB * 11.0));
  float inBody = fill(dBody);

  // 1. Matte sculpted clay body base in c2.
  float baseA = max(
    inBody * mix(0.85, 1.0, S),
    (1.0 - S) * EDGE * 0.56 * halo(max(dBody, 0.0), 0.13) * edgeFade
  );
  vec4 col = vec4(c2, clamp(baseA, 0.0, 1.0));

  // Chiseled clay brow/eye hollows and chest bevel rim in c0 so the golem reads immediately.
  float rimW = max(0.036, 0.85 * PIXEL);
  float dRim = abs(dBody + rimW * 0.55) - rimW * 0.5;
  float chestFacet = abs(cgBox(pt - vec2(0.0, -0.12), vec2(0.34, 0.26), 0.08)) - max(0.018, 0.55 * PIXEL);
  float eyeL = cgBox(p - vec2(-0.10, 0.51), vec2(0.055, 0.028), 0.016);
  float eyeR = cgBox(p - vec2(0.10, 0.51), vec2(0.055, 0.028), 0.016);
  float dEyes = min(eyeL, eyeR);
  float bevelCov = max(fillw(dRim, 0.08) * (0.46 + 0.38 * D), inBody * fillw(chestFacet, 0.07) * (0.30 + 0.26 * D));
  col = cgOver(vec4(c0, clamp(bevelCov * mix(0.76, 0.92, S), 0.0, 1.0)), col);

  // 2. Glossy wet-clay sheen patches across shoulders, chest & brow in c1 (dimming patch-by-patch as dusk dries clay).
  float wp1 = cgWetPatch(p, vec2(-0.48, 0.14), vec2(0.24, 0.18), D, 0.05, 1.0, PC);
  float wp2 = cgWetPatch(p, vec2(0.46, 0.12), vec2(0.24, 0.18), D, 0.28, 2.0, PC);
  float wp3 = cgWetPatch(p, vec2(-0.12, 0.06), vec2(0.28, 0.18), D, 0.50, 3.0, PC);
  float wp4 = cgWetPatch(p, vec2(0.18, -0.24), vec2(0.26, 0.17), D, 0.72, 4.0, PC);
  float wp5 = cgWetPatch(p, vec2(-0.22, -0.32), vec2(0.24, 0.16), D, 0.90, 5.0, PC);
  float wp6 = cgWetPatch(p, vec2(0.00, 0.58), vec2(0.21, 0.12), D, 0.38, 6.0, PC);
  float dWet = min(min(wp1, wp2), min(min(wp3, wp4), min(wp5, wp6)));
  float wetFade = clamp((1.0 - 0.78 * smoothstep(0.32, 0.98, D)) * (0.58 + 0.50 * SH), 0.0, 1.0);
  float wetSoft = inBody * max(fill(dWet) * wetFade, EDGE * 0.55 * halo(max(dWet, 0.0), 0.09) * wetFade * edgeFade);
  float wetFlat = inBody * fill(dWet) * step(0.15, wetFade);
  col = cgOver(vec4(c1, clamp(mix(wetSoft, wetFlat, S), 0.0, 1.0)), col);

  // Crisp curved glossy highlight streak inside active wet patches in c1 (stronger at high sheenStrength).
  float dSpec1 = cgSeg(p, vec2(-0.58, 0.20), vec2(-0.38, 0.16)) - max(0.028 * SH, 0.78 * PIXEL);
  float dSpec2 = cgSeg(p, vec2(0.36, 0.18), vec2(0.56, 0.14)) - max(0.028 * SH, 0.78 * PIXEL);
  float dSpec3 = cgSeg(p, vec2(-0.24, 0.10), vec2(0.00, 0.06)) - max(0.026 * SH, 0.78 * PIXEL);
  float specMask = inBody * fill(dWet - 0.02) * (1.0 - smoothstep(0.45, 0.96, D));
  float dSpec = min(dSpec1, min(dSpec2, dSpec3));
  col = cgOver(vec4(c1, clamp(specMask * fillw(dSpec, 0.08) * clamp(0.45 + 0.55 * SH, 0.0, 1.0), 0.0, 1.0)), col);

  // Sculpted golem eyes glint softly in c1/c0 so the head reads unmistakably across every theme.
  float eyeA = inBody * max(fillw(dEyes, 0.06), (1.0 - S) * EDGE * 0.85 * halo(max(dEyes, 0.0), 0.07) * edgeFade);
  col = cgOver(vec4(c1, clamp(eyeA * (0.75 + 0.25 * SH), 0.0, 1.0)), col);

  // 3. Branching hairline drying cracks opening across the clay chest, shoulders & brow in pure c0.
  float crackGrow = clamp(smoothstep(0.12, 0.76, D) * SP, 0.0, 1.35);
  float reach = clamp(crackGrow, 0.0, 1.0);
  float reach2 = clamp((crackGrow - 0.18) / 0.82, 0.0, 1.0);
  // Central zigzag spine crack + jagged shoulder, flank & brow branches that lengthen progressively.
  vec2 k0 = vec2(0.02, 0.28);
  vec2 k1 = mix(k0, vec2(-0.10, -0.02), reach);
  vec2 k2 = mix(k1, vec2(0.09, -0.28), reach);
  vec2 k3 = mix(k2, vec2(-0.06, -0.58), reach2);
  // Brow & collar hairline crack
  vec2 b1 = mix(k0, vec2(-0.12, 0.44), reach2);
  // Left shoulder & flank branches
  vec2 l1 = mix(k1, vec2(-0.38, 0.14), reach);
  vec2 l2 = mix(l1, vec2(-0.68, 0.06), reach2);
  vec2 l3 = mix(k2, vec2(-0.36, -0.44), reach2);
  // Right shoulder & flank branches
  vec2 r1 = mix(k0, vec2(0.36, 0.16), reach);
  vec2 r2 = mix(r1, vec2(0.66, 0.02), reach2);
  vec2 r3 = mix(k2, vec2(0.40, -0.38), reach2);

  float wMain = max((0.026 + 0.020 * D) * CW, 0.90 * PIXEL);
  float wSub = max((0.020 + 0.015 * D) * CW, 0.78 * PIXEL);
  float dcMain = min(cgSeg(p, k0, k1), min(cgSeg(p, k1, k2), cgSeg(p, k2, k3))) - wMain;
  float dcBrow = cgSeg(p, k0, b1) - wSub;
  float dcLeft = min(cgSeg(p, k1, l1), min(cgSeg(p, l1, l2), cgSeg(p, k2, l3))) - wSub;
  float dcRight = min(cgSeg(p, k0, r1), min(cgSeg(p, r1, r2), cgSeg(p, k2, r3))) - wSub;
  float dCracks = min(min(dcMain, dcBrow), min(dcLeft, dcRight));

  float crackVis = smoothstep(0.08, 0.30, D) * step(0.04, reach);
  float crackSoft = inBody * crackVis * max(fillw(dCracks, wMain * 2.2), EDGE * 0.92 * halo(max(dCracks, 0.0), 0.08 * CW) * edgeFade);
  float crackFlat = inBody * crackVis * fillw(dCracks, wMain * 1.6);
  col = cgOver(vec4(c0, clamp(mix(crackSoft, crackFlat, S), 0.0, 1.0)), col);

  return vec4(inked(col.rgb, dBody * 1.65), clamp(col.a, 0.0, 1.0));
}`,
});
