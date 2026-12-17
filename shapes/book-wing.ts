// Open magical book and blinking feathered wings shapes for arcane.book-wing-blink.
// Both shapes build clean SDF silhouettes with solid flat/pixel coverage (zero half-alpha ghosting)
// and soft outer bloom gated by EDGE for neon and soft styles.
import { defineShape } from '../core/define.ts';

/**
 * An open magical book seen from a slight front elevation.
 * `c0` paints the illuminated open pages, `c1` the outer covers, spine shadow and page-block edges,
 * and `c2` the glowing central spine seam, page runes and magic trim.
 * Animate `open` (0..1) to unfold/close cleanly, `glow` (0..1) for spine illumination, and `flutter` (0..1) for page lift.
 */
export const openBook = defineShape({
  name: 'open-book',
  about: 'An open magical book with arched pages, covers, spine seam and glowing runes.',
  params: {
    /** Opening progress 0 (closed/gone) to 1 (fully spread). */
    open: 1,
    /** Spine and rune illumination intensity, 0..1. */
    glow: 0.85,
    /** Subtle upward page arch and flutter lift, 0..1. */
    flutter: 0.4,
  },
  glsl: `vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.015) return vec4(0.0);

  // Smooth horizontal spread and bold open-book silhouette with generous quad border margin.
  float hw = mix(0.09, 0.72, op);
  float ax = abs(uv.x);
  float t = clamp(ax / max(hw, 0.04), 0.0, 1.0);

  // Outer cover board: unmistakable open-book V base angled upward toward the corners.
  float coverBaseY = -0.30 + 0.16 * t;
  float coverBot = coverBaseY - 0.12 * op;
  float coverTop = coverBaseY + 0.09 * op;
  vec2 dCovV = vec2(ax - (hw + 0.06 * op), max(uv.y - coverTop, coverBot - uv.y));
  float dCover = length(max(dCovV, vec2(0.0))) + min(max(dCovV.x, dCovV.y), 0.0) - 0.025;

  // Arched open page block resting proudly on top of the cover boards.
  float arch = sin(t * 3.14159265) * (0.25 + 0.11 * p_flutter) * op;
  float curlLift = 0.045 * sin(t * 6.2831853 - 0.4) * p_flutter * op;
  float pageBot = coverBaseY + 0.02;
  float pageTop = coverBaseY + (0.31 + arch + curlLift) * op;
  vec2 dPagV = vec2(ax - hw, max(uv.y - pageTop, pageBot - uv.y));
  float dPages = length(max(dPagV, vec2(0.0))) + min(max(dPagV.x, dPagV.y), 0.0) - 0.024;

  // Central rounded spine clasp under the crease.
  vec2 spP = vec2(ax, uv.y - (-0.34));
  float dSpine = length(spP * vec2(1.35, 1.1)) - 0.115 * op;

  float dBody = min(min(dCover, dPages), dSpine);
  float bodyA = fillw(dBody, 0.45);

  // Soft outer aura around the open book in soft themes, tapered cleanly inside the quad.
  float quadFade = 1.0 - smoothstep(0.76, 0.96, max(abs(uv.x), abs(uv.y)));
  float haloA = EDGE * (0.34 + 0.48 * p_glow) * halo(max(dBody, 0.0), 0.20) * quadFade * op;

  // Determine whether fragment is on the illuminated pages or the outer cover/spine.
  float onPages = fillw(dPages, 0.16);
  float pageH = clamp((uv.y - pageBot) / max(pageTop - pageBot, 0.05), 0.0, 1.0);

  // Page-edge stack lines near the lower front edge of the page block.
  float edgeBand = step(0.06, pageH) * (1.0 - step(0.30, pageH));
  float edgeLines = edgeBand * smoothstep(0.32, 0.72, abs(sin(pageH * 30.0)));

  // Glowing arcane text / rune bands across both open pages.
  float runeZone = step(0.14, t) * (1.0 - step(0.84, t)) * step(0.40, pageH) * (1.0 - step(0.86, pageH));
  float lineIdx = floor(pageH * 12.0);
  float dash = step(0.24, fract(t * 4.8 + hash21(vec2(lineIdx, 3.1)) * 0.7));
  float runeStripes = runeZone * smoothstep(0.52, 0.80, abs(sin(pageH * 24.0))) * dash;

  // Bright central spine crease seam radiating light upward between the two pages.
  float creaseW = max(0.065 * op, 1.3 * PIXEL);
  float crease = fillw(ax - creaseW, 0.14) * step(coverBaseY - 0.04, uv.y) * (1.0 - step(pageTop + 0.04, uv.y));
  float topRim = fillw(abs(uv.y - pageTop) - max(0.038, PIXEL), 0.14) * step(ax, hw + 0.02);

  // Cover colour: rich c1 with c2 trim on the outer spine clasp.
  vec3 coverRgb = mix(c1, c2, fillw(dSpine + 0.04, 0.15) * 0.88 * p_glow);
  // Page colour: bright c0 with c1 edge shadow/stacking and glowing c2 runes & spine seam.
  vec3 pageRgb = mix(c0, c1, clamp((1.0 - pageH) * 0.22 + edgeLines * 0.50, 0.0, 0.58));
  pageRgb = mix(pageRgb, c2, clamp(runeStripes * 0.85 * p_glow + crease * (0.72 + 0.28 * p_glow) + topRim * 0.65 * p_glow, 0.0, 1.0));

  vec3 col = mix(coverRgb, pageRgb, onPages);
  vec3 bodyRgb = inked(col, dBody);

  float cov = clamp(max(bodyA, haloA), 0.0, 1.0);
  vec3 auraRgb = mix(c0, c2, clamp(0.45 + 0.45 * p_glow, 0.0, 1.0));
  vec3 finalRgb = mix(auraRgb, bodyRgb, clamp(bodyA / max(cov, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, cov);
}`,
});

/**
 * Twin luminous feathered wings with 6 fanned primary feathers per side and crisp teleport-blink phase slicing.
 * `c0` paints the primary feathers, `c1` the inner covert layer & wing-arm structure, and `c2` the glowing tips,
 * central crest and blink phase flash.
 */
export const blinkWings = defineShape({
  name: 'blink-wings',
  about: 'A pair of feathered wings with fanned pinions and crisp teleport-blink phase dissolve.',
  params: {
    /** Wing unfurl span, 0 (closed) to 1 (wide open). */
    spread: 1,
    /** Wingbeat tip sweep, -1 (downstroke) to 1 (upstroke). */
    flap: 0.25,
    /** Blink/teleport phase dissolve, 0 (solid) to 1 (blinked out). */
    blink: 0,
    /** Afterimage echo mode: 0 for full solid wings, 1 for sleeker spectral echo silhouette. */
    echo: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sp = clamp(p_spread, 0.0, 1.0);
  float bl = clamp(p_blink, 0.0, 1.0);
  if (sp <= 0.02 || bl >= 0.96) return vec4(0.0);

  // Mirror horizontally for twin symmetrical wings, scaled cleanly inside the quad so tips & halo never clip borders.
  vec2 q = vec2(abs(uv.x), uv.y) * 1.32;

  // Subtle horizontal stretch + vertical pinch right as a blink snaps.
  float bx = 1.0 + 0.12 * bl;
  float by = max(0.20, 1.0 - 0.52 * bl * bl);
  vec2 p = vec2(q.x / bx, q.y / by);

  float echoSlim = mix(1.0, 0.74, clamp(p_echo, 0.0, 1.0));

  // Build 6 lush fanned primary/secondary feathers per wing from inner covert to outer soaring pinion.
  float dWing = 10.0;
  float tipWeight = 0.0;
  float covertWeight = 0.0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i) / 5.0;
    // Shoulder anchor climbs along the curved wing arm.
    vec2 a = vec2(
      (0.06 + 0.30 * fi) * sp,
      -0.16 + 0.25 * sin(fi * 2.15) * sp + 0.08 * p_flap * fi
    );
    // Feather direction fans from downward-outward (inner) to sweeping wide-upward (outer pinion).
    float ang = mix(-0.82, 0.48, fi) + p_flap * mix(0.08, 0.44, fi * fi);
    float len = mix(0.34, 0.68, pow(fi, 0.72)) * sp;
    vec2 b = a + vec2(cos(ang), sin(ang)) * len;

    vec2 ab = b - a;
    float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
    // Fuller, sculpted mid-feather tapering cleanly to a crisp point at the tip.
    float w = mix(0.098, 0.122, fi) * (0.48 + 0.52 * sp) * echoSlim;
    float profile = pow(sin(clamp(h * 0.88 + 0.08, 0.0, 1.0) * 3.14159265), 0.72);
    float df = length(p - (a + ab * h)) - max(w * profile, 0.015);

    // Smooth union near the shoulder keeps the wing coherent while preserving crisp separated feather tips.
    float k = 0.065 * (1.0 - 0.68 * h);
    float hmix = clamp(0.5 + 0.5 * (dWing - df) / max(k, 0.001), 0.0, 1.0);
    dWing = mix(dWing, df, hmix) - k * hmix * (1.0 - hmix);

    // Track feather tip and inner covert colour masks.
    float inF = step(df, 0.035);
    tipWeight = max(tipWeight, inF * smoothstep(0.45, 0.90, h));
    covertWeight = max(covertWeight, inF * (1.0 - smoothstep(0.14, 0.44, h)));
  }

  // Leading-edge wing arm & central shoulder crest linking both wings cleanly.
  vec2 armA = vec2(0.02, -0.12);
  vec2 armB = vec2(0.40 * sp, 0.12 * sp + 0.10 * p_flap);
  vec2 armAB = armB - armA;
  float ah = clamp(dot(p - armA, armAB) / max(dot(armAB, armAB), 0.0001), 0.0, 1.0);
  float dArm = length(p - (armA + armAB * ah)) - (0.108 * (1.0 - 0.34 * ah) * sp * echoSlim);
  float dCrest = length(vec2(p.x * 1.35, p.y + 0.11)) - 0.12 * sp * echoSlim;

  float d = min(dWing, min(dArm, dCrest));

  // Crisp horizontal teleport-blink slice bands as p_blink approaches 1 (solid geometry, zero grey ghost).
  float bandFreq = 4.0;
  float bandPhase = fract((p.y + 0.65) * bandFreq + bl * 1.35);
  float bandHalf = max(0.0, 0.5 - 0.52 * bl);
  float dSlice = (abs(bandPhase - 0.5) - bandHalf) / bandFreq;
  float blinking = step(0.04, bl);
  float dFinal = mix(d, max(d, dSlice), blinking);

  // Use fillw(dFinal, 0.34) so narrow feathers reach full luminous brightness in soft neon themes too.
  float bodyA = fillw(dFinal, 0.34);

  // Soft outer glow halo in soft themes, tapered cleanly inside the quad borders.
  float quadFade = 1.0 - smoothstep(0.76, 0.96, max(abs(uv.x), abs(uv.y)));
  float haloA = EDGE * (0.42 + 0.38 * bl) * halo(max(dFinal, 0.0), 0.19) * quadFade * (1.0 - bl);

  // Paint with all three colour roles:
  // c0 = radiant primary feathers, c1 = sculpted inner covert shoulder & arm depth, c2 = luminous tips, crest & blink flash.
  float armMask = fillw(dArm - 0.01, 0.16);
  float crestMask = fillw(dCrest + 0.02, 0.14);
  float radialOuter = smoothstep(0.28 * sp, 0.84 * sp, length(p));
  vec3 col = mix(c0, c1, clamp(max(covertWeight * 0.65, armMask * 0.72), 0.0, 0.76));
  col = mix(col, c2, clamp(tipWeight * 0.78 + radialOuter * 0.34 + crestMask * 0.90 + bl * 0.68, 0.0, 1.0));

  // In echo mode, shift weight strongly toward c1/c2 so afterimages contrast vividly against the main wings.
  col = mix(col, mix(c1, c2, clamp(tipWeight * 0.70 + 0.30, 0.0, 1.0)), clamp(p_echo, 0.0, 1.0) * 0.68);

  vec3 bodyRgb = inked(col, dFinal);
  float cov = clamp(max(bodyA, haloA), 0.0, 1.0);
  vec3 auraRgb = mix(c0, c2, clamp(0.42 + 0.50 * bl, 0.0, 1.0));
  vec3 finalRgb = mix(auraRgb, bodyRgb, clamp(bodyA / max(cov, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, cov);
}`,
});
