// Shapes for ice.ice-rink-mirror-sheen: a rounded stadium bare-ice rink surface with classic arena markings,
// a spreading unbroken warm-water mirror film that reveals horizontal overhead arena lamp-rig reflections
// as its wet meniscus edge sharpens into a clean line, and a diagonal specular sheen sweep.
// Every shape keeps generous inset margins inside its quad so nothing ever clips a quad border.
import { defineShape } from '../core/define.ts';

// Shared rounded-stadium SDF helper (inset <= 0.76).
const RINK_SDF = `
float irStadium(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - max(b - vec2(r), vec2(0.0));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

export const rinkIceBase = defineShape({
  name: 'rink-ice-base',
  about:
    'Bare frosted oval ice rink surface with classic centre-ice circle, zone stripes and perimeter rink boards: ' +
    'frosted ice in c0, painted ice markings in c1, perimeter board rail in c2.',
  params: {
    /** Overall open/close scale, 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `${RINK_SDF}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc) return vec4(0.0);

  vec2 halfB = vec2(0.74 * sc, 0.70 * sc);
  float cornerR = 0.34 * sc;
  float dRink = irStadium(uv, halfB, cornerR);
  float rinkCov = fillw(dRink, 0.20);

  // Crisp perimeter rink boards rail painted strongly in c2.
  float railW = max(0.068 * sc, PIXEL * 1.5);
  float dRail = abs(dRink + railW * 0.52) - railW * 0.52;
  float railCov = fillw(dRail, 0.18) * rinkCov;

  // Classic rink markings under the bare ice: centre circle + centre line + two blue zone lines.
  float lineW = max(0.022 * sc, PIXEL * 0.95);
  float dCenterLine = max(abs(uv.x) - lineW * 0.85, dRink + railW);
  float dZoneLines = max(abs(abs(uv.x) - 0.32 * sc) - lineW * 0.75, dRink + railW);
  float dCenterRing = abs(length(vec2(uv.x * 1.32, uv.y)) - 0.24 * sc) - lineW * 0.75;
  float markCov = fillw(min(min(dCenterLine, dZoneLines), dCenterRing), 0.18) * rinkCov * (1.0 - railCov);

  // Subtle matte frosted ice grain on soft themes.
  float frost = EDGE > 0.2 ? (0.86 + 0.14 * vnoise(uv * 11.0 + PLAY * 7.3)) : 1.0;
  vec3 col = c0 * (0.68 + 0.20 * frost);
  col = mix(col, c1, markCov * 0.55);
  col = mix(col, c2, railCov * 0.96);

  float borderGuard = 1.0 - smoothstep(0.86, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float a = rinkCov * (0.58 + 0.34 * railCov) * borderGuard;
    return vec4(col, clamp(a, 0.0, 0.95));
  }
  return vec4(inked(col, dRink), rinkCov * borderGuard);
}`,
});

export const mirrorFilmSheet = defineShape({
  name: 'mirror-film-sheet',
  about:
    'A spreading unbroken sheet of warm water gliding out from centre ice toward the boards, catching horizontal ' +
    'overhead arena lamp-rig reflections inside its glassy skin as its wet meniscus edge sharpens into a clean line: ' +
    'mirror glaze in c0, overhead lamp reflections in c1, warm wet meniscus edge in c2.',
  params: {
    /** Current spread radius as a fraction of the full rink (0..1). */
    spread: 0.85,
    /** Warmth and overhead lamp reflection intensity, 0.3..1.8. */
    warmth: 1,
    /** Sharpness of the advancing wet meniscus edge, 0.3..2.0. */
    sharpness: 1,
    /** Number of reflected horizontal overhead arena lamp rows (2..5). */
    lamps: 3,
    /** Overall open/close scale, 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `${RINK_SDF}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float sp = clamp(p_spread, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.16 : 0.02;
  if (sc < minSc || sp < 0.03) return vec4(0.0);

  // Inner rink boundary (inside the boards rail).
  vec2 maxB = vec2(0.67 * sc, 0.63 * sc);
  // Organic liquid meniscus undulation scales cleanly by sp*(1-sp): smooth oval at birth, gentle liquid ripple
  // mid-spread, then flattens & sharpens into a razor-clean wet edge as it approaches the boards.
  float ang = atan(uv.y, uv.x);
  float sh = clamp(p_sharpness, 0.25, 2.2);
  float rippleAmp = 0.042 * sp * (1.0 - sp * 0.85) * (1.0 / max(sh, 0.65)) * sc;
  float wob = rippleAmp * (sin(ang * 3.0 + PLAY * 6.2831853) + 0.55 * cos(ang * 5.0 - U * 2.5));

  vec2 filmB = maxB * max(sp, 0.06);
  float cornerR = min(filmB.x, filmB.y) * mix(0.95, 0.48, sp);
  float dFilm = irStadium(uv, filmB, cornerR) + wob;
  float dBoards = irStadium(uv, maxB, 0.30 * sc);
  dFilm = max(dFilm, dBoards);

  // Wet edge softness: starts gently feathered as warm water first pools, then sharpens into a clean line.
  float edgeSoft = mix(0.42, 0.06, clamp(sp * 0.68 + (sh - 0.3) * 0.32, 0.0, 1.0));
  float filmCov = fillw(dFilm, edgeSoft);

  // Crisp glowing wet meniscus line right along the advancing water rim.
  float rimW = max((0.028 + 0.016 * min(sh, 1.8)) * sc, PIXEL * 1.2);
  float dRim = abs(dFilm + rimW * 0.5) - rimW * 0.5;
  float rimCov = fillw(dRim, mix(0.24, 0.07, clamp(sh * 0.5, 0.0, 1.0))) * filmCov;

  // Sleek horizontal overhead arena lamp-rig rows mirrored inside the glossy wet film!
  float N = clamp(floor(p_lamps + 0.5), 2.0, 5.0);
  float spanY = maxB.y * 1.48;
  float stepY = spanY / N;
  float ly = uv.y + spanY * 0.5;
  float idx = clamp(floor(ly / max(stepY, 0.01)), 0.0, N - 1.0);
  float barY = (idx + 0.5) * stepY - spanY * 0.5;
  float barHalfH = max(stepY * 0.13, PIXEL * 0.95);
  // Subtle dashed ceiling-rig bays along each horizontal reflection line (3 bays per row).
  float bayW = maxB.x * 0.44;
  float bayX = mod(uv.x + bayW * 0.5, bayW) - bayW * 0.5;
  float inLength = abs(uv.x) - maxB.x * 0.72;
  float dBay = irStadium(vec2(bayX, uv.y - barY), vec2(bayW * 0.36, barHalfH), barHalfH * 0.85);
  float dBar = max(dBay, inLength);
  float barCov = fillw(dBar, mix(0.40, 0.12, sp)) * filmCov;
  float barGlow = EDGE * 0.46 * halo(max(dBar, 0.0), 0.095 * sc) * filmCov;

  float wAmt = clamp(p_warmth, 0.25, 2.0);
  // Mirror glaze: cool glossy c0 warmed softly toward c2 by waterWarmth, blazing c1/c2 inside the mirrored ceiling lamps.
  vec3 glazeCol = mix(c0, c2, clamp(0.22 + 0.26 * wAmt * (0.35 + 0.65 * sp), 0.0, 0.62));
  vec3 lampCol = mix(c2, c1, clamp(0.44 + 0.34 * wAmt, 0.30, 0.90));
  vec3 col = mix(glazeCol, lampCol, clamp(max(barCov * 0.90, barGlow * 0.52) * min(0.55 + 0.45 * wAmt, 1.0), 0.0, 0.96));
  vec3 rimCol = mix(c2, c1, clamp(0.18 + 0.26 * min(sh, 1.6) * sp, 0.0, 0.74));
  col = mix(col, rimCol, rimCov * 0.96);

  float borderGuard = 1.0 - smoothstep(0.86, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float a = filmCov * (0.58 + 0.34 * max(rimCov, barCov)) * borderGuard;
    float rimHalo = EDGE * 0.44 * min(sh, 1.5) * halo(max(dFilm, 0.0), 0.07 * sc) * borderGuard;
    return vec4(col, clamp(max(a, rimHalo), 0.0, 0.96));
  }
  return vec4(col, filmCov * borderGuard);
}`,
});

export const arenaLampSweep = defineShape({
  name: 'arena-lamp-sweep',
  about:
    'A diagonal overhead specular sheen gliding across the freshly flooded mirror ice sheet: ' +
    'warm sheen body in c0, bright specular core streak in c1, trailing tint in c2.',
  params: {
    /** Sweep position across the rink (-1.2 .. +1.2). */
    sweep: 0,
    /** Current spread mask (0..1) so the sheen stays strictly inside the flooded mirror film. */
    spread: 1,
    /** Sheen brightness multiplier, 0..1.6. */
    strength: 1,
    /** Overall open/close scale, 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `${RINK_SDF}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float str = clamp(p_strength, 0.0, 1.8);
  float sp = clamp(p_spread, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc || str < 0.02 || sp < 0.08) return vec4(0.0);

  vec2 filmB = vec2(0.65 * sc, 0.61 * sc) * sp;
  float cornerR = min(filmB.x, filmB.y) * mix(0.95, 0.48, sp);
  float dMask = irStadium(uv, filmB, cornerR);
  float maskCov = fillw(dMask, 0.14);
  if (maskCov < 0.01) return vec4(0.0);

  // Slanted glossy specular band sweeping diagonally across the mirror glaze.
  float diag = uv.x * 0.80 + uv.y * 0.60;
  float dMain = abs(diag - p_sweep * sc) - 0.095 * sc;
  float dSide = abs(diag - (p_sweep - 0.20) * sc) - 0.036 * sc;
  float dBand = min(dMain, dSide);

  float bandCov = fillw(dBand, EDGE < 0.2 ? 0.10 : 0.36) * maskCov;
  float coreBand = fillw(abs(diag - p_sweep * sc) - 0.038 * sc, EDGE < 0.2 ? 0.09 : 0.26) * maskCov;

  vec3 col = mix(c2, c0, clamp(bandCov, 0.0, 1.0));
  col = mix(col, c1, clamp(coreBand * 0.86, 0.0, 0.94));

  float a = EDGE < 0.2 ? bandCov : bandCov * min(0.38 + 0.32 * str, 0.84);
  return vec4(col, a);
}`,
});
