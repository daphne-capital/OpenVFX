// Shapes for tech.multimeter-needle-sweep: a graduated backlit analogue meter scale arc, a pivoted tapered pointer
// needle with jewelled hub, and a peak-hold overshoot chevron marker.
import { defineShape } from '../core/define.ts';

/**
 * A curved analogue multimeter scale arc centred on uv = (0, -0.35) so the upper arc fills the quad comfortably with
 * ample margin for bloom. Draws outer scale band (c0), inner mirror-scale track (c1), graduated tick divisions,
 * right-end warning zone and live swept glow (c2).
 */
export const meterScale = defineShape({
  name: 'meter-scale',
  about: 'Backlit analogue multimeter scale arc with graduated ticks, mirror track and live deflection highlight.',
  params: {
    radius: 0.74,
    span: 1.9,
    ticks: 11,
    width: 0.068,
    sweep: 0.5,
    backlit: 0.24,
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 piv = vec2(0.0, -0.34);
  vec2 q = uv - piv;
  float r = length(q);
  // Angle measured clockwise from straight up (0 at top, -halfSpan at left zero, +halfSpan at right full scale).
  float ang = atan(q.x, q.y);
  float halfS = max(0.35, p_span * 0.5);
  float angClamped = clamp(ang, -halfS, halfS);
  float dAng = abs(ang - angClamped);
  float arcDist = length(vec2(r - p_radius, dAng * p_radius));
  float innerR = p_radius * 0.66;
  float innerDist = length(vec2(r - innerR, dAng * innerR));

  float wOut = p_width * 0.5;
  float wIn = p_width * 0.36;
  float dOuter = arcDist - wOut;
  float dInner = innerDist - wIn;

  // Graduated tick marks radiating between inner mirror track and outer scale band.
  float nTicks = max(3.0, floor(p_ticks + 0.5));
  float tNorm = clamp((ang + halfS) / (2.0 * halfS), 0.0, 1.0);
  float idx = clamp(floor(tNorm * (nTicks - 1.0) + 0.5), 0.0, nTicks - 1.0);
  float tickAng = -halfS + idx * (2.0 * halfS) / (nTicks - 1.0);
  float major = 1.0 - step(0.5, mod(idx, 2.0));
  float tickIn = p_radius * (0.76 - 0.08 * major);
  float tickOut = p_radius * 0.96;
  float rTick = clamp(r, tickIn, tickOut);
  float dTick = length(vec2(r - rTick, (ang - tickAng) * rTick)) - (0.015 + 0.008 * major);

  // End-stop peg dots at left zero and right full scale.
  vec2 leftPeg = vec2(-sin(halfS), cos(halfS)) * (p_radius * 0.88);
  vec2 rightPeg = vec2(sin(halfS), cos(halfS)) * (p_radius * 0.88);
  float dPeg = min(length(q - leftPeg), length(q - rightPeg)) - 0.032;

  float outerA = fill(dOuter);
  float innerA = fill(dInner);
  float tickA = fill(dTick / 0.045);
  float pegA = fill(dPeg / 0.05);
  float solidA = max(max(outerA, innerA), max(tickA, pegA));

  // Soft backlit sector between inner and outer arcs (soft themes only; p_backlit is 0 on flat themes).
  float inSector = fill(max(r - p_radius, innerR - r)) * fill((abs(ang) - halfS) * p_radius);
  float swept = 1.0 - smoothstep(p_sweep - 0.04, p_sweep + 0.02, tNorm);
  float faceA = p_backlit * inSector * (0.35 + 0.65 * swept);

  float edgeFade = (1.0 - smoothstep(0.82, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.96, abs(uv.y)));
  float dMin = min(min(dOuter, dInner), min(dTick, dPeg));
  float bloomA = EDGE * p_bloom * 0.48 * halo(max(dMin, 0.0), p_width * 1.8 + 0.05) * edgeFade;
  float cover = max(solidA, max(bloomA, faceA));

  // Colouring: outer arc c0 (redline zone in c2; soft themes add a luminous swept highlight, while flat themes keep
  // pure un-muddied palette colours), inner mirror track c1, ticks c0/c2.
  float redZone = EDGE < 0.2 ? step(0.75, tNorm) : smoothstep(0.72, 0.8, tNorm);
  float litTick = EDGE < 0.2 ? redZone : max(redZone, swept * 0.72);
  vec3 outerCol = mix(c0, c2, EDGE < 0.2 ? redZone : max(redZone * 0.85, swept * 0.35));
  float inkOuter = dOuter * max(1.0, 0.055 / max(wOut, 0.0001));
  float inkInner = dInner * max(1.0, 0.055 / max(wIn, 0.0001));
  vec3 outerRgb = inked(outerCol, inkOuter);
  vec3 innerRgb = inked(c1, inkInner);
  vec3 tickRgb = mix(c0, c2, litTick);
  vec3 pegRgb = c2;

  vec3 baseRing = mix(outerRgb, innerRgb, step(dInner, dOuter));
  float dRings = min(dOuter, dInner);
  vec3 withTicks = mix(baseRing, tickRgb, 1.0 - smoothstep(-0.01, 0.0, dTick - dRings));
  vec3 solidRgb = mix(withTicks, pegRgb, 1.0 - smoothstep(-0.01, 0.0, dPeg - min(dRings, dTick)));
  vec3 faceRgb = mix(c1, c2, 0.45 * swept + 0.35 * redZone);
  vec3 rgb = mix(faceRgb, solidRgb, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A pivoted analogue multimeter needle with a tapered blade pointing along +y (rotated by the layer's `rot`),
 * a round jewelled moving-coil pivot hub at uv = (0, 0), and a short counterbalance tail.
 */
export const meterNeedle = defineShape({
  name: 'meter-needle',
  about: 'A tapered analogue meter pointer with a jewelled moving-coil hub and counterbalance tail.',
  params: {
    length: 0.76,
    baseW: 0.052,
    tipW: 0.014,
    hub: 0.105,
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Blade from y = 0 up to y = p_length, tapering cleanly from p_baseW to p_tipW.
  float t = clamp(uv.y / max(p_length, 0.05), 0.0, 1.0);
  float halfW = mix(p_baseW, p_tipW, t);
  float dyBlade = max(-uv.y, uv.y - p_length);
  float dBlade = length(vec2(max(abs(uv.x) - halfW, 0.0), max(dyBlade, 0.0)))
    + min(max(abs(uv.x) - halfW, dyBlade), 0.0);

  // Short counterbalance tail below the pivot.
  float tailLen = p_hub * 1.95;
  float dyTail = max(uv.y, -uv.y - tailLen);
  float dxTail = abs(uv.x) - p_baseW * 0.78;
  float dTail = length(max(vec2(dxTail, dyTail), 0.0)) + min(max(dxTail, dyTail), 0.0);

  // Jewelled pivot hub ring & centre cap.
  float r = length(uv);
  float dHub = r - p_hub;
  float dJewel = r - p_hub * 0.46;

  float bladeA = fill(dBlade / max(halfW * 2.2, 0.03));
  float tailA = fill(dTail / max(p_baseW * 2.0, 0.03));
  float hubA = fill(dHub);
  float solidA = max(max(bladeA, tailA), hubA);

  float dAll = min(min(dBlade, dTail), dHub);
  float edgeFade = (1.0 - smoothstep(0.82, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.96, abs(uv.y)));
  float bloomA = EDGE * p_bloom * 0.55 * halo(max(dAll, 0.0), 0.12) * edgeFade;
  float cover = max(solidA, bloomA);

  vec3 bladeRgb = inked(mix(c0, c2, smoothstep(0.55, 1.0, t)), dBlade * max(1.0, 0.05 / max(halfW, 0.001)));
  vec3 tailRgb = inked(c1, dTail * max(1.0, 0.05 / max(p_baseW, 0.001)));
  vec3 hubRgb = inked(mix(c2, c1, smoothstep(p_hub * 0.35, p_hub * 0.65, r)), dHub);

  vec3 ptrRgb = mix(tailRgb, bladeRgb, step(dBlade, dTail));
  vec3 solidRgb = mix(ptrRgb, hubRgb, 1.0 - smoothstep(-0.015, 0.0, dHub - min(dBlade, dTail)));
  vec3 rgb = mix(c0, solidRgb, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A small triangular peak-hold drag marker that rides the outer scale arc, pointing inward toward the scale at the
 * highest deflection reached during the needle overshoot.
 */
export const meterPeak = defineShape({
  name: 'meter-peak',
  about: 'A small chevron drag marker marking the highest overshoot deflection on a meter scale.',
  params: {
    size: 0.52,
    bloom: 0.9,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Inward-pointing chevron marker centred at origin, pointing along -y directly at the scale division.
  float s = max(p_size, 0.1);
  vec2 q = uv / s;
  float d = max(abs(q.x) * 1.15 - q.y * 0.72, q.y - 0.5) - 0.42;
  d *= s;
  float bodyA = fill(d);
  float edgeFade = (1.0 - smoothstep(0.8, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.8, 0.96, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.62 * halo(max(d, 0.0), 0.24) * edgeFade;
  float cover = max(bodyA, glowA);

  float coreMix = 1.0 - smoothstep(0.0, s * 0.35, length(uv));
  vec3 solidRgb = inked(mix(c0, c2, coreMix * 0.65), d * 1.2);
  vec3 rgb = mix(c1, solidRgb, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
