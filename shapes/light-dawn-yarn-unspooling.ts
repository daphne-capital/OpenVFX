// Custom shapes for light.dawn-yarn-unspooling: a spinning wound ball of glowing dawn yarn
// and a soft pearlescent hillside slope arc that lights up as the thread unspools across it.
import { defineShape } from '../core/define.ts';

export const dawnSkeinBall = defineShape({
  name: 'light-dawn-yarn-unspooling-skein',
  about:
    'A spinning wound ball of luminous dawn yarn with chunky overlapping great-circle thread wraps and an incandescent inner core: c0 primary wool wraps, c1 deep crossed thread valleys, c2 glowing dawn core and bright wrap highlights.',
  params: { spin: 0, unwind: 0, vis: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  if (vis < 0.02) return vec4(0.0);
  float spin = p_spin;
  float unwind = clamp(p_unwind, 0.0, 1.0);
  float soft = clamp(EDGE * 2.5, 0.0, 1.0);

  // Smooth radial fade keeps all wraps and warm dawn aura strictly inside the quad.
  float edgeFade = 1.0 - smoothstep(0.72, 0.94, length(uv));
  if (edgeFade < 0.002) return vec4(0.0);

  // Ball shrinks gently as its glowing yarn unspools down the slope.
  float rad = (0.58 - 0.14 * unwind) * (0.25 + 0.75 * vis);
  float r = length(uv);
  float dBall = r - rad;
  float ballFill = fillw(dBall, 0.28);

  // Rotate coordinates with the rolling spin so the wound yarn bundles visibly tumble.
  vec2 rp = rot2(spin) * (uv / max(rad, 0.06));
  float r2 = clamp(dot(rp, rp), 0.0, 0.99);
  float z = sqrt(max(1.0 - r2, 0.01));

  // Spherical dome warp curves each yarn wrap realistically over the round bobbin surface.
  vec2 sp = rp / (0.58 + 0.42 * z);

  // Two bold overlapping diagonal yarn-bundle families + a central equatorial wrap (reads cleanly as wound yarn, never a grid).
  float uA = sp.x * 0.88 + sp.y * 0.47;
  float uB = -sp.x * 0.42 + sp.y * 0.91;
  float bendA = uA + 0.18 * sin(sp.y * 3.4);
  float bendB = uB + 0.16 * sin(sp.x * 3.2);

  float bandA = sin(bendA * 7.2);
  float bandB = sin(bendB * 6.4 + 1.1);
  // Front-layer bundle overlaps back-layer bundle smoothly across the upper half.
  float topLayer = smoothstep(-0.25, 0.35, sp.x * 0.35 + sp.y * 0.85);
  float yarnRidge = mix(bandA, bandB, topLayer);

  float wrapGroove = 1.0 - smoothstep(-0.78, -0.10, yarnRidge);
  float wrapHighlight = smoothstep(0.28, 0.84, yarnRidge) * (0.45 + 0.55 * z);
  float rimShade = smoothstep(0.66, 0.96, r / max(rad, 0.06));
  float innerGlow = smoothstep(0.62, 0.98, z) * (0.45 + 0.55 * smoothstep(-0.1, 0.7, bandA));

  // Paint bold shares across c0 (primary), c1 (secondary), and c2 (accent).
  vec3 col = c0;
  float secAmt = clamp(max(wrapGroove * 0.92, rimShade * 0.72), 0.0, 1.0);
  col = mix(col, c1, mix(step(0.45, secAmt), secAmt, soft * 0.65) * 0.94);

  float accAmt = clamp(max(innerGlow * 0.92, wrapHighlight * 0.84), 0.0, 1.0);
  col = mix(col, c2, mix(step(0.48, accAmt), accAmt, soft * 0.62));

  col = inked(col, dBall);

  // Pearlescent dawn aura encircling the rolling skein in soft/neon themes (0 in flat themes).
  float aura = halo(max(dBall, 0.0), 0.24 * (0.35 + 0.65 * vis)) * 0.55 * soft * vis;
  vec3 glowCol = mix(mix(c0, c1, 0.35), c2, 0.52);

  float a = clamp(max(ballFill, aura), 0.0, 1.0) * edgeFade;
  vec3 rgb = mix(glowCol, col, clamp(ballFill / max(a, 1e-4), 0.0, 1.0));
  rgb += c2 * innerGlow * 0.28 * soft * ballFill;
  return vec4(rgb, a);
}`,
});

export const dawnHillCrest = defineShape({
  name: 'light-dawn-yarn-unspooling-hill',
  about:
    'A gentle undulating dawn hillside ridge that illuminates from hilltop crest to valley floor as the yarn of light unspools and settles cleanly behind it: c0 sunlit grass slope, c1 deep valley contour, c2 pearlescent dawn rim highlight.',
  params: { lit: 0, tail: 0, drop: 0.95, vis: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float vis = clamp(p_vis, 0.0, 1.0);
  if (vis < 0.02) return vec4(0.0);
  float lit = clamp(p_lit, 0.0, 1.0);
  float tail = clamp(p_tail, 0.0, 1.0);
  float drop = clamp(p_drop, 0.45, 1.45);
  float soft = clamp(EDGE * 2.5, 0.0, 1.0);

  // Smooth fade well inside quad borders to prevent any edge clipping.
  float edgeFade = (1.0 - smoothstep(0.70, 0.92, abs(uv.x))) * (1.0 - smoothstep(0.72, 0.92, abs(uv.y)));
  if (edgeFade < 0.002) return vec4(0.0);

  // Horizontal progress along the hillside from upper-left crest (-0.72) to lower-right valley (+0.72).
  float s = clamp((uv.x + 0.72) / 1.44, 0.0, 1.0);
  float slopeY = mix(0.44, -0.44, s * s * (3.0 - 2.0 * s)) * clamp(drop / 0.95, 0.62, 1.25) - 0.05;
  slopeY += 0.065 * sin(s * 6.2831853);

  // Window between trailing fade-out (tail) and leading dawn illumination (lit).
  float leadMask = smoothstep(lit + 0.06, lit - 0.10, s);
  float trailMask = smoothstep(tail - 0.08, tail + 0.12, s);
  float spanMask = leadMask * trailMask;
  if (spanMask < 0.02) return vec4(0.0);

  // Band thickness narrows cleanly as vis or spanMask drops so flat themes leave zero smudges.
  float halfBand = (0.082 + 0.048 * sin(s * 3.14159265)) * (0.18 + 0.82 * vis) * (0.25 + 0.75 * spanMask);
  float dRidge = abs(uv.y - slopeY) - halfBand;
  float endCap = max(abs(uv.x) - 0.72 * (0.35 + 0.65 * vis), 0.0);
  float dHill = length(vec2(endCap, max(dRidge, 0.0))) + min(max(endCap, dRidge), 0.0);
  float activeHill = step(0.14, spanMask * vis);
  float dLitHill = mix(10.0, dHill, activeHill);
  float hillFill = fillw(dLitHill, 0.30);

  float topRim = 1.0 - smoothstep(-halfBand * 0.15, halfBand * 0.85, slopeY - uv.y);
  float lowerShade = smoothstep(0.0, halfBand * 0.95, slopeY - uv.y);
  float dewSpark = smoothstep(0.55, 0.92, sin(s * 34.0 - lit * 6.0)) * topRim;

  vec3 col = c0;
  col = mix(col, c1, mix(step(0.46, lowerShade), lowerShade, soft * 0.65) * 0.92);
  float rimAmt = clamp(topRim * 0.80 + dewSpark * 0.45, 0.0, 1.0);
  col = mix(col, c2, mix(step(0.48, rimAmt), rimAmt, soft * 0.62));

  col = inked(col, dLitHill * 1.9);

  float glowA = halo(max(dLitHill, 0.0), 0.16 * vis) * 0.44 * soft * vis * spanMask;
  vec3 glowCol = mix(mix(c0, c1, 0.38), c2, 0.48);

  float a = clamp(max(hillFill, glowA), 0.0, 1.0) * edgeFade * smoothstep(0.02, 0.18, spanMask);
  vec3 rgb = mix(glowCol, col, clamp(hillFill / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
