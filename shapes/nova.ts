// Nova shapes: an expanding ragged elemental ground band (`novaBand`) and the lingering elemental
// scorch/frost ring it leaves in its wake (`novaWake`). Both sample angular noise on the unit circle
// (cos, sin) so there is never a seam at +-pi, and taper soft glow to zero before the quad edge.
import { defineShape } from '../core/define.ts';

export const novaBand = defineShape({
  name: 'nova-band',
  about:
    'A ragged, bright elemental ring bursting outward on the floor: c1 white-hot leading crest, c0 fiery body and c2 ' +
    'trailing inner edge. Thin p_width to 0 to end cleanly in flat themes without ghosts.',
  params: {
    /** Outer radius of the expanding frontier, in quad uv units (0..0.85). */
    radius: 0.72,
    /** Radial thickness of the band, in quad uv units (0..0.45). */
    width: 0.22,
    /** Number of ragged spikes or flame licks round the frontier; rounded to a whole number. */
    spikes: 14,
    /** How deep the ragged spikes and inner wisps cut (0..2). */
    jagged: 1,
    /** Strength of the soft outer glow on glowing themes (0..1.5). */
    bloom: 1,
    /** Brightness of the c1 hot leading crest (0..1.5). */
    crest: 1,
    /** Constant per-play angular offset, in radians. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = p_width * 0.5;
  if (halfW < 0.65 * px) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  vec2 dir = r > 1e-4 ? uv / r : vec2(1.0, 0.0);
  float nSpikes = max(4.0, floor(p_spikes + 0.5));

  // Seamless circular noise: unit-circle lookup has zero seam at +-pi.
  float n1 = vnoise(dir * 3.8 + vec2(PLAY * 11.3, U * 2.4));
  float n2 = vnoise(dir * 7.8 - vec2(U * 3.4, PLAY * 7.1));

  // Sharp outward spikes / flame licks on the leading frontier.
  float ridgeA = pow(abs(sin(ang * (nSpikes * 0.5) + p_phase + n1 * 0.95)), 1.55);
  float ridgeB = pow(abs(sin(ang * nSpikes - p_phase * 1.4 + 1.3)), 2.1);
  float amp = (0.048 + 0.048 * p_jagged) * clamp(p_width / 0.14, 0.25, 1.35);
  float leadMod = (ridgeA * 0.68 + ridgeB * 0.32 - 0.24) * amp + (n2 - 0.5) * 0.032 * p_jagged;
  float trailMod = (n1 - 0.5) * 0.085 * p_jagged * clamp(p_width / 0.16, 0.2, 1.2) + (n2 - 0.5) * 0.045 * p_jagged;

  float rOut = min(0.92, p_radius + leadMod);
  float rIn = max(0.0, p_radius - p_width + trailMod);
  float mid = 0.5 * (rOut + rIn);
  float bandHalf = max(0.0, 0.5 * (rOut - rIn));
  float d = abs(r - mid) - bandHalf;

  // Scale ink distance when band is thin so flat themes keep colour instead of turning all ink.
  float inkD = d * max(1.0, 0.11 / max(bandHalf, 1e-4));
  float bodyA = fill(d) * step(0.65 * px, bandHalf);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, r);
  float glowA = EDGE * 0.68 * p_bloom * halo(max(d, 0.0), 0.15) * edgeFade * clamp(p_width / 0.09, 0.0, 1.0);
  float alpha = max(bodyA, glowA);

  // Position across the band: 0 at inner trailing edge, 1 at ragged outer leading frontier.
  float across = clamp((r - rIn) / max(rOut - rIn, 0.001), 0.0, 1.0);
  // Vivid elemental gradient: deep c2 trailing wake -> bright c0 body -> hot c1 leading frontier.
  float streak = 0.88 + 0.28 * n2;
  vec3 baseCol = mix(c2, c0, smoothstep(0.12, 0.62, across));
  float hot = smoothstep(0.54, 0.92, across) * clamp(p_crest, 0.0, 1.5);
  // Extra incandescent brilliance right along the ragged leading tips.
  float tipBoost = smoothstep(0.76, 0.98, across) * (0.6 + 0.4 * ridgeA);
  vec3 bandRgb = mix(baseCol * streak, c1, clamp(max(hot * 0.88, tipBoost), 0.0, 1.0));
  vec3 bodyRgb = inked(bandRgb, inkD);
  vec3 glowRgb = mix(c2, mix(c0, c1, 0.45 * across), smoothstep(0.18, 0.72, across));
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(bodyA / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

export const novaWake = defineShape({
  name: 'nova-wake',
  about:
    'The faint elemental scorch or frost ring left on the floor after a nova passes. Raise p_erode from 0 to 1 to ' +
    'break it up into shrinking patches so flat themes vanish with no grey patch or checkerboard.',
  params: {
    /** Ring centre radius, in quad uv units. */
    radius: 0.72,
    /** Ring band thickness, in quad uv units. */
    width: 0.14,
    /** Break-up progress 0..1: 0 is an intact textured ring, 1 has dissolved completely. */
    erode: 0,
    /** Soft glow strength on glowing themes (0..1). */
    bloom: 0.65,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = p_width * 0.5;
  if (halfW < 0.65 * px || p_erode >= 0.995) return vec4(0.0);

  float r = length(uv);
  vec2 dir = r > 1e-4 ? uv / r : vec2(1.0, 0.0);
  // Seamless circular pattern so the wake breaks into organic elemental embers / frost streaks.
  float patchN = fbm(dir * 4.2 + vec2(PLAY * 13.7, PLAY * 5.3));
  float detailN = vnoise(dir * 9.5 + vec2(r * 6.0, PLAY * 9.1));
  float field = patchN * 0.7 + detailN * 0.3;

  // Distance to the ring, pushed outward by erosion so patches shrink cleanly to nothing.
  float dRing = abs(r - p_radius) - halfW;
  float cut = (p_erode * 1.15 - field) * 0.16;
  float d = max(dRing, cut);

  float inkD = d * max(1.0, 0.14 / max(halfW, 1e-4));
  float bodyA = fill(d) * step(0.65 * px, halfW);
  float edgeFade = 1.0 - smoothstep(0.85, 0.98, r);
  float glowA = EDGE * 0.48 * p_bloom * halo(max(d, 0.0), 0.11) * edgeFade * (1.0 - p_erode);
  float alpha = max(bodyA, glowA);

  vec3 col = mix(c2, c0, smoothstep(0.32, 0.88, field));
  vec3 bodyRgb = inked(col, inkD);
  vec3 glowRgb = mix(c2, c0, 0.28 * smoothstep(0.32, 0.88, field));
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(bodyA / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
