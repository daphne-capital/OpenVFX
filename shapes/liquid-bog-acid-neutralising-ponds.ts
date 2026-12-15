// Shapes for liquid.bog-acid-neutralising-ponds: an organic swirling lime slurry cloud spreading across an ochre
// pond surface, and wavy broken-foam surface ripples radiating from the pour point.
import { defineShape } from '../core/define.ts';

/** Swirling milky slurry cloud mixing into an ochre pond surface (draw with space: 'ground'). */
export const slurryCloud = defineShape({
  name: 'slurry-cloud',
  about: 'An organic swirling slurry cloud over a pond mixing basin: c1 marbled ochre water, c0 milky lime plumes and c2 neutralising foam veins.',
  params: {
    /** Outer reach as a fraction of the quad half-size. */
    radius: 0.88,
    /** Spiral wind of the liquid plumes. */
    swirl: 1.4,
    /** Thickness of the milky slurry bands and reaction veins. */
    thickness: 1.0,
    /** Animation phase angle in radians, driven over U. */
    phase: 0.0,
    /** 0 while fully spread; ramps to 1 as the cloud sinks and parts into fading wisps. */
    dissolve: 0.0,
    /** Soft outer glow strength in soft-edged themes. */
    bloom: 0.72,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  // Offset pour hub slightly up-left so the cloud spreads asymmetrically forward from the chute entry.
  vec2 hub = vec2(-0.1, 0.06);
  vec2 q = uv - hub;
  float r = length(q);
  float rad = max(p_radius, 0.04);
  float rn = r / rad;
  float ang = atan(q.y, q.x);

  float seedOff = fract(PLAY * 7.31) * 6.0;
  // Two-pass fluid domain warp: vortex shear plus organic eddy curl.
  float shear = p_phase * 0.88 + p_swirl * 1.15 * (1.0 - smoothstep(0.0, 1.05, rn));
  vec2 swUv = rot2(shear) * q;
  float w1 = fbm(swUv * 2.1 + vec2(seedOff, seedOff * 0.61));
  vec2 warpUv = swUv + 0.24 * vec2(w1 - 0.5, fbm(swUv * 2.1 + vec2(3.7, 1.9)) - 0.5);
  float n1 = fbm(warpUv * 2.75 + vec2(seedOff * 0.7, -p_phase * 0.25));
  float n2 = vnoise(warpUv * 5.0 - vec2(p_phase * 0.55, seedOff * 0.9));

  // Asymmetric organic pond plume silhouette (no rigid pinwheel symmetry).
  float asym = 0.11 * cos(ang - 0.25)
             + 0.08 * sin(ang * 2.0 - p_phase * 0.9 + seedOff)
             + 0.06 * cos(ang * 3.0 + p_phase * 0.65 - seedOff * 0.4)
             + 0.04 * sin(ang * 5.0 - p_phase * 0.5);
  float edgeR = rad * (0.82 + asym + (n1 - 0.5) * 0.34);

  // Sinking dissolution erodes the fluid cloud smoothly into drifting pockets before vanishing cleanly.
  float dis = clamp(p_dissolve, 0.0, 1.25);
  float erode = dis * (0.98 + 0.52 * (1.0 - n1));
  float dBody = (r - edgeR) + erode * rad;

  // Fluid marbled slurry ribbons: mixed harmonics + fbm curl so deep ochre water (c1) marbles clearly between milky plumes (c0).
  float logR = log(max(rn, 0.08));
  float waveA = sin(2.0 * (ang - p_phase * 0.95) + p_swirl * 2.25 * logR + (n1 - 0.5) * 3.4);
  float waveB = cos(3.0 * (ang + p_phase * 0.52) - p_swirl * 1.35 * logR + (n2 - 0.5) * 2.5);
  float swirlField = 0.5 + 0.34 * waveA + 0.22 * waveB;
  float thick = clamp(p_thickness, 0.35, 2.0);

  // Milky lime plumes (c0) curling inside the ochre pond water (c1), keeping rich c1 troughs all the way in.
  float armCut = clamp(0.62 - 0.12 * thick, 0.36, 0.68);
  float plumeD = (armCut - swirlField) * 0.32 + (rn - 0.86) * 0.16;
  float pourHub = fillw(r - rad * (0.19 + 0.06 * thick) - (n2 - 0.5) * 0.06, 0.2);
  float milky = max(fillw(plumeD, 0.2), pourHub);

  // Bright neutralising foam veins & reaction collar (c2) tracing the curling mixing interface.
  float interfaceBand = abs(swirlField - armCut) - (0.085 + 0.045 * thick);
  float foamVeins = fillw(interfaceBand * 0.4, 0.16) * smoothstep(0.12, 0.36, rn);
  float outerFroth = fillw(abs(r - edgeR * 0.78) - (0.05 + 0.03 * thick) * rad, 0.16) * fillw(0.36 - n2, 0.2);
  float accentMask = clamp(max(foamVeins, outerFroth), 0.0, 1.0);

  // Balanced three-colour liquid marbling: c1 ochre water, c0 milky lime cloud, c2 bright fizzing veins.
  vec3 col = mix(c1, c0, milky * 0.95);
  col = mix(col, c2, accentMask * 0.9);
  col *= 0.9 + 0.2 * n1;

  float bodyA = fill(dBody);
  float glowA = EDGE * 0.38 * p_bloom * halo(max(dBody, 0.0), 0.12) * (1.0 - smoothstep(0.86, 1.0, length(uv))) * clamp(1.0 - dis, 0.0, 1.0);
  float a = max(bodyA, glowA);
  return vec4(inked(col, dBody), a);
}`,
});

/** Wavy frothy liquid surface ripple ring radiating from the pour point (draw with space: 'ground'). */
export const slurryRipple = defineShape({
  name: 'slurry-ripple',
  about: 'A wavy liquid surface ripple ring that breaks into frothy arcs as it widens: c0 main crest, c1 inner tint and c2 bright leading edge.',
  params: {
    /** Ring radius in quad half-size units. */
    radius: 0.65,
    /** Ring band width in quad half-size units; 0 draws nothing. */
    width: 0.095,
    /** Organic liquid waviness amplitude. */
    wave: 0.85,
    /** Wave phase in radians. */
    phase: 0.0,
    /** How far the ring breaks into frothy arcs (0 unbroken, 1 broken). */
    breaks: 0.2,
    /** Soft glow strength in soft-edged themes. */
    bloom: 0.6,
  },
  glsl: `vec4 shape(vec2 uv) {
  float vis = smoothstep(0.002, 0.008, p_width);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float seedOff = fract(PLAY * 5.17) * 6.2831853;

  float wr = p_radius + p_wave * (0.036 * sin(ang * 4.0 + p_phase * 1.8 + seedOff)
                                + 0.02 * cos(ang * 7.0 - p_phase * 1.4 - seedOff * 0.5));
  float dRing = abs(r - wr) - p_width * 0.5;

  float arcWave = 0.5 + 0.5 * sin(ang * 4.0 - p_phase * 1.05 + seedOff) * cos(ang * 3.0 + p_phase * 0.6);
  float d = max(dRing, (p_breaks * 0.72 - arcWave) * 0.075);

  float a = max(fill(d), EDGE * 0.48 * p_bloom * halo(max(d, 0.0), p_width * 1.4 + 0.02) * (1.0 - smoothstep(0.86, 0.98, r))) * vis;
  // Keep ink outline delicate on thin ripple arcs so toon and pixel show the ripple's colour clearly.
  float inkD = d * max(1.8, 0.28 / max(p_width, 0.002));
  float bandT = clamp((r - wr) / max(p_width, 0.002) + 0.5, 0.0, 1.0);
  vec3 col = mix(c1, c0, bandT);
  col = mix(col, c2, 0.35 * smoothstep(0.55, 0.95, bandT));
  return vec4(inked(col, inkD), a);
}`,
});
