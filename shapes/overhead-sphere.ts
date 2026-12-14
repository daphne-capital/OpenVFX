// Shapes for charge.overhead-sphere: a churning overhead energy globe, its bright crackling rim,
// and the pool of light it casts onto the floor beneath the caster.
//
// All animated terms read U (layer time 0..1) with integer spin turns per period, never T or SEED,
// so sustained loops repeat with no seam.
import { defineShape } from '../core/define.ts';

/**
 * The churning body of an overhead energy sphere: 3D-projected spherical swirls mixing c1 (deeper
 * troughs and outer curve), c0 (main luminous body) and c2 (hot inner heart and swirl crests).
 * Solid cel-shaded bands when solid = 1 (flat/pixel themes) with zero translucent wash.
 */
export const overheadSphere = defineShape({
  name: 'overhead-sphere',
  about:
    'A churning 3D energy sphere: c0 main plasma swirls, c1 deeper troughs and shadow curve, c2 hot core and crests. ' +
    'Set solid to 1 on flat themes for crisp cel-shaded bands with no translucency.',
  params: {
    /** Sphere radius as a fraction of the quad half-size; leave margin outside for halo. */
    radius: 0.8,
    /** Full turns per period, read from U. Rounded to an integer so loops stay seamless. */
    spin: 1,
    /** Continuous turn offset in turns, used for intro and launch hand-off. */
    turn: 0,
    /** Constant per-play angle offset in turns. */
    phase: 0,
    /** Swirl tightness and band contrast. */
    turb: 1,
    /** Surge boost toward c2 (0..1), used as the sphere coils to launch. */
    pulse: 0,
    /** 1 draws opaque cel-shaded bands for flat/pixel themes; 0 draws soft glowing plasma. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float isSolid = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.01);
  float len = length(uv);
  float d = len - R;
  vec2 s = uv / R;
  float r2 = min(dot(s, s), 1.0);
  float z = sqrt(max(0.0, 1.0 - r2));
  float edge = 1.0 - z;

  // Project onto a slightly tilted 3D globe and rotate by whole turns per period for seamless churn.
  vec3 globe = vec3(s, z);
  globe.xy = rot2(0.32) * globe.xy;
  globe.yz = rot2(0.26) * globe.yz;
  float spinInt = floor(p_spin + 0.5);
  float angRot = TURN * (spinInt * U + p_turn + p_phase);
  vec2 xzFwd = rot2(angRot) * globe.xz;
  vec2 xzRev = rot2(-angRot) * globe.xz;

  float lon = atan(xzFwd.x, xzFwd.y);
  float lat = asin(clamp(globe.y, -1.0, 1.0));
  float tScale = max(p_turb, 0.2);
  float waveA = 0.5 + 0.5 * cos(3.0 * lon + 2.5 * tScale * lat + 1.5 * sin(2.0 * lat - lon));
  float waveB = 0.5 + 0.5 * sin(2.0 * atan(xzRev.x, xzRev.y) - 2.1 * tScale * lat);
  float ph = fract(p_phase) * 4.0;
  float nA = fbm(xzFwd * (1.6 + 0.85 * tScale) + vec2(globe.y * 1.4, ph));
  float nB = fbm(xzRev * (2.0 + 0.6 * tScale) + vec2(-globe.y * 1.2, ph + 2.7));
  float churn = clamp(0.46 * waveA + 0.18 * waveB + 0.24 * nA + 0.12 * nB, 0.0, 1.0);

  // Soft themes: rich glowing plasma with deep c1 troughs, vivid c0 swirl bands, and bright c2 crests.
  float midMix = smoothstep(0.18, 0.66, churn) * (0.94 - 0.46 * edge) + 0.1 * z;
  vec3 softCol = mix(c1, c0, clamp(midMix, 0.0, 1.0));
  float crest = smoothstep(0.58, 0.88, churn) * (0.42 + 0.58 * z);
  float heart = pow(z, 2.3) * (0.36 + 0.34 * churn) + crest * 0.68 + p_pulse * 0.24;
  softCol = mix(softCol, c2, clamp(heart, 0.0, 0.86));

  // Flat themes: smooth low-frequency painterly swirl bands (no high-frequency confetti dots).
  float smoothChurn = clamp(0.56 * waveA + 0.26 * waveB + 0.18 * nA, 0.0, 1.0);
  float celMid = step(0.42 + 0.24 * edge, smoothChurn + 0.12 * z);
  float celHot = step(0.79, smoothChurn * 0.64 + z * 0.48 + p_pulse * 0.16);
  vec3 celCol = mix(mix(c1, c0, celMid), c2, celHot);

  vec3 col = mix(softCol, celCol, isSolid);
  float bodyA = fill(d);
  float glowA = (1.0 - isSolid) * EDGE * 0.34 * halo(max(d, 0.0), 0.18);
  float outA = max(bodyA, glowA);
  return vec4(inked(col, d), outA);
}`,
});

/**
 * The bright energy rim hugging the overhead sphere: c0 main rim and surges, c1 hot inner line,
 * c2 outer corona glow. Drawn as its own named part so games can recolour or hide the rim alone.
 */
export const overheadRim = defineShape({
  name: 'overhead-rim',
  about:
    'A bright churning energy rim encircling an overhead sphere: c0 main rim band and travelling surges, ' +
    'c1 hot highlight line, c2 outer halo. Solid and crisp when solid = 1.',
  params: {
    radius: 0.8,
    /** Rim band thickness in quad half-size units. */
    rim: 0.07,
    /** Whole turns the rim surges travel per period. */
    spin: 1,
    /** Continuous turn offset in turns. */
    turn: 0,
    /** Constant per-play angle offset in turns. */
    phase: 0,
    /** Extra surge brightening (0..1). */
    pulse: 0,
    /** 1 for opaque flat/pixel rim with no alpha halo. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float isSolid = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.01);
  float len = length(uv);
  float d = len - R;
  float ang = atan(uv.y, uv.x);
  float spinInt = floor(p_spin + 0.5);
  float rot = TURN * (spinInt * U + p_turn + p_phase);

  // Three travelling energy swells running around the sphere rim.
  float swell = 0.5 + 0.5 * cos(3.0 * (ang - rot));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float bandW = max(p_rim * (0.78 + 0.42 * swell), mix(0.005, 1.1 * px, isSolid));
  float bandOn = step(mix(1e-4, 0.7 * px, isSolid), p_rim);

  // Rim sits just inside the outer silhouette so it hugs the sphere edge cleanly.
  float dRim = abs(d + bandW * 0.55) - bandW * 0.55;
  float rimFill = fill(dRim) * bandOn;
  float rimHalo = (1.0 - isSolid) * EDGE * (0.65 + 0.35 * swell) * halo(max(dRim, 0.0), bandW * 1.9 + 0.08) * bandOn;
  float outerCorona = (1.0 - isSolid) * EDGE * 0.42 * halo(max(d, 0.0), 0.22) * smoothstep(-0.04, 0.02, d) * bandOn;

  float hotLine = max(
    stroke(d + bandW * 0.42, max(bandW * 0.26, 0.75 * PIXEL * isSolid)),
    (1.0 - isSolid) * EDGE * 0.7 * halo(abs(d + bandW * 0.42), bandW * 1.1)
  );
  float hotMix = clamp(hotLine * (0.42 + 0.42 * swell + 0.3 * p_pulse), 0.0, 0.9);
  vec3 rimCol = mix(c0, c1, hotMix);
  float outMask = smoothstep(-0.01, 0.05, d) * (1.0 - isSolid);
  vec3 finalCol = mix(rimCol, mix(c0, c2, 0.45), outMask * 0.6);

  float outA = clamp(max(rimFill, max(rimHalo, outerCorona)), 0.0, 1.0);
  float inkD = d * max(1.0, 0.08 / max(bandW, 1e-4));
  return vec4(inked(finalCol, inkD), outA);
}`,
});

/**
 * The light cast onto the floor beneath the overhead sphere. Soft radial illumination in soft
 * themes; crisp concentric solid light bands in flat/pixel themes so flat-fades sees no ghosts.
 */
export const overheadPool = defineShape({
  name: 'overhead-pool',
  about:
    'Light cast onto the ground beneath an overhead charge: c0 main light pool, c1 bright centre, c2 outer ring. ' +
    'Draws crisp solid bands when solid = 1.',
  params: {
    radius: 0.88,
    /** Breathing pulse 0..1. */
    breath: 0.5,
    /** 1 for crisp solid bands on flat/pixel themes, 0 for a soft radial light wash. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float isSolid = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.01);
  float r = length(uv) / R;
  float b = clamp(p_breath, 0.0, 1.0);

  // Soft themes: warm radial light pool falling on the floor beneath the sphere.
  float falloff = clamp(1.0 - r, 0.0, 1.0);
  float softA = pow(falloff, 1.65) * (0.48 + 0.24 * b);
  vec3 softCol = mix(c2, c0, smoothstep(0.05, 0.6, falloff));
  softCol = mix(softCol, c1, pow(falloff, 2.4) * (0.55 + 0.25 * b));

  // Flat themes: sleek, ink-free concentric cast light pool (no heavy cartoon outline competing with the sphere).
  float outerR = R * (0.86 + 0.06 * b);
  float midR = R * (0.58 + 0.06 * b);
  float coreR = R * (0.28 + 0.05 * b);
  float dOuter = length(uv) - outerR;
  float solidA = fill(dOuter);
  vec3 solidCol = mix(c2, c0, step(length(uv), midR));
  solidCol = mix(solidCol, c1, step(length(uv), coreR));

  vec3 col = mix(softCol, solidCol, isSolid);
  float outA = mix(softA, solidA, isSolid);
  return vec4(col, outA);
}`,
});
