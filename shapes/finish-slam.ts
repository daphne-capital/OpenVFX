// Speed-line banner shape for text.finish-slam: a bold horizontal fighting-game stripe with racing kinetic shafts.
import { defineShape } from '../core/define.ts';

/**
 * A wide fighting-game speed-line stripe behind a knockout stamp: a sleek italicized horizontal sash in c1 with
 * bright top and bottom rails, crossed by staggered, well-separated racing speed-line shafts in c0 and c2 that shoot
 * out into dynamic horizontal streaks. Closes cleanly to zero via `band` so flat themes never ghost or checkerboard.
 */
export const speedStripe = defineShape({
  name: 'speed-stripe',
  about: 'A sleek horizontal stripe of racing speed lines. Animate band open at impact and shut at exit.',
  params: { band: 0.78, lines: 14, speed: 1, fill: 0.45, slant: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_band <= 0.004) return vec4(0.0);
  // Italic slash-cut along the horizontal ends so the banner reads as high-speed motion, not a static rectangle.
  float shear = p_slant * 0.28 + 0.16;
  float sx = uv.x - uv.y * shear;
  float ax = abs(sx);

  // Sleek straight central sash: keeps full height across the word, then slashes cleanly at the far ends.
  float sashHalf = p_band * 0.54;
  float tipTaper = 1.0 - smoothstep(0.68, 0.84, ax);
  float localSash = sashHalf * mix(0.62, 1.0, tipTaper);
  float sashDy = abs(uv.y) - localSash;
  float sashDx = max(ax - 0.80, abs(uv.x) - 0.84);
  float sashD = max(sashDy, sashDx);
  float inSash = fillw(sashD, max(sashHalf, 0.08));

  // Crisp bold top and bottom accent rails framing the sash (no vertical end-cap walls).
  float railW = max(0.088, PIXEL * 1.4);
  float railDy = abs(abs(uv.y) - max(localSash - railW * 0.45, 0.0)) - railW * 0.5;
  float rail = fillw(max(railDy, max(ax - 0.82, abs(uv.x) - 0.85)), 0.10);

  // Full-height horizontal speed-line shafts: crisp, well-separated lanes shooting past the sash into kinetic needles.
  float lanes = max(floor(p_lines + 0.5), 4.0);
  float yNorm = (uv.y / max(p_band, 0.01)) * 0.5 + 0.5;
  float inField = step(0.0, yNorm) * step(yNorm, 1.0);
  float laneIdx = floor(clamp(yNorm, 0.0, 0.999) * lanes);
  float laneF = fract(clamp(yNorm, 0.0, 0.999) * lanes);
  float seedA = hash21(vec2(laneIdx, floor(SEED * 97.0) + 1.0));
  float seedB = hash21(vec2(laneIdx + 29.0, floor(SEED * 53.0) + 3.0));

  // Staggered horizontal reach per lane, strictly inside the quad border even under maximum slant shear.
  float laneReach = 0.66 + 0.18 * seedA;
  float laneEnd = fillw(max(ax - laneReach, abs(uv.x) - 0.86), 0.10);

  // Wrap scroll small before hashing so GPU precision stays crisp across long holds.
  float dir = seedA > 0.45 ? 1.0 : -1.0;
  float scroll = mod(T * p_speed * (3.6 + 3.8 * seedB) * dir, 48.0);
  float cellScale = 0.95 + 1.45 * seedA;
  float xCoord = sx * cellScale + scroll + seedA * 19.0;
  float segId = mod(floor(xCoord), 64.0);
  float segF = fract(xCoord);
  float h = hash21(vec2(segId, laneIdx + 7.0));

  float present = step(0.28, h);
  float dashLen = 0.34 + 0.54 * hash21(vec2(segId + 11.0, laneIdx + 23.0));
  float softX = max(EDGE * 0.09, 0.018);
  float along = smoothstep(0.0, softX, segF) * (1.0 - smoothstep(max(dashLen - softX, softX), dashLen, segF));
  // Bold lane thickness so primary and accent streaks read strongly in neon, toon and pixel alike.
  float halfThick = clamp(mix(0.18, 0.33, seedB), PIXEL * lanes * 0.42, 0.34);
  float laneDy = abs(laneF - 0.5) - halfThick;
  float across = fillw(laneDy, 0.30);
  float streak = present * along * across * inField * laneEnd;

  // Soft outer glow above and below the stripe on soft-edged themes only, fading cleanly before the quad border.
  float xGlow = 1.0 - smoothstep(0.56, 0.90, max(ax, abs(uv.x)));
  float yGlow = 1.0 - smoothstep(0.74, 0.94, abs(uv.y));
  float glowA = EDGE * 0.22 * halo(max(sashDy, 0.0), 0.18) * xGlow * yGlow;

  // High-contrast 3-role palette: deep secondary sash (c1), vivid primary shafts (c0), bold accent rails & leading streaks (c2).
  float hot = step(0.42, seedB) * streak;
  vec3 col = mix(c1, c0, clamp(streak * 0.96, 0.0, 1.0));
  col = mix(col, c2, clamp(hot * 0.96 + rail * 0.98, 0.0, 1.0));
  // Ink only the outer horizontal edges of the sash in toon, leaving the speed-line shafts sharp.
  col = mix(col, inked(col, sashDy), inSash * (1.0 - max(streak, rail) * 0.85));

  float borderSafe = (1.0 - smoothstep(0.88, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.88, 0.96, abs(uv.y)));
  float bodyA = inSash * p_fill;
  float a = max(max(bodyA, max(streak * 0.98, rail * 0.98)), glowA) * borderSafe;
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
