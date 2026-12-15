// Shapes for debuff.fever-heat-shimmer-hex: rising heat-veil silhouette curtains, wobbling scorched crown halo, and ground hex sigil.
import { defineShape } from '../core/define.ts';

/**
 * Twin undulating heat-haze veil ribbons curling upward along both flanks of a hexed figure's silhouette.
 * c0 is the warm core shimmer band, c1 the outer tinted haze rim, and c2 the bright refracted highlight crest.
 */
export const shimmerVeil = defineShape({
  name: 'shimmer-veil',
  about: 'Twin rising heat-shimmer veil bands curling upward along a hexed silhouette.',
  params: {
    warp: 0.14,
    rate: 2,
    tint: 0.72,
    bandW: 0.15,
    bloom: 1,
  },
  thin: 'bandW',
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((uv.y + 0.78) / 1.56, 0.0, 1.0); // 0 at base/shoulders, 1 at top crown
  float phase = U * 6.2831853 * max(floor(p_rate + 0.5), 1.0);
  float amp = clamp(p_warp, 0.02, 0.3);

  // Silhouette curve: wide open shoulder frame for a character sprite, tapering upward above the crown, bent by rising heat waves.
  float sideSign = uv.x >= 0.0 ? 1.0 : -1.0;
  float shoulderX = mix(0.56, 0.3, smoothstep(0.0, 1.0, t));
  float wave1 = amp * sin(t * 9.42478 - phase + sideSign * 0.85);
  float wave2 = amp * 0.42 * sin(t * 18.84956 - phase * 2.0 - sideSign * 1.1);
  float targetX = shoulderX + wave1 + wave2;

  // Vertical taper so both veil ribbons emerge cleanly from the shoulders and thin to wisps before the quad top.
  float envY = smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.68, 0.98, t));
  float halfW = max(p_bandW * 0.5 * (0.58 + 0.52 * clamp(p_tint, 0.2, 1.3)) * envY, 0.001);

  float dx = abs(abs(uv.x) - targetX);
  float dy = max(-0.78 - uv.y, uv.y - 0.78);
  float dRibbon = (dy > 0.0 ? length(vec2(dx, dy)) : dx) - halfW;

  // Secondary inner refraction wisp ribbon slightly inward & phase-shifted (scaled cleanly so it never flat-clamps at max warp).
  float innerX = shoulderX * 0.68 + amp * 0.5 * sin(t * 12.56637 - phase + 1.4);
  float innerHalfW = max(halfW * 0.54, 0.001);
  float dInner = (dy > 0.0 ? length(vec2(abs(abs(uv.x) - innerX), dy)) : abs(abs(uv.x) - innerX)) - innerHalfW;

  float dAll = min(dRibbon, dInner);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.6 * px, halfW);
  float softW = max(p_bandW * 0.75, 0.035);
  float solid = fillw(dAll, softW) * step(0.02, envY);

  // Rising luminous heat-mirage haze & faint horizontal thermal ripple bands across the veil (soft themes only).
  float borderFade = 1.0 - smoothstep(0.74, 0.95, max(abs(uv.x), abs(uv.y)));
  float haloGlow = EDGE * p_bloom * clamp(p_tint, 0.2, 1.35) * 0.58 * halo(max(dAll, 0.0), p_bandW * 1.45 + 0.04) * envY * borderFade;
  float insideBody = 1.0 - smoothstep(targetX * 0.75, targetX + 0.12, abs(uv.x));
  float thermalBand = EDGE * p_bloom * clamp(p_tint, 0.2, 1.35) * 0.16 * insideBody * envY * borderFade * (0.5 + 0.5 * sin(t * 25.13274 - phase * 2.0));
  float cover = max(solid, max(haloGlow, thermalBand)) * keep;

  // Clean role separation: outer curtain c1 (secondary) & c0 (primary), inner refraction wisp crisp c2 (accent).
  float isInner = smoothstep(0.015, -0.015, dInner - dRibbon);
  float crest = 0.5 + 0.5 * sin(t * 12.56637 - phase);
  float outerFill = mix(step(0.45, 1.0 - dx / max(halfW * 1.6, 0.02)), clamp(1.0 - dx / max(halfW * 1.8, 0.02), 0.0, 1.0), EDGE);
  vec3 col = mix(c1, c0, outerFill);
  float accentAmt = mix(isInner, clamp(max(isInner * 0.92, crest * 0.45 * clamp(p_tint, 0.3, 1.3)), 0.0, 1.0), EDGE);
  col = mix(col, c2, accentAmt);

  float inkD = dAll * max(1.0, 0.12 / max(halfW, 0.001));
  vec3 outRgb = mix(c0, inked(col, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Wobbling scorched heat-mirage halo hovering above a hexed figure's crown with shimmering rune ticks.
 * c0 is the glowing accent mirage ring, c1 the hot primary warp crests, and c2 the bright core highlight.
 */
export const feverCrown = defineShape({
  name: 'fever-crown',
  about: 'A wobbling scorched mirage halo hovering above a hexed figure with rising shimmer waves.',
  params: {
    radius: 0.62,
    width: 0.12,
    warp: 0.14,
    rate: 2,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  // Squashed horizontal perspective halo hovering over the crown.
  vec2 q = vec2(uv.x, uv.y * 2.15);
  float r = length(q);
  float a = atan(q.y, q.x);
  float phase = U * 6.2831853 * max(floor(p_rate + 0.5), 1.0);

  // Undulating thermal mirage distortion around the halo circumference (organic liquid shimmer even at max warp).
  float wob = clamp(p_warp, 0.02, 0.3) * 0.28 * sin(a * 3.0 - phase) + clamp(p_warp, 0.02, 0.3) * 0.14 * cos(a * 5.0 + phase);
  float targetR = clamp(p_radius, 0.3, 0.74) + wob;
  float w = max(p_width * 0.5, 0.001);
  float dRing = abs(r - targetR) - w;

  // Six crisp hex notch pips spaced evenly around the crown ring.
  float segA = mod(a + 3.14159265, 1.04719755) - 0.52359878;
  float dPip = length(vec2(segA * max(targetR, 0.2), r - (targetR + w * 1.15))) - w * 0.78;
  float dAll = min(dRing, dPip);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, w);
  float softW = max(p_width * 0.8, 0.032);
  float solid = fillw(dAll, softW);
  float borderFade = 1.0 - smoothstep(0.74, 0.95, max(abs(uv.x), abs(uv.y)));
  float haloGlow = EDGE * p_bloom * 0.62 * halo(max(dAll, 0.0), p_width * 1.45 + 0.03) * borderFade;
  float cover = max(solid, haloGlow) * keep;

  float crest = 0.5 + 0.5 * sin(a * 3.0 - phase);
  float mixAmt = mix(step(0.62, crest), crest * 0.65, EDGE);
  vec3 col = mix(c0, c1, mixAmt);
  float isPip = smoothstep(0.015, -0.015, dPip - dRing);
  col = mix(col, c2, clamp(isPip * (0.48 + 0.32 * EDGE), 0.0, 1.0));

  float inkD = dAll * max(1.0, 0.11 / max(w, 0.001));
  vec3 outRgb = mix(c0, inked(col, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});

/**
 * Ground-plane fever hex brand ring glowing under the afflicted figure's feet with radiating thermal chevrons.
 * c0 is the outer scorched sigil ring, c1 the hot pulsing inner ring, and c2 the bright accent rune notches.
 */
export const hexSigil = defineShape({
  name: 'hex-sigil',
  about: 'A ground-plane fever hex ring with pulsing thermal chevrons under a cursed figure.',
  params: {
    radius: 0.68,
    width: 0.11,
    rate: 2,
    tint: 0.72,
    bloom: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  // Ground-plane perspective oval beneath the afflicted character's feet.
  vec2 q = vec2(uv.x, uv.y * 2.25);
  float r = length(q);
  float a = atan(q.y, q.x);
  float phase = U * 6.2831853 * max(floor(p_rate + 0.5), 1.0);

  float rad = clamp(p_radius, 0.35, 0.76);
  float w = max(p_width * 0.5, 0.001);
  float dOuter = abs(r - rad) - w;
  float dInner = abs(r - rad * 0.68) - w * 0.65;

  // Six radial heat-curse spokes bridging outer and inner rings.
  float rotA = a - U * 1.04719755; // rotates exactly 1/6 turn per loop for seamless wrap
  float spokeA = mod(rotA + 3.14159265, 1.04719755) - 0.52359878;
  float inBand = max(rad * 0.68 - r, r - rad);
  float dSpoke = length(vec2(spokeA * max(r, 0.2), max(inBand, 0.0))) - w * 0.55;

  float dAll = min(min(dOuter, dInner), dSpoke);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float keep = step(0.65 * px, w);
  float softW = max(p_width * 0.85, 0.032);
  float solid = fillw(dAll, softW);
  float borderFade = 1.0 - smoothstep(0.74, 0.95, max(abs(uv.x), abs(uv.y)));
  float pulse = 0.75 + 0.25 * sin(phase);
  float haloGlow = EDGE * p_bloom * clamp(p_tint, 0.25, 1.35) * pulse * 0.52 * halo(max(dAll, 0.0), p_width * 1.45 + 0.03) * borderFade;
  float cover = max(solid, haloGlow) * keep;

  float isInner = smoothstep(0.015, -0.015, dInner - dOuter);
  float isSpoke = smoothstep(0.015, -0.015, dSpoke - min(dOuter, dInner));
  vec3 col = mix(c0, c1, isInner);
  col = mix(col, c2, isSpoke * 0.9);

  float inkD = dAll * max(1.0, 0.11 / max(w, 0.001));
  vec3 outRgb = mix(c1, inked(col, inkD), clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
