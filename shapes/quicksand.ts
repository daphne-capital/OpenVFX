// Quicksand shapes: a slowly churning, sinking floor patch of dry sand and its inward-creeping surface ripples.
// Both shapes wrap seamlessly over U = 0..1 using whole-turn spin so a 3 s loop never jumps.
import { defineShape } from '../core/define.ts';

/**
 * A circular pit of sinking sand on the floor (space: 'ground').
 * c0 is the outer dry sand, c1 the deeper churned sand and soft central dip, and c2 the sunlit ripple crests and grain
 * highlights. Reads U with whole-turn spin so loops close cleanly without seams.
 */
export const sandPit = defineShape({
  name: 'sand-pit',
  about: 'A circular patch of churning quicksand with slow inward-creeping ridges, fine grain and a soft sunken centre dip.',
  params: {
    /** Outer pit radius as a fraction of the quad half-size; leaves room for the organic edge wobble. */
    radius: 0.82,
    /** Number of concentric sand ridges slumping inward across the pit. Rounded to a whole number. */
    ripples: 4,
    /** Whole turns the lazy spiral makes per period; negative turns the other way, 0 sinks straight inward. */
    spin: 1,
    /** Depth of the shadowed sinking hollow at the centre (0..1); animated down to 0 as the pit settles flat. */
    dip: 0.65,
    /** Strength of the surface ripples (0..1); animated down to 0 as the churning settles flat on stop. */
    rippleAmp: 1,
    /** Constant per-play angular offset, in turns (0..1). */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ph = p_phase * 6.2831853;
  // Irregular natural sandy rim edge (mixed harmonics so it reads as an organic depression, not a polygon).
  float rimWobble = (0.018 * sin(ang * 3.0 + ph) + 0.013 * cos(ang * 5.0 - ph * 1.7) + 0.008 * sin(ang * 7.0 + ph * 2.3)) * p_radius;
  float edgeR = p_radius + rimWobble;
  float d = r - edgeR;
  float rn = clamp(r / max(edgeR, 0.05), 0.0, 1.0);

  // Whole-turn lazy rotation so the noise and spiral wrap seamlessly at U = 0 and U = 1.
  float turns = sign(p_spin) * floor(abs(p_spin) + 0.5);
  float rot = -6.2831853 * turns * U;
  vec2 spun = rot2(rot) * uv;

  // Smooth multi-octave organic slump warp + fine dry-sand grain texture that stays visible as the pit flattens.
  float slump = fbm(spun * 3.2 + vec2(3.7, 1.9));
  float grain = vnoise(spun * 18.0 + vec2(9.1, 5.4));
  float fine = fbm(spun * 6.0 + vec2(1.4, 6.8));
  float bands = max(1.0, floor(p_ripples + 0.5));

  // Broad concentric sand ridges slowly creeping inward (increasing U shifts crests toward smaller rn).
  float waveArg = 6.2831853 * (bands * rn + U) + turns * ang + (slump - 0.5) * 1.7;
  float ridge = 0.5 + 0.5 * cos(waveArg);
  float crest = mix(smoothstep(0.66, 0.78, ridge), pow(ridge, 2.3), EDGE) * p_rippleAmp;
  float trough = (1.0 - ridge) * p_rippleAmp;

  // Soft sinking funnel dip toward the centre, deepening gradually from the outer rim.
  float hollow = (1.0 - smoothstep(0.05, 0.9, rn)) * p_dip;
  float centrePinch = (1.0 - smoothstep(0.0, 0.42, rn)) * p_dip;

  // Sand shading: c0 dry outer sand, c1 deeper churned slopes and troughs, c2 crisp sunlit crests and sand grains.
  float deepMix = clamp(hollow * 0.86 + trough * 0.48 * (0.28 + 0.72 * rn) + smoothstep(0.84, 0.99, rn) * 0.24 + (fine - 0.5) * 0.22, 0.0, 1.0);
  vec3 col = mix(c0, c1, deepMix);

  // Crisp dry grain flecks (clean on flat themes without muddy complementary mid-blends; soft granular sheen on neon).
  float fleckFlat = smoothstep(0.76, 0.84, grain) * 0.85;
  float fleckSoft = smoothstep(0.54, 0.86, grain) * 0.42 + smoothstep(0.58, 0.86, fine) * 0.25;
  float sandFleck = mix(fleckFlat, fleckSoft, EDGE);
  float crestBand = crest * mix(0.75, 0.52, EDGE) * (0.2 + 0.8 * rn) * (1.0 - smoothstep(0.8, 0.94, rn));
  col = mix(col, c2, clamp(max(crestBand, sandFleck * (0.45 + 0.55 * rn)), 0.0, 0.9));

  // Subtle shadow darkening inside the sinking funnel dip without using a fixed colour.
  col *= 1.0 - centrePinch * 0.52;

  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * An inward-sinking sand ripple ridge on the floor: a slightly uneven grainy circle that contracts toward the centre
 * dip and thins away to nothing without alpha ghosts in flat themes.
 */
export const sandRipple = defineShape({
  name: 'sand-ripple',
  about: 'A slightly uneven concentric sand ridge line that contracts inward across a quicksand pit and thins to nothing.',
  params: {
    /** Ring radius as a fraction of the quad half-size. */
    radius: 0.7,
    /** Ring thickness as a fraction of the quad half-size. */
    width: 0.06,
    /** Constant per-play angular phase in turns (0..1). */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ph = p_phase * 6.2831853;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float wobble = (0.016 * sin(ang * 3.0 + ph) + 0.011 * cos(ang * 5.0 - ph * 1.4)) * p_radius;
  float dist = r - (p_radius + wobble);
  float halfW = p_width * 0.5;
  float d = abs(dist) - halfW;
  // Soft dune ridge on soft themes; crisp solid line on flat themes that disappears cleanly below 1.3 pixels.
  float inkD = d * max(1.0, 0.14 / max(halfW, 1e-4));
  float flatCov = stroke(dist, max(halfW, 0.75 * PIXEL)) * step(0.65 * px, halfW);
  float softCov = max(fill(d), 0.35 * halo(max(d, 0.0), halfW * 2.2 + 0.02)) * step(0.002, halfW);
  float cov = mix(flatCov, softCov, EDGE);
  vec3 col = mix(c1, c0, smoothstep(-halfW, halfW, dist));
  return vec4(inked(col, inkD), cov);
}`,
});
