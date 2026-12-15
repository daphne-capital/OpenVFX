// Arcane rune ring: a magical circle with an inscribed geometric polygon and alternating arcane rune sigils
// around its rim. Supports both soft-light themes (solid: 0) and flat/pixel themes (solid: 1), where it leaves
// cleanly by thinning and shrinking rather than fading into a ghost or checkerboard.
import { defineShape } from '../core/define.ts';

export const runeRing = defineShape({
  name: 'rune-ring',
  about:
    'An arcane magic ring with an inscribed polygon and alternating rune sigils round its rim: c0 ring body, c1 hot core, c2 rune and glyph accent.',
  params: {
    /** Outer ring radius, as a fraction of the quad half-size. Leave room outside for the glow. */
    radius: 0.72,
    /** Outer ring band width, as a fraction of the quad half-size. */
    width: 0.09,
    /** Number of rune sigils and polygon vertices round the ring; rounded to a whole number >= 3. */
    runes: 6,
    /** Size of each rune sigil, as a fraction of the quad half-size. */
    runeSize: 0.095,
    /** Thickness multiplier for the inscribed polygon; 0 leaves it out. */
    inner: 0.7,
    /** Rotation angle of the ring and runes, in radians. */
    spin: 0,
    /** Glow strength on soft themes. */
    bloom: 1,
    /** 1 for flat/pixel themes with no see-through paint; 0 for soft themes. */
    solid: 0,
    /** 1 is normal colours; 0 flashes everything hot c1 at contact. */
    tone: 1,
  },
  glsl: `
vec4 runeOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float R = p_radius;
  float w = p_width * 0.5;
  float N = max(3.0, floor(p_runes + 0.5));
  float sector = TURN / N;
  float halfS = sector * 0.5;

  // Fold angle into [-halfS, halfS] around the nearest rune vertex.
  float shifted = ang - p_spin + halfS;
  float idx = floor(shifted / sector);
  float a = mod(shifted, sector) - halfS;
  float odd = mod(idx + 64.0, 2.0);

  // Outer arcane ring. On flat themes cut off cleanly once thinner than ~1 px (0.55 art px in pixel themes).
  float dRing = abs(r - R) - w;
  float minRingW = PIXEL > 0.0 ? 0.55 * PIXEL : 1.05 * px;
  float ringOn = step(mix(1e-4, minRingW, S), w);
  float ringSoft = max(fill(dRing), EDGE * p_bloom * 0.65 * halo(max(dRing, 0.0), p_width * 2.0 + 0.045) * (1.0 - smoothstep(0.84, 1.0, r)));
  float wFlat = max(w, 0.75 * PIXEL);
  float aaRing = 0.65 * fwidth(r) + 1e-5;
  float ringFlat = PIXEL > 0.0 ? stroke(r - R, wFlat) : 1.0 - smoothstep(wFlat - aaRing, wFlat + aaRing, abs(r - R));
  float ringA = mix(ringSoft, ringFlat, S) * ringOn;
  float hotRing = 1.0 - clamp(abs(r - R) / max(w, 1e-4), 0.0, 1.0);
  vec3 ringC = mix(c0, c1, hotRing * mix(0.78, 0.5, S));

  // Inscribed regular N-gon touching the inside of the ring.
  float rPoly = R * 0.90;
  float ap = rPoly * cos(halfS);
  float hs = rPoly * sin(halfS);
  vec2 q = vec2(r * cos(a), abs(r * sin(a)));
  float dPolyRaw = length(q - vec2(ap, clamp(q.y, 0.0, hs)));
  float pw = p_width * 0.36 * p_inner;
  float dPoly = dPolyRaw - pw;
  float minPolyW = PIXEL > 0.0 ? 0.6 * PIXEL : 1.2 * px;
  float polyOn = step(mix(1e-3, minPolyW, S), pw);
  float polySoft = max(fillw(dPoly, max(pw * 2.6, 0.04)), EDGE * p_bloom * 0.45 * halo(max(dPoly, 0.0), pw * 2.4 + 0.03));
  float pwFlat = max(pw, 0.75 * PIXEL);
  float aaPoly = 0.65 * fwidth(dPolyRaw) + 1e-5;
  float polyFlat = PIXEL > 0.0 ? stroke(dPolyRaw, pwFlat) : 1.0 - smoothstep(pwFlat - aaPoly, pwFlat + aaPoly, dPolyRaw);
  float polyA = mix(polySoft, polyFlat, S) * polyOn;
  vec3 polyC = mix(c2, c1, mix(0.22, 0.15, S));

  // Alternating arcane rune sigils positioned on the ring's N vertices.
  vec2 lp = vec2(r * cos(a) - R, r * sin(a));
  float rs = p_runeSize;
  // Even: elongated four-point arcane crystal diamond.
  float dDiamond = (abs(lp.x) * 0.74 + abs(lp.y) * 1.18) - rs;
  // Odd: compact lozenge with twin radial arcane bars.
  float dCore = (abs(lp.x) * 0.92 + abs(lp.y) * 1.08) - rs * 0.80;
  float dBar = max(abs(lp.x - rs * 0.58) - rs * 0.32, abs(lp.y) - rs * 0.22);
  float dGlyph = min(dCore, dBar);
  float dRune = mix(dDiamond, dGlyph, step(0.5, odd));
  float minRuneS = PIXEL > 0.0 ? 0.75 * PIXEL : 1.2 * px;
  float runeOn = step(mix(1e-4, minRuneS, S), rs);
  float aaRune = 0.65 * fwidth(dRune) + 1e-5;
  float runeFlat = PIXEL > 0.0 ? fillw(dRune, max(rs * 2.2, 0.05)) : 1.0 - smoothstep(-aaRune, aaRune, dRune);
  float runeSoft = max(fillw(dRune, max(rs * 2.2, 0.05)), EDGE * p_bloom * 0.58 * halo(max(dRune, 0.0), rs * 1.15 + 0.025) * (1.0 - smoothstep(0.86, 1.0, r)));
  float runeA = mix(runeSoft, runeFlat, S) * runeOn;
  float hotRune = 1.0 - clamp((dRune + rs) / max(rs, 1e-4), 0.0, 1.0);
  vec3 runeC = mix(c2, c1, clamp(0.18 + 0.34 * hotRune, 0.0, 1.0));

  // Faint magical sheen inside the ring on soft themes only.
  float sheenA = (1.0 - S) * EDGE * 0.26 * p_bloom * smoothstep(0.0, R, r) * (1.0 - smoothstep(R * 0.80, R + w, r)) * ringOn;
  vec4 col = vec4(c0, sheenA);
  col = runeOver(vec4(polyC, clamp(polyA, 0.0, 1.0)), col);
  col = runeOver(vec4(ringC, clamp(ringA, 0.0, 1.0)), col);
  col = runeOver(vec4(runeC, clamp(runeA, 0.0, 1.0)), col);

  // Keep ink outlines proportional on thin bands so flat themes keep bright colour instead of turning dark.
  float dSolid = min(dRing, dRune);
  float inkD = dSolid * max(1.0, 0.14 / max(max(w, rs * 0.55), 1e-4));
  vec3 tinted = mix(c1, col.rgb, clamp(p_tone, 0.0, 1.0));
  return vec4(inked(tinted, inkD), col.a);
}`,
});
