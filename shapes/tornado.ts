// Shapes for wind.tornado: a tall, swaying, trumpet-flared funnel column sculpted with horizontal-helical wind
// bands (`tornadoFunnel`) and a perspective-flattened swirling base dust skirt (`tornadoBase`). Both paint only
// with c0/c1/c2 and use integer turn counts per period so a 2 s loop has zero seam.
import { defineShape } from '../core/define.ts';

export const tornadoFunnel = defineShape({
  name: 'tornado-funnel',
  about:
    'A tall, swaying wind funnel narrow at the foot and flared into a turbulent trumpet mouth at the top, wrapped ' +
    'in curved horizontal-helical wind bands that spin faster near the bottom. Lower remain from 1 to 0 to unwind upward.',
  params: {
    /** Half-width at the foot, in quad uv units. */
    wBase: 0.09,
    /** Half-width at the top crown, in quad uv units. */
    wTop: 0.56,
    /** Horizontal sway amplitude of the spine, in quad uv units. */
    sway: 0.18,
    /** Spin multiplier; per-tier turn counts are rounded to whole numbers so U loops seamlessly. */
    spin: 1,
    /**
     * Extra turn offset in turns. Keep at 1 during the loop (identical to 0) so close.p can curve it smoothly
     * down to decelerate the spin on stop without a jump.
     */
    drift: 1,
    /** How much of the funnel stands, 1 full down to 0 unwound upward into the sky. */
    remain: 1,
    /** Steepness of the helical wind wraps. */
    twist: 1,
    /** Constant per-play phase offset, 0..1. */
    phase: 0,
    /** 0 for violent standing motion, 1 for reduced-motion calm version. */
    calm: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.78) / 1.56;
  float hCl = clamp(h, 0.0, 1.0);
  float calmAmt = clamp(p_calm, 0.0, 1.0);
  float unwind = clamp(1.0 - p_remain, 0.0, 1.0);

  // Swaying S-curve spine firmly anchored at the ground contact point (h = 0). One cycle per period U.
  float swayPh = 6.2831853 * (U + p_phase);
  float spine = p_sway * (1.0 - calmAmt)
    * (sin(hCl * 3.1415926 - swayPh) * 0.68 + sin(hCl * 5.6 - swayPh) * 0.24)
    * pow(hCl, 0.78);

  // Unwinding upward: the foot lifts cleanly off the ground toward the top crown as remain goes 1 -> 0.
  float hLo = unwind * 0.97;
  float hHi = 1.0 - max(0.0, unwind - 0.62) * 0.36;

  // Integer turn counts per 2 s period across three vertical tiers: faster at the narrow bottom, slower at the broad top.
  float spinT = U + p_drift - 1.0 + p_phase;
  float tBot = calmAmt > 0.5 ? 1.0 : max(1.0, floor(p_spin * 4.0 + 0.5));
  float tMid = calmAmt > 0.5 ? 1.0 : max(1.0, floor(p_spin * 3.0 + 0.5));
  float tTop = calmAmt > 0.5 ? 1.0 : max(1.0, floor(p_spin * 2.0 + 0.5));

  // Trumpet-flared tornado silhouette with stacked churning wind ribs along its sides.
  float flare = pow(hCl, 1.75) * 0.78 + pow(hCl, 3.6) * 0.22;
  float rad = mix(p_wBase, p_wTop, flare);
  float ribA = sin(hCl * 20.0 - 6.2831853 * tMid * spinT);
  float ribB = sin(hCl * 34.0 - 6.2831853 * tBot * spinT + 1.4);
  float churn = (0.095 * ribA + 0.045 * ribB) * (1.0 - 0.72 * calmAmt);
  // Pinch the lifted tail into a pointed whipping filament as it unwinds upward, and soften the top lip.
  float tailTaper = smoothstep(hLo - 0.01, hLo + 0.22 + 0.08 * unwind, h);
  float topRound = 1.0 - smoothstep(hHi - 0.09, hHi + 0.03, h);
  rad *= mix(0.28, 1.0, pow(tailTaper, 0.75)) * (0.76 + 0.24 * topRound) * (1.0 + churn) * (1.0 - 0.25 * unwind);

  // Billowing organic top rim instead of a flat horizontal cut, kept well inside the quad border.
  float relX = (uv.x - spine) / max(rad, 0.02);
  float topArch = 0.042 * (1.0 - clamp(relX * relX, 0.0, 1.0))
    + 0.022 * cos(relX * 3.6 - 6.2831853 * tTop * spinT) * (1.0 - 0.6 * calmAmt);
  float yLo = -0.78 + hLo * 1.56;
  float yHi = -0.78 + (hHi + topArch * smoothstep(0.5, 1.0, hCl)) * 1.56;

  float dx = abs(uv.x - spine) - rad;
  float dy = max(yLo - uv.y, uv.y - yHi);
  float d = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);

  // 3D cylindrical wrap coordinates: wind bands bow downward slightly across the front face like tilted rings.
  float xn = clamp(relX, -1.0, 1.0);
  float depth = sqrt(max(0.0, 1.0 - xn * xn));
  float theta = asin(xn);
  float hWrap = hCl + 0.075 * depth;

  // Overlapping horizontal-helical wind streaks spinning faster at the bottom.
  float phBot = theta - 6.2831853 * tBot * spinT + hWrap * 22.0 * p_twist;
  float phMid = theta - 6.2831853 * tMid * spinT + hWrap * 19.0 * p_twist;
  float phTop = theta - 6.2831853 * tTop * spinT + hWrap * 15.0 * p_twist;

  float wBot = 1.0 - smoothstep(0.18, 0.46, hCl);
  float wTopW = smoothstep(0.54, 0.86, hCl);
  float wMid = max(0.0, 1.0 - wBot - wTopW);

  float mainBand = (0.5 + 0.5 * cos(phBot)) * wBot
    + (0.5 + 0.5 * cos(phMid)) * wMid
    + (0.5 + 0.5 * cos(phTop)) * wTopW;
  float subBand = 0.5 + 0.5 * cos(2.0 * theta - 6.2831853 * tMid * spinT + hWrap * 32.0 * p_twist + 1.1);
  // Subtle turbulent wind grain moving seamlessly with the mid spin.
  float turb = vnoise(vec2(xn * 2.5 + 2.0 * cos(6.2831853 * spinT), hCl * 8.0 + 2.0 * sin(6.2831853 * spinT)));
  float wind = clamp(mainBand * 0.74 + subBand * 0.26 + (turb - 0.5) * 0.14 * (1.0 - 0.5 * calmAmt), 0.0, 1.0);

  // Shading: c1 (secondary) deep storm shadow flank and throat, c0 (primary) main swirling body, c2 (accent) bright wind crests.
  float shade = clamp(0.22 + 0.50 * depth + 0.28 * xn, 0.0, 1.0);
  vec3 col = mix(c1, c0, shade);
  float bandA = mix(fillw((0.46 - wind) * 0.20, 0.18), smoothstep(0.30, 0.74, wind), EDGE);
  float crestA = mix(fillw((0.68 - wind) * 0.16, 0.12), pow(wind, 2.4), EDGE) * (0.45 + 0.55 * depth);
  col = mix(col, c0, bandA * 0.58);
  col = mix(col, c2, clamp(crestA * 0.96, 0.0, 1.0));

  // Crisp solid alpha in flat themes (zero ghosts/checkerboards); luminous gaseous core + outer halo in soft themes.
  float body = fill(d);
  float softBody = body * mix(1.0, 0.68 + 0.32 * wind * (0.45 + 0.55 * depth), EDGE * 0.55);
  float aura = EDGE * 0.36 * halo(max(d, 0.0), 0.11);
  return vec4(inked(col, d), max(softBody, aura));
}`,
});

export const tornadoBase = defineShape({
  name: 'tornado-base',
  about:
    'A flattened swirling ground skirt of kicked-up dust and wind rings around the foot of a tornado, painted with c0, c1 and c2.',
  params: {
    /** Outer radius of the dust skirt in quad uv units. */
    radius: 0.78,
    /** Inner vortex foot radius in quad uv units. */
    inner: 0.18,
    /** Spin multiplier, rounded to whole turns per period. */
    spin: 1,
    /** Turn offset (1 in loop, curved down on close to decelerate smoothly). */
    drift: 1,
    /** Constant per-play phase offset, 0..1. */
    phase: 0,
    /** 0 for violent spin, 1 for calm reduced motion. */
    calm: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float calmAmt = clamp(p_calm, 0.0, 1.0);
  float turns = calmAmt > 0.5 ? 1.0 : max(1.0, floor(p_spin * 3.0 + 0.5));
  float rot = 6.2831853 * (turns * (U + p_drift - 1.0) + p_phase);

  float rn = r / max(p_radius, 0.05);
  // Overlapping 3-arm and 5-arm spirals give an organic turbulent dust swirl (never a boxy square).
  float w3 = 0.5 + 0.5 * cos(3.0 * (ang - rot) - 5.2 * rn);
  float w5 = 0.5 + 0.5 * cos(5.0 * (ang - rot) - 3.0 * rn + 1.3);
  float swirl = w3 * 0.65 + w5 * 0.35;

  // Ragged cloud-like outer dust boundary and tight bright inner vortex eye.
  float outer = p_radius * (0.82 + 0.18 * swirl);
  float d = r - outer;
  float ringBand = 0.5 + 0.5 * cos(rn * 12.56637 - 6.2831853 * (U + p_drift - 1.0));
  float innerHot = 1.0 - smoothstep(p_inner * 0.6, p_radius * 0.55, r);

  float bandA = mix(fillw((0.50 - swirl) * 0.24, 0.22), smoothstep(0.28, 0.82, swirl), EDGE);
  float accentA = mix(fillw((0.72 - swirl) * 0.20, 0.16), pow(swirl, 2.3), EDGE) * (0.45 + 0.55 * innerHot);
  vec3 col = mix(c1, c0, clamp(0.32 + 0.55 * bandA + 0.22 * ringBand, 0.0, 1.0));
  col = mix(col, c2, clamp(accentA * 0.92 + innerHot * 0.35, 0.0, 1.0));

  float body = fill(d);
  float aura = EDGE * 0.40 * halo(max(d, 0.0), 0.16);
  return vec4(inked(col, d), max(body, aura));
}`,
});
