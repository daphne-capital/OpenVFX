// Shapes for signature.night-bolt:
// - nightBand: an organic knife-cut swath of darkness unzipped along +x behind the bolt, then slowly
//   refilling inward from its far edges with ragged starry dissolution. Drawn with glow 0 so it blanks
//   the scene behind it; c0 void core (darkened when recoloured), c1 twilight inner rim, c2 fissure border.
// - nightSpear: a razor-sharp dark lance shooting along +x with glowing accent cutting edges.
import { defineShape } from '../core/define.ts';

export const nightBand = defineShape({
  name: 'night-band',
  about:
    'An organic spindle-shaped band of night unzipped along +x behind a bolt and slowly refilling inward ' +
    'from its far edges. Draw with glow 0 to blank the scene behind it; c0 dark void, c1 inner rim, c2 border.',
  params: {
    /** How far along +x the bolt has cut across the quad, 0..1. */
    cut: 1,
    /** How far the erased gap has refilled from its far edges, 0 (open) to 1 (closed). */
    refill: 0,
    /** Vertical half-height of the open band as a share of the quad half-height (0..0.85). */
    bandH: 0.72,
    /** Width of the glowing rift border framing the erased void; 0 for bare darkness. */
    rim: 0.085,
    /** Strength of the organic ragged starry erosion along the healing borders. */
    jagged: 1,
    /** 1 when the game recoloured this part (darkens c0 so the void stays dark in the new hue). */
    recol: 0,
    /** Soft outer aura on glowing themes; 0 on flat themes. */
    bloom: 1,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float cutPos = clamp(p_cut, 0.0, 1.0);
  float refillVal = clamp(p_refill, 0.0, 1.0);
  float remain = max(0.0, 1.0 - refillVal);
  float visible = step(0.012, cutPos) * step(0.012, remain);

  // Horizontal span: unzips smoothly from origin (-0.88) to cut front (+0.88), then heals inward from both ends.
  float tipPull = 0.22 * refillVal * refillVal;
  float xLeft = -0.88 + tipPull;
  float xRight = mix(-0.84, 0.88, cutPos) - tipPull * 0.85;
  float spanX = max(xRight - xLeft, 0.02);
  float uX = clamp((uv.x - xLeft) / spanX, 0.0, 1.0);

  // Sleek organic spindle profile: smooth pointed ends with no mechanical hexagon corners.
  // Scale vertical opening by cut growth so the tear unzips from a sharp point behind the bolt.
  float cutOpen = smoothstep(0.0, 0.26, cutPos);
  float spindle = pow(max(sin(uX * 3.14159265), 0.0001), 0.38) * cutOpen;

  // Multi-scale ink-tear / starry-dissolve edge turbulence creeping inward from the far top/bottom borders.
  float seedS = fract(PLAY * 17.3) * 19.0;
  float topSign = uv.y >= 0.0 ? 1.0 : -1.0;
  float n1 = vnoise(vec2(uv.x * 4.4 + seedS, topSign * 2.1 + U * 1.1));
  float n2 = vnoise(vec2(uv.x * 10.5 - seedS * 0.7, uv.y * 4.2 - U * 1.9));
  float n3 = vnoise(vec2(uv.x * 21.0 + seedS * 1.3, uv.y * 8.5 + U * 2.4));
  float ripple = (n1 * 0.52 + n2 * 0.33 + n3 * 0.15 - 0.5) * 0.34 * p_jagged * (0.35 + 0.65 * refillVal);

  // Slight organic S-curve drift in the tear axis so the cut feels hand-slashed, not ruler-drawn.
  float bend = sin(uX * 6.2831853 + seedS) * 0.045 * p_jagged * p_bandH * spindle;
  float localH = p_bandH * remain * spindle * (1.0 + ripple);
  localH = max(localH, 0.0);

  // Smooth signed distance to the tapered void cut (in uv units).
  float dx = max(xLeft - uv.x, uv.x - xRight);
  float dy = abs(uv.y - bend) - localH;
  vec2 outV = max(vec2(dx, dy), 0.0);
  float d = length(outV) + min(max(dx, dy), 0.0);

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float bodyA = fill(d) * edgeFade * visible * step(0.006, localH);

  // Luminous rift border along the receding edges so the erasure reads starkly over dark & light alike.
  float rimW = max(0.0, p_rim) * (0.38 + 0.62 * remain);
  float hasRim = step(0.004, rimW);
  float glowA = EDGE * p_bloom * hasRim * 0.58 * halo(max(d, 0.0), rimW * 2.1 + 0.05) * edgeFade * visible;
  float cover = max(bodyA, glowA);

  // Deep midnight void interior: dark role deepened toward INK at the centre when un-recoloured;
  // rich darkened shade of c0 when recoloured so the void follows any game colour.
  float recolVal = clamp(p_recol, 0.0, 1.0);
  float deepCenter = smoothstep(0.0, -max(localH * 0.65, 0.08), d);
  vec3 plainVoid = mix(c0, INK, 0.42 * deepCenter);
  vec3 voidCore = mix(plainVoid, c0 * (0.76 - 0.18 * deepCenter), recolVal);

  float softBand = mix(0.008, 0.048, EDGE);
  float innerRim = hasRim * smoothstep(-rimW * 2.8 - softBand, -rimW * 0.65 + softBand, d);
  float outerRim = hasRim * smoothstep(-rimW * 1.45 - softBand, -rimW * 0.15 + softBand, d);

  // Delicate returning starlight pinpricks glinting along the receding inner void margin during refill.
  float starSpark = smoothstep(0.76, 0.94, n3 * n2 * 1.45) * refillVal * innerRim * hasRim;
  vec3 col = mix(voidCore, c1, innerRim * 0.88);
  col = mix(col, c2, clamp(outerRim * 0.95 + starSpark * 0.85, 0.0, 1.0));
  col = inked(col, d);

  vec3 haloCol = mix(c1, c2, 0.58);
  vec3 finalCol = mix(haloCol, col, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalCol, cover);
}`,
});

export const nightSpear = defineShape({
  name: 'night-spear',
  about:
    'A razor-sharp dart of darkness pointing along +x: a deep dark core spine framed by bright accent ' +
    'cutting edges and an incandescent leading tip. c0 dark spine, c1 accent wings, c2 core tip.',
  params: {
    /** Overall scale 0..1 inside the quad; 0 draws nothing. */
    scale: 1,
    /** 1 when recoloured so the dark spine follows the game colour while staying dark. */
    recol: 0,
    /** Soft glow strength on soft themes; 0 on flat themes. */
    bloom: 1,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float visible = step(0.02, sc);
  vec2 q = uv / max(sc, 0.02);

  // Razor-sharp swept arrowhead-lance pointing along +x: needle nose at +0.90, swept dark wake to -0.88.
  float xNorm = clamp((q.x + 0.88) / 1.78, 0.0, 1.0);
  float halfW = 0.46 * sin(pow(xNorm, 0.72) * 3.14159265) * (0.45 + 0.55 * xNorm);
  float dx = max(-0.88 - q.x, q.x - 0.90);
  float dy = abs(q.y) - halfW;
  float d = (length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0)) * sc;

  float edgeFade = 1.0 - smoothstep(0.82, 0.97, max(abs(uv.x), abs(uv.y)));
  float bodyA = fill(d) * edgeFade * visible;
  float glowA = EDGE * p_bloom * 0.72 * halo(max(d, 0.0), 0.18) * edgeFade * visible;
  float cover = max(bodyA, glowA);

  float recolVal = clamp(p_recol, 0.0, 1.0);
  vec3 darkCore = mix(mix(c0, INK, 0.5), c0 * 0.65, recolVal);
  float softE = mix(0.008, 0.04, EDGE);
  float wingZone = smoothstep(-0.15 * sc - softE, -0.015 * sc + softE, d);
  float noseHot = smoothstep(0.38, 0.90, q.x);
  vec3 col = mix(darkCore, c1, wingZone);
  col = mix(col, c2, noseHot * (0.58 + 0.42 * wingZone));
  col = inked(col, d);

  vec3 haloCol = mix(c1, c2, noseHot * 0.65);
  vec3 finalCol = mix(haloCol, col, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalCol, cover);
}`,
});
