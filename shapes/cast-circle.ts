// Shapes for an upright arcane cast circle facing +x: the geometric rune circle and the launched shockwave ring.
import { defineShape } from '../core/define.ts';

/**
 * An upright arcane spell circle in local circular uv coordinates (-1..1). Place it on a foreshortened quad
 * [quad * tilt, quad] so the rotating rims, inscribed star polygons and rune ring face +x in perspective.
 *
 * Set mode = 0 for the geometric structure (outer rim, inner ring, interlocked N-gons, center focus node) and
 * mode = 1 for the ring of varied arcane glyphs, so games can recolour or hide the runes independently.
 */
export const castCircle = defineShape({
  name: 'cast-circle',
  about:
    'An arcane spell circle with outer and inner rims, interlocked star geometry and varied perimeter runes that draw themselves around the circle and dissolve cleanly. mode 0 draws the circle geometry, mode 1 draws only the runes.',
  params: {
    /** Outer rim radius in uv units; leave margin below 1.0 for soft glow bloom. */
    radius: 0.84,
    /** Inner ring radius in uv units; runes sit in the channel between inner and radius. */
    inner: 0.50,
    /** Base stroke half-width in uv units. Animate to 0 to dissolve cleanly without ghosts. */
    width: 0.025,
    /** Vertices of each interlocked polygon inside the inner ring (3 = hexagram, 4 = octagram). */
    sides: 3,
    /** Number of rune glyphs around the perimeter band. Rounded to a whole number. */
    runes: 8,
    /** Rotation in whole turns. Animated from the effect so spin and reduced motion stay exact. */
    turn: 0,
    /** Draw-in progress 0..1: dual arcs trace the circle and ignite each rune as they pass. */
    draw: 1,
    /** Dissolve progress 0..1: unwinds the arcs cleanly at the end so flat/pixel themes never pop. */
    fade: 0,
    /** Peak cast brighten 0..1: pushes lines toward hot c1 and boosts soft glow. */
    flash: 0,
    /** 0 = geometric rims and inscribed star, 1 = rune glyphs only. */
    mode: 0,
    /** 1 = opaque flat-theme drawing (toon/pixel) that disappears cleanly by thinning/unwinding, 0 = soft glowing drawing. */
    solid: 0,
    /** Soft glow halo multiplier. */
    bloom: 1,
    /** Per-play random seed 0..1 for rune variation and draw start angle. */
    seed: 0,
  },
  glsl: `
float ccSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float ccStroke(float d, float w, float pxFloor, float solidMode, float aa) {
  float minW = PIXEL > 0.0 ? 0.002 : (solidMode > 0.5 ? 0.004 : 0.0015);
  float on = step(minW, w);
  float we = max(w, pxFloor);
  if (PIXEL > 0.0) return step(abs(d), we) * on;
  if (solidMode > 0.5) return (1.0 - smoothstep(we - aa, we + aa, abs(d))) * on;
  return stroke(d, we) * on;
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  const float PI = 3.14159265;
  float S = clamp(p_solid, 0.0, 1.0);
  // Uniform early-out only (depends on uniforms, never per-fragment uv, so fwidth derivatives stay exact everywhere).
  if (p_width < 0.0015 || p_draw < 0.001 || p_fade >= 0.999) return vec4(0.0);

  float r = length(uv);
  float rot = TURN * (p_turn + p_seed);
  vec2 q = rot2(-rot) * uv;
  float ang = atan(q.y, q.x);

  // Account for horizontal foreshortening (ASPECT < 1) so vertical sides of the ellipse stay solid in pixel themes.
  float invAsp = 1.0 / max(ASPECT, 0.25);
  vec2 nrm = r > 1e-4 ? uv / r : vec2(1.0, 0.0);
  float pxRadial = PIXEL > 0.0 ? 0.56 * PIXEL * length(vec2(nrm.x * invAsp, nrm.y)) : 0.0;
  float pxIso = PIXEL > 0.0 ? 0.52 * PIXEL * mix(1.0, invAsp, 0.6) : 0.0;
  // Smooth anti-aliasing width computed uniformly from screen-space uv derivatives (never inside a fragment branch).
  float uvPx = max(length(fwidth(uv)) * 0.55, 0.0018);

  // Dual symmetric draw-in arcs racing from one side to close at the opposite side; unwind from the tail during p_fade.
  float arc = abs(ang) / PI;
  float revIn = p_draw >= 0.999 ? 1.0 : mix(smoothstep(p_draw + 0.04, p_draw - 0.02, arc), step(arc, p_draw), S);
  float revOut = p_fade <= 0.001 ? 1.0 : mix(smoothstep(p_fade - 0.04, p_fade + 0.06, arc), step(p_fade, arc), S);
  float reveal = revIn * revOut;
  float tip = (1.0 - smoothstep(0.0, 0.14, abs(arc - p_draw))) * step(0.01, p_draw) * (1.0 - smoothstep(0.92, 1.0, p_draw));

  // Mode 1: Ring of varied arcane rune glyphs between p_inner and p_radius (uniform branch).
  if (p_mode > 0.5) {
    float rRune = 0.5 * (p_radius + p_inner);
    float band = 0.5 * (p_radius - p_inner);
    float K = max(4.0, floor(p_runes + 0.5));
    float cell = TURN / K;
    float k = floor(ang / cell + 0.5);
    float ca = k * cell;
    float slot = mod(k + K * 4.0, K);

    // Reveal each rune as the draw arc reaches it; extinguish runes cleanly in staggered order during dissolve.
    float slotArc = abs(atan(sin(ca), cos(ca))) / PI;
    float rIn = p_draw >= 0.999 ? 1.0 : mix(smoothstep(p_draw + 0.05, p_draw - 0.03, slotArc), step(slotArc, p_draw), S);
    float rOut = p_fade <= 0.001 ? 1.0 : mix(smoothstep(p_fade * 1.15 - 0.05, p_fade * 1.15 + 0.05, slotArc), step(p_fade * 1.15, slotArc), S);
    float rRev = rIn * rOut;

    vec2 rad = vec2(cos(ca), sin(ca));
    vec2 tang = vec2(-rad.y, rad.x);
    float gh = band * 0.62;
    float gw = min(gh * 0.82, rRune * cell * 0.34);
    vec2 lp = vec2(dot(q, tang) / max(gw, 0.01), (dot(q, rad) - rRune) / max(gh, 0.01));

    // Four distinct geometric rune glyphs chosen deterministically per slot and play seed.
    float kind = floor(hash21(vec2(slot + 1.3, floor(p_seed * 89.0) + 0.7)) * 4.0);
    float dg = 10.0;
    if (kind < 0.5) {
      dg = min(ccSeg(lp, vec2(0.0, -0.82), vec2(0.0, 0.82)),
           min(ccSeg(lp, vec2(0.0, 0.78), vec2(0.75, 0.16)),
               ccSeg(lp, vec2(0.0, 0.10), vec2(0.70, -0.48))));
    } else if (kind < 1.5) {
      float dDia = abs(abs(lp.x) * 0.92 + abs(lp.y) * 0.82 - 0.66) * 0.75;
      dg = min(dDia, ccSeg(lp, vec2(0.0, -0.82), vec2(0.0, 0.82)));
    } else if (kind < 2.5) {
      dg = min(ccSeg(lp, vec2(0.0, -0.82), vec2(0.0, 0.82)),
           min(ccSeg(lp, vec2(0.0, 0.0), vec2(0.74, 0.76)),
               ccSeg(lp, vec2(0.0, 0.0), vec2(-0.74, 0.76))));
    } else {
      dg = min(min(ccSeg(lp, vec2(-0.70, 0.76), vec2(0.70, -0.76)),
                   ccSeg(lp, vec2(-0.70, -0.76), vec2(0.70, 0.76))),
               min(ccSeg(lp, vec2(-0.70, 0.76), vec2(0.70, 0.76)),
                   ccSeg(lp, vec2(-0.70, -0.76), vec2(0.70, -0.76))));
    }

    float gScale = min(gw, gh);
    float dRune = dg * gScale;
    float inBand = step(abs(r - rRune), band * 0.88);
    float wRune = p_width * 0.86;
    float cov = ccStroke(dRune, wRune, pxIso, S, uvPx) * inBand * rRev;
    float glowA = (1.0 - S) * EDGE * p_bloom * 0.65 * halo(max(dRune - wRune, 0.0), wRune * 3.0 + 0.03) * inBand * rRev;
    float a = max(cov, glowA * (0.7 + 0.45 * p_flash));
    float hot = clamp(0.25 + 0.65 * p_flash + 0.5 * tip + 0.35 * cov, 0.0, 1.0);
    vec3 col = mix(c0, c1, hot * (1.0 - 0.35 * S) + p_flash * 0.55 * S);
    return vec4(col, a);
  }

  // Mode 0: Geometric spell circle (outer rim, inner ring, interlocked N-gons, center focus node).
  float wOut = p_width * 1.42;
  float wIn = p_width * 0.78;
  float wStar = p_width * 0.72;

  float dOut = abs(r - p_radius);
  float dIn = abs(r - p_inner);

  // Inscribed interlocked N-gons (N = 3 hexagram, 4 octagram, 5 decagram, 6 dodecagram).
  float N = max(3.0, floor(p_sides + 0.5));
  float seg = TURN / N;
  float halfSeg = seg * 0.5;
  float cx = p_inner * cos(halfSeg);
  float cy = p_inner * sin(halfSeg);

  float a1 = mod(ang + halfSeg, seg) - halfSeg;
  vec2 p1 = r * vec2(cos(a1), sin(a1));
  float dPoly1 = length(vec2(p1.x - cx, max(abs(p1.y) - cy, 0.0)));

  float a2 = mod(ang + seg, seg) - halfSeg;
  vec2 p2 = r * vec2(cos(a2), sin(a2));
  float dPoly2 = length(vec2(p2.x - cx, max(abs(p2.y) - cy, 0.0)));

  float dStar = min(dPoly1, dPoly2);

  // Small central focus ring (skipped in chunky pixel mode so the hexagram interior stays airy and legible).
  float rCore = p_inner * 0.24;
  float dCore = abs(r - rCore);

  // Inner geometry draws slightly behind the outer rim and dissolves slightly ahead of it.
  float inDraw = clamp((p_draw - 0.14) / 0.86, 0.0, 1.0);
  float inFade = clamp(p_fade * 1.35, 0.0, 1.0);
  float inRevIn = inDraw >= 0.999 ? 1.0 : mix(smoothstep(inDraw + 0.05, inDraw - 0.03, arc), step(arc, inDraw), S);
  float inRevOut = inFade <= 0.001 ? 1.0 : mix(smoothstep(inFade - 0.05, inFade + 0.05, arc), step(inFade, arc), S);
  float inRev = inRevIn * inRevOut;
  float coreRev = smoothstep(0.55, 0.95, p_draw) * (1.0 - smoothstep(0.15, 0.55, p_fade)) * step(PIXEL, 0.035);

  float cOut = ccStroke(dOut, wOut, pxRadial, S, uvPx) * reveal;
  float cIn = ccStroke(dIn, wIn, pxRadial * 0.9, S, uvPx) * reveal * step(pxIso, 0.17);
  float cStar = ccStroke(dStar, wStar, pxIso * 0.9, S, uvPx) * inRev * step(pxIso, 0.12);
  float cCore = ccStroke(dCore, wIn * 0.9, pxRadial, S, uvPx) * coreRev;

  // Soft arcane bloom on glowing themes, fading cleanly inside the quad so edges never clip.
  float quadFade = 1.0 - smoothstep(0.86, 0.98, r);
  float gOut = halo(max(dOut - wOut, 0.0), wOut * 3.0 + 0.055) * reveal;
  float gIn = halo(max(dIn - wIn, 0.0), wIn * 2.6 + 0.04) * reveal * 0.65;
  float gStar = halo(max(dStar - wStar, 0.0), wStar * 2.6 + 0.04) * inRev * 0.65;
  float gCore = halo(max(dCore - wIn, 0.0), 0.09) * coreRev * (0.65 + 0.6 * p_flash);
  float bloomA = (1.0 - S) * EDGE * p_bloom * (0.62 + 0.48 * p_flash) * max(max(gOut, gIn), max(gStar, gCore)) * quadFade;

  // Faint luminous energy veil inside the circle at peak flash on soft themes only.
  float veilA = (1.0 - S) * EDGE * (0.07 + 0.20 * p_flash) * smoothstep(p_radius, 0.0, r) * inRev * (1.0 - p_fade);

  float solidCov = max(max(cOut, cIn), max(cStar, cCore));
  float a = max(solidCov, max(bloomA, veilA));

  // Colouring: c0 primary body, c2 secondary depth on inner star, c1 hot core on center & flash & draw tips.
  float hotRim = 1.0 - clamp(dOut / max(wOut, 0.002), 0.0, 1.0);
  vec3 outerCol = mix(c0, c1, clamp(hotRim * (0.55 * (1.0 - S) + 0.3 * S) + 0.6 * p_flash + 0.65 * tip, 0.0, 1.0));
  vec3 starCol = mix(mix(c0, c2, 0.35), c1, clamp(0.35 * (1.0 - S) + 0.65 * p_flash, 0.0, 1.0));
  vec3 coreCol = mix(c0, c1, clamp(0.55 + 0.45 * p_flash, 0.0, 1.0));

  vec3 col = mix(c0, outerCol, cOut);
  col = mix(col, starCol, cStar * (1.0 - cOut));
  col = mix(col, mix(c0, c1, 0.4 + 0.5 * p_flash), cIn * (1.0 - cOut));
  col = mix(col, coreCol, cCore);

  // Crisp ink outline on the outer rim only (scaled so thin rims never turn all ink).
  float dRimSigned = dOut - max(wOut, pxRadial);
  float inkD = dRimSigned * max(1.0, 0.065 / max(wOut, 1e-4));
  vec3 rimInked = inked(col, inkD);
  col = mix(col, rimInked, cOut);

  return vec4(col, a);
}`,
});

/**
 * The upright shockwave ring that detaches from the cast circle and flies forward along +x.
 * Breaks into four receding energy arcs as it dissipates so toon and pixel themes dissolve smoothly without popping.
 */
export const castRing = defineShape({
  name: 'cast-ring',
  about:
    'A crisp foreshortened shockwave ring with four energy crests that flies forward along +x and breaks into receding arcs as it dissipates.',
  params: {
    radius: 0.78,
    width: 0.05,
    /** 0 = unbroken ring, 1 = broken into vanishing arcs at the four crests. */
    breakup: 0,
    flash: 0.5,
    solid: 0,
    bloom: 1,
    turn: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  // Uniform early-out only so fwidth derivatives never see non-uniform control flow.
  if (p_width < 0.0015 || p_breakup >= 0.999) return vec4(0.0);

  float r = length(uv);
  float invAsp = 1.0 / max(ASPECT, 0.25);
  vec2 nrm = r > 1e-4 ? uv / r : vec2(1.0, 0.0);
  float pxRadial = PIXEL > 0.0 ? 0.56 * PIXEL * length(vec2(nrm.x * invAsp, nrm.y)) : 0.0;
  float uvPx = max(length(fwidth(uv)) * 0.55, 0.0018);

  // Four-fold energy crests: as breakup advances from 0 to 1, gaps open between crests until the arcs vanish cleanly.
  float ang = atan(uv.y, uv.x) - TURN * p_turn;
  float crest = 0.5 + 0.5 * cos(ang * 4.0);
  float arcMask = p_breakup <= 0.001 ? 1.0
                : mix(smoothstep(p_breakup - 0.08, p_breakup + 0.08, crest), step(p_breakup, crest), S);

  // Main outer wave ring and a tight secondary echo ring just behind it.
  float dMain = abs(r - p_radius);
  float dEcho = abs(r - p_radius * 0.84);

  float wMain = p_width * (0.82 + 0.36 * crest);
  float wEcho = p_width * 0.42 * (1.0 - p_breakup);

  float minW = PIXEL > 0.0 ? 0.002 : (S > 0.5 ? 0.004 : 0.0015);
  float weM = max(wMain, pxRadial);
  float weE = max(wEcho, pxRadial * 0.85);

  float cMain = (PIXEL > 0.0 ? step(dMain, weM)
              : (S > 0.5 ? 1.0 - smoothstep(weM - uvPx, weM + uvPx, dMain) : stroke(dMain, weM))) * step(minW, wMain) * arcMask;
  float cEcho = (PIXEL > 0.0 ? step(dEcho, weE)
              : (S > 0.5 ? 1.0 - smoothstep(weE - uvPx, weE + uvPx, dEcho) : stroke(dEcho, weE))) * step(minW, wEcho) * 0.7 * arcMask * step(PIXEL, 0.08);

  float quadFade = 1.0 - smoothstep(0.86, 0.98, r);
  float glowA = (1.0 - S) * EDGE * p_bloom * 0.7 * halo(max(dMain - weM, 0.0), weM * 3.5 + 0.07) * quadFade * arcMask;

  float cov = max(cMain, cEcho);
  float a = max(cov, glowA);

  float hot = (1.0 - clamp(dMain / max(weM, 0.002), 0.0, 1.0)) * (0.6 + 0.4 * crest);
  vec3 col = mix(c0, c1, clamp(hot * (0.75 - 0.3 * S) + 0.45 * p_flash, 0.0, 1.0));
  col = mix(mix(c0, c2, 0.3), col, max(cMain, 1.0 - cEcho));

  float dSigned = dMain - weM;
  float inkD = dSigned * max(1.0, 0.065 / max(weM, 1e-4));
  col = mix(col, inked(col, inkD), cMain);

  return vec4(col, a);
}`,
});
