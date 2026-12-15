// Shapes for ambient.parc-ferme-tarp-rows: a rain-slicked sagging tarp sheet with wet specular fold sheen and
// travelling seam ripples, plus a gathering water bead stretching under surface tension at the lowest sag.
import { defineShape } from '../core/define.ts';

/**
 * A stretched waterproof canvas tarp sheet draped across a wide quad (`ASPECT = width / height`). The bottom hem sags
 * in a smooth catenary curve (`p_sag`), draped creases (`p_folds`) catch overhead wet sheen (`p_sheen`), and a thin
 * surface ripple travels outward from the dripping belly on each `p_ripples` cycle.
 */
export const tarpSheet = defineShape({
  name: 'tarp-sheet',
  about: 'A draped rain-slicked car-cover tarp with a peaked canopy silhouette, sagging catenary hem, wet fold sheen and travelling ripples.',
  params: {
    halfW: 0.82,
    topY: 0.32,
    baseY: -0.14,
    sag: 0.36,
    folds: 3,
    sheen: 1,
    ripples: 2,
    bloom: 0.75,
  },
  glsl: `vec4 shape(vec2 uv) {
  float hw = max(p_halfW, 0.25);
  float xn = clamp(uv.x / hw, -1.0, 1.0);
  // Catenary sag along the bottom hem, deepest at x = 0, lifting cleanly toward the strapped corners.
  float belly = 1.0 - xn * xn;
  float botY = p_baseY - p_sag * belly;
  // Draped open-wheel car silhouette along the top: central roll-hoop canopy peak sloping smoothly to front & rear wings.
  float canopy = 0.32 * exp(-(xn * xn) / 0.22);
  float shoulders = 0.1 * exp(-((abs(xn) - 0.62) * (abs(xn) - 0.62)) / 0.07);
  float topY = p_topY + canopy + shoulders - 0.14 * (xn * xn);
  float midY = 0.5 * (topY + botY);
  float halfH = max(0.08, 0.5 * (topY - botY));

  float dx = abs(uv.x) - hw;
  float dy = abs(uv.y - midY) - halfH;
  float d = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0) - 0.045;
  float bodyA = fill(d);

  // Full-height draped canvas folds radiating down toward the sagging belly, catching wet mast-lamp sheen.
  float nFolds = max(1.0, floor(p_folds + 0.5));
  float yn = clamp((uv.y - botY) / max(topY - botY, 0.1), 0.0, 1.0);
  float drapeX = xn * (1.0 - 0.32 * (1.0 - yn));
  float foldWave = 0.5 + 0.5 * cos(drapeX * nFolds * 6.2831853);
  float sheenBand = pow(foldWave, 1.6) * (0.45 + 0.55 * sin(yn * 3.14159265)) * clamp(p_sheen * 0.85, 0.25, 1.0);

  // Crisp wet surface ripple wave fanning outward from the sagging belly (0, botY) across the wet sheet to the folds.
  float ripPhase = fract(U * max(1.0, floor(p_ripples + 0.5)));
  vec2 fromBelly = vec2(uv.x * 1.1, (uv.y - (p_baseY - p_sag)) * 1.15);
  float distBelly = length(fromBelly);
  float waveFront = 0.08 + ripPhase * 0.92;
  float dWave = abs(distBelly - waveFront) - 0.048;
  float waveEnv = sin(ripPhase * 3.14159265) * (1.0 - smoothstep(0.62, 1.02, distBelly));
  float ripA = fill(dWave / 0.14) * waveEnv * bodyA * clamp(p_sheen * 0.95, 0.35, 1.0);

  // Bright wet specular rim along the lower sagging seam and upper canopy ridge.
  float seamD = abs(uv.y - botY) - 0.055;
  float seamLine = fill(seamD / 0.14) * bodyA;
  float ridgeD = abs(uv.y - topY) - 0.036;
  float ridgeLine = fill(ridgeD / 0.12) * bodyA * (0.4 + 0.6 * belly);

  float edgeFade = (1.0 - smoothstep(0.84, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.96, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.48 * halo(max(d, 0.0), 0.16) * edgeFade;
  float cover = max(bodyA, glowA);

  // Colouring: c1 canvas troughs, c0 wet specular fold sheen & ridge, c2 bright sagging seam & travelling wet ripple.
  float sheenMix = EDGE < 0.2 ? step(0.46, sheenBand) * 0.92 : clamp(sheenBand, 0.0, 0.92);
  vec3 canvasRgb = mix(c1, c0, max(sheenMix, ridgeLine * 0.75));
  float accentMix = EDGE < 0.2 ? step(0.35, max(ripA, seamLine)) : clamp(max(ripA * 0.95, seamLine * 0.85), 0.0, 1.0);
  vec3 withRip = mix(canvasRgb, c2, accentMix);
  vec3 solidRgb = inked(withRip, d * 1.15);
  vec3 glowRgb = mix(c1, c0, 0.55);
  vec3 rgb = mix(glowRgb, solidRgb, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A heavy gathering water bead hanging under surface tension at the lowest point of the tarp seam. Stretches into a
 * glistening teardrop (`p_stretch`) just before snapping free.
 */
export const seamBead = defineShape({
  name: 'seam-bead',
  about: 'A glistening raindrop bead swelling and stretching into a teardrop before detaching.',
  params: {
    radius: 0.46,
    stretch: 0.35,
    bloom: 0.9,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Teardrop silhouette: round lower bulb, tapering gently upward toward the seam stem.
  float r = max(p_radius, 0.1);
  vec2 q = uv;
  q.y /= (1.0 + p_stretch);
  float pinch = clamp(1.0 - 0.45 * max(q.y / r, 0.0), 0.38, 1.0);
  float d = length(vec2(q.x / pinch, q.y + 0.08 * r)) - r;
  float bodyA = fill(d);

  float edgeFade = (1.0 - smoothstep(0.76, 0.95, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.95, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.55 * halo(max(d, 0.0), 0.22) * edgeFade;
  float cover = max(bodyA, glowA);

  // Specular glint on upper-left bulb face.
  float glint = 1.0 - smoothstep(0.0, r * 0.42, length(q - vec2(-0.22 * r, 0.12 * r)));
  float rim = smoothstep(0.4, 1.0, length(q) / r);
  vec3 beadCol = mix(mix(c0, c2, clamp(glint * 0.85, 0.0, 1.0)), c1, rim * 0.45);
  vec3 solidRgb = inked(beadCol, d * 1.15);
  vec3 rgb = mix(c0, solidRgb, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
