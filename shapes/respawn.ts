// Respawn arrival shapes: a self-drawing geometric floor sigil, a rising ribbed column of light that narrows onto
// the character, and a clinging protective outline shimmer after arrival.
import { defineShape } from '../core/define.ts';

/**
 * A floor respawn sigil (`space: 'ground'`): an outer ring, inner ring and inscribed N-point geometric star/polygon
 * that draws itself progressively (`draw: 0..1`), turns (`spin`), brightens (`bright`), and dissolves cleanly without
 * flat-theme ghosts (`life: 1..0`).
 * c0 is primary, c1 hot core highlight, c2 secondary backing.
 */
export const respawnSigil = defineShape({
  name: 'respawn-sigil',
  about: 'A self-drawing floor ring with an inscribed geometric sigil that turns, brightens and vanishes cleanly. Use with space: ground.',
  params: {
    /** Outer ring radius in uv units (0..0.82). */
    radius: 0.76,
    /** Line thickness in uv units. */
    width: 0.06,
    /** Number of sigil vertices / star points (3..8, rounded). */
    points: 4,
    /** Progressive draw-in 0..1 around the circle. */
    draw: 1,
    /** Rotation angle in turns. */
    spin: 0,
    /** Brightness boost 0..1 as the sigil ignites into the column. */
    bright: 0,
    /** Presence 1..0; in flat themes shrinks cleanly to 0 instead of fading into a grey smudge. */
    life: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `float rsSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float L = clamp(p_life, 0.0, 1.0);
  float D = clamp(p_draw, 0.0, 1.0);
  if (L <= 0.002 || D <= 0.002) return vec4(0.0);

  // In flat themes, avoid shrinking the whole sigil into a merged pixel blob: keep radius near full size (gently
  // tightening to 0.86) and cleanly un-draw / wipe away the arc after dropping the inner geometry.
  float scale = mix(1.0, 0.86 + 0.14 * L, S);
  if (S > 0.5 && L <= 0.14) return vec4(0.0);
  vec2 p = rot2(-p_spin * TAU) * (uv / scale);
  float r = length(p);
  float ang = atan(p.y, p.x);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, max(1.2 * px, 1.45 * PIXEL) * S);
  float iw = max(w * 0.66, max(1.05 * px, 1.3 * PIXEL) * S);

  // Progressive symmetric arc sweep from +y around both sides to -y as p_draw goes 0..1;
  // in flat themes on exit (L < 0.99), retract symmetrically back to 0 so zero blob or checkerboard lingers.
  float symAng = abs(atan(p.x, p.y)) / 3.14159265;
  float exitSweep = clamp((L - 0.14) / 0.76, 0.0, 1.0);
  float effSweep = min(D, mix(1.0, exitSweep, S));
  float sweepMask = effSweep >= 0.995 ? 1.0 : 1.0 - smoothstep(effSweep - 0.05, effSweep + 0.02, symAng);
  float tipGlow = D < 0.995 ? (1.0 - smoothstep(0.0, 0.08, abs(symAng - D))) * (1.0 - smoothstep(0.0, w * 2.2, abs(r - p_radius))) : 0.0;

  // Outer circle and inner reference circle.
  float dOuter = abs(r - p_radius) - w * 0.5;
  float innerR = p_radius * 0.68;
  float dInner = abs(r - innerR) - iw * 0.5;

  // Inscribed N-point geometric sigil (symmetric polygon + corner star ticks) via polar folding.
  float n = clamp(floor(p_points + 0.5), 3.0, 8.0);
  float sector = TAU / n;
  float fa = mod(ang + sector * 0.5, sector) - sector * 0.5;
  vec2 fp = vec2(cos(fa), sin(fa)) * r;
  float halfSec = sector * 0.5;
  vec2 v0 = vec2(cos(-halfSec), sin(-halfSec)) * p_radius;
  vec2 v1 = vec2(cos(halfSec), sin(halfSec)) * p_radius;
  float dPoly = rsSeg(fp, v0, v1) - iw * 0.48;
  vec2 spA = vec2(p_radius, 0.0);
  vec2 spB = vec2(p_radius * 0.42, 0.0);
  float dSpoke = rsSeg(fp, spA, spB) - iw * 0.44;

  // Reveal inner sigil after the outer arc is half-drawn (clean outer ring first, no frame-1 umbrella artifact),
  // and drop inner lines before the outer ring retracts in flat themes.
  float innerReveal = smoothstep(0.46, 0.96, D);
  float dInnerAll = min(dInner, min(dPoly, dSpoke));
  float dGeom = min(dOuter, mix(9.0, dInnerAll, step(0.06, innerReveal)));
  float guard = 1.0 - smoothstep(0.88, 0.98, length(uv));

  float k = clamp(0.2 / max(w, 0.015), 2.4, 5.2);
  float outerA = fill(dOuter * k) * sweepMask;
  float flatInner = sweepMask * step(0.46, D) * step(0.45, L);
  float sigilMask = mix(innerReveal, flatInner, S);
  float sigilA = max(fill(dInner * k), max(fill(dPoly * k), fill(dSpoke * k))) * sigilMask;
  float solidA = max(outerA, sigilA) * guard;

  float B = clamp(p_bright, 0.0, 1.0);
  // Outer ring reads as primary (c0), inscribed geometric sigil as secondary (c2), brightening to hot core (c1) at lift/arrival.
  vec3 lineRgb = mix(c2, c0, clamp(0.15 + 0.85 * outerA, 0.0, 1.0));
  lineRgb = mix(lineRgb, c1, clamp(0.14 + 0.52 * B + tipGlow * 0.85, 0.0, 1.0));

  // Soft floor pool & halo on glowing themes only.
  float poolA = (1.0 - S) * EDGE * (0.14 + 0.22 * B) * innerReveal * fill((r - p_radius) * 1.4) * (1.0 - smoothstep(0.0, p_radius, r) * 0.35);
  float glowA = (1.0 - S) * EDGE * (0.55 + 0.35 * B) * halo(max(dGeom, 0.0), w * 2.2 + 0.045) * mix(sweepMask, 1.0, innerReveal);
  float softA = clamp(max(poolA, glowA), 0.0, 1.0) * guard;

  float alphaBody = solidA * mix(L, 1.0, S);
  float alphaSoft = softA * L;
  float a = alphaBody + alphaSoft * (1.0 - alphaBody);
  vec3 rgb = (lineRgb * alphaBody + mix(c0, c1, B * 0.5) * alphaSoft * (1.0 - alphaBody)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * A vertical column of light lifting UPWARD from the floor sigil to character height, then narrowing tightly onto the
 * body before flashing on arrival. Drawn as airy vertical light shafts in flat themes so it reads as light, never
 * as a solid opaque brick or checkered box.
 * c0 is hot core, c1 primary light wall, c2 secondary outer aura.
 */
export const respawnColumn = defineShape({
  name: 'respawn-column',
  about: 'A rising column of light lifting upward from the floor and narrowing onto a character body.',
  params: {
    /** Half-width of the column in uv.x units (0 draws nothing). */
    width: 0.42,
    /** How high the column has lifted from base to top (0 floor, 1 full height). */
    reach: 1,
    /** Floor contact y coordinate inside the quad (-1..1). */
    base: -0.74,
    /** Upward light-ribbon scroll phase in cycles. */
    flow: 0,
    /** Hollowness of the cylinder wall (1 luminous hollow light curtain, 0 focused solid core as it narrows). */
    hollow: 0.7,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_width;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (w <= mix(0.002, 0.6 * px, S) || p_reach <= 0.002) return vec4(0.0);

  float topMax = 0.88;
  float topY = mix(p_base + 0.04, topMax, clamp(p_reach, 0.0, 1.0));
  float span = max(topY - p_base, 0.04);
  float H = clamp(p_hollow, 0.0, 1.0);
  // Gently taper the wide column toward the top; straighten into a crisp focused shaft as it narrows (H -> 0).
  float hRaw = clamp((uv.y - p_base) / span, 0.0, 1.0);
  float localW = w * (1.0 - 0.14 * H * hRaw * hRaw);
  float nx = abs(uv.x) / max(localW, 1e-4);

  // Curved cylindrical base matching the round floor sigil instead of a flat ruler-straight cut across the ring.
  float baseCurve = mix(0.22, 0.16, S) * w * max(0.0, 1.0 - nx * nx);
  float baseY = p_base - baseCurve;
  float h = clamp((uv.y - baseY) / max(topY - baseY, 0.04), 0.0, 1.0);

  // Soft wispy rising light crests at the top (smooth waves, never a rigid 5-pronged fork).
  float phase = p_flow * 6.2831853;
  float waveA = 0.5 + 0.5 * sin(uv.x / max(localW, 1e-4) * 5.0 + phase * 0.65);
  float waveB = 0.5 + 0.5 * cos(nx * 6.2831853 - phase * 0.4);
  float rayTop = topY - (0.14 * nx * nx + 0.12 * (1.0 - waveB) * (0.4 + 0.6 * H)) * span * mix(0.38, 0.68, S);

  float cy = clamp(uv.y, baseY, rayTop);
  float dist = length(vec2(uv.x, (uv.y - cy) * 1.35));
  float dBody = dist - localW;

  float topSoft = mix(1.0 - smoothstep(0.55, 0.98, h), step(uv.y, rayTop), S);
  float botGuard = smoothstep(baseY - mix(0.18, 0.015, S), baseY + mix(0.16, 0.015, S), uv.y);
  float borderGuard = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.98, abs(uv.y)));
  float guard = topSoft * botGuard * borderGuard;

  float streak = 0.5 + 0.5 * sin(h * 14.0 - phase + nx * 3.0);
  float wall = smoothstep(0.42, 0.86, nx) * (1.0 - smoothstep(0.92, 1.04, nx));

  // In flat themes, keep the curtain strictly binary (0 or 1, never fractional alpha which dithers into a pixel
  // checkerboard or toon beige box): thicken walls & ribbons smoothly as H drops until it closes solidly at H <= 0.35.
  float ux = uv.x / max(localW, 1e-4);
  float closeBoost = clamp((0.78 - H) / 0.43, 0.0, 1.0);
  float wallThick = (0.24 + 0.28 * closeBoost) * (1.0 - 0.50 * h * h);
  float wallBar = step(1.0 - wallThick, nx) * step(nx, 1.0);
  float rib1 = step(abs(ux - 0.56 * sin(h * 5.4 - phase)), (0.13 + 0.22 * closeBoost) * (1.0 - 0.32 * h)) * step(nx, 0.96);
  float rib2 = step(abs(ux + 0.48 * sin(h * 4.6 - phase + 1.9)), (0.11 + 0.20 * closeBoost) * (1.0 - 0.36 * h)) * step(nx, 0.94);
  float baseCrescent = step(h, (0.10 + 0.06 * closeBoost) * (1.0 - 0.35 * nx * nx)) * step(nx, 1.0);
  float flatCurtain = max(max(wallBar, baseCrescent), max(rib1, rib2));
  float flatMask = H <= 0.35 ? 1.0 : flatCurtain;

  float k = clamp(0.24 / max(localW, 0.03), 1.8, 5.5);
  float bodyA = fill(dBody * k) * guard;
  float softRibbon = 0.5 + 0.5 * cos(ux * 3.8 - sin(h * 5.0 - phase) * 2.4);
  float softCurtain = mix(1.0, clamp(0.28 + 0.72 * wall + 0.30 * softRibbon * streak + 0.16 * waveA, 0.0, 1.0), H);
  float solidA = bodyA * mix(softCurtain, flatMask, S);

  // Colour: airy radiant light — secondary (c2) outer walls & aura, primary (c1) inner curtain, hot core (c0) helical streaks & focus.
  float baseLift = exp(-max(uv.y - baseY, 0.0) * 6.0) * bodyA;
  float softRib1 = 1.0 - smoothstep(0.04, 0.24, abs(ux - 0.56 * sin(h * 5.4 - phase)));
  float softRib2 = 1.0 - smoothstep(0.04, 0.22, abs(ux + 0.48 * sin(h * 4.6 - phase + 1.9)));
  float innerGlow = mix(max(softRib1, softRib2) * 0.85, max(rib1, rib2), S);
  float coreBand = mix(1.0 - smoothstep(0.0, 0.58, nx), max(wall * 0.55, innerGlow * 0.92), H);
  float wallTone = mix(wall * 0.75 * H, wallBar * H, S);
  vec3 col = mix(c2, c1, clamp(0.28 + 0.72 * innerGlow + 0.18 * streak - 0.65 * wallTone, 0.0, 1.0));
  col = mix(col, c0, clamp(innerGlow * 0.68 + baseLift * 0.42 + (1.0 - H) * 0.52 - 0.55 * wallTone, 0.0, 1.0));

  float haloR = min(max(localW * 0.85, 0.08), max(0.05, 0.86 - localW) * 0.75);
  float glowA = (1.0 - S) * EDGE * 0.65 * halo(max(dBody, 0.0), haloR) * guard;
  float a = solidA + glowA * (1.0 - solidA);
  vec3 rgb = (col * solidA + mix(c2, c1, 0.35) * glowA * (1.0 - solidA)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * A delicate protective outline shimmer clinging to the respawned character's silhouette for 0.6 s after arrival.
 * Draws a tapered protective aura silhouette with a bright rising sheen wave and soft energy ribs, cutting cleanly
 * to 0 in flat themes with zero stray dots or ghosts.
 * c0 is primary, c1 hot core glint, c2 secondary outer edge.
 */
export const respawnShimmer = defineShape({
  name: 'respawn-shimmer',
  about: 'A tapered protective outline shimmer clinging to a standing character silhouette with a rising sheen wave.',
  params: {
    /** Base silhouette half-width in uv.x units. */
    rx: 0.42,
    /** Silhouette half-height in uv.y units. */
    ry: 0.72,
    /** Outline shimmer band thickness in uv units. */
    band: 0.075,
    /** Rising sheen sweep position 0..1 from feet to head. */
    sweep: 0.5,
    /** Presence 1..0; dissolves cleanly to 0 without flat-theme ghosts. */
    life: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float L = clamp(p_life, 0.0, 1.0);
  if (L <= 0.02 || p_band <= 0.002) return vec4(0.0);

  // Gently tapered hero silhouette (broader at chest/shoulders, softly narrower at feet and crown) instead of a rigid padlock loop.
  float ny = clamp((uv.y + p_ry) / max(2.0 * p_ry, 0.05), 0.0, 1.0);
  float taper = 0.82 + 0.24 * sin(ny * 3.14159265) + 0.08 * sin(ny * 6.2831853);
  float localRx = p_rx * taper;
  float segH = max(p_ry - p_rx * 0.78, 0.01);
  float cy = clamp(uv.y, -segH, segH);
  float dCap = length(vec2(uv.x, (uv.y - cy) * (localRx / max(p_rx, 0.05)))) - localRx;

  // Clean hard cutoff in flat themes once the shimmer thins near 1 pixel so zero stray hairlines or dots linger.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float bw = p_band * mix(1.0, pow(L, 0.85), S);
  if (S > 0.5 && (L < 0.26 || bw < 1.25 * px)) return vec4(0.0);
  float effW = max(bw, 1.35 * PIXEL * S);

  // Rising protective sheen wave sweeping upward from feet to head, brightening and slightly thickening the outline where it passes.
  float sheen = 1.0 - smoothstep(0.0, 0.32, abs(ny - p_sweep));
  float ang = atan(uv.y, uv.x);
  float glint = 0.5 + 0.5 * sin(ang * 8.0 + p_sweep * 10.0 + SEED * 6.2831853);
  // In flat themes, keep energetic protective shimmer breaks around the outline and wipe cleanly upward as L -> 0.
  float wipeUp = smoothstep(1.0 - L * 1.25, 1.15 - L * 1.25, ny);
  float flatBreak = smoothstep(0.18, 0.42, 0.22 + 0.62 * sheen + 0.36 * glint) * mix(1.0, wipeUp, step(L, 0.65));
  float breakMask = mix(1.0, flatBreak, S);

  float dRim = abs(dCap) - effW * (0.42 + 0.36 * sheen);
  // Crisp rising curved sheen crescent sweeping upward inside the silhouette (visible in flat themes too so it reads as a shimmer, not a bare egg loop).
  float archY = p_sweep - 0.07 * (uv.x * uv.x) / max(localRx * localRx, 0.04);
  float dSweepBand = abs(ny - archY) - effW * 0.46;
  float flatSheenArc = S * step(dCap, -effW * 0.25) * fill(dSweepBand * 4.5) * smoothstep(0.08, 0.22, p_sweep) * (1.0 - smoothstep(0.82, 0.96, p_sweep)) * step(0.45, L);

  float guard = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));

  float k = clamp(0.2 / max(effW, 0.018), 2.4, 5.2);
  float rimA = max(fill(dRim * k) * breakMask, flatSheenArc) * guard;
  // Horizontal rising sheen arc across the body inside the silhouette (soft themes only).
  float insideArc = (1.0 - S) * EDGE * 0.42 * pow(sheen, 2.0) * fill(dCap * 1.6) * guard;
  float bodyFill = (1.0 - S) * EDGE * (0.1 + 0.18 * sheen) * fill(dCap * 1.4) * smoothstep(-localRx * 0.85, 0.0, dCap) * guard;
  float haloR = min(effW * 1.7 + 0.05, max(0.05, 0.86 - p_ry) * 0.85);
  float glowA = (1.0 - S) * EDGE * (0.55 + 0.42 * sheen) * halo(max(dRim, 0.0), haloR) * guard;

  vec3 rimRgb = mix(c2, c0, clamp(0.72 + 0.28 * glint, 0.0, 1.0));
  rimRgb = mix(rimRgb, c1, clamp(0.22 + 0.54 * sheen + 0.2 * glint + 0.48 * flatSheenArc, 0.0, 1.0));

  float aRim = rimA * mix(L, 1.0, S);
  float aSoft = clamp(max(max(bodyFill, insideArc), glowA), 0.0, 1.0) * L;
  float a = aRim + aSoft * (1.0 - aRim);
  vec3 rgb = (rimRgb * aRim + mix(c0, c1, sheen * 0.65) * aSoft * (1.0 - aRim)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
