// Custom WGSL-portable fragment shapes for earth.warm-stone-massage-glow:
// flat river-worn basalt cobbles whose warm golden sheen blooms outward from centre to rim,
// a compact sunlit riverbank shadow/glow bed, and concentric thermal warmth rings.
import { defineShape } from '../core/define.ts';

/**
 * A flat, river-worn oblong basalt cobble resting on a sunny riverbank.
 * Across U (0..1) a warm golden sheen visibly spreads outward from the stone's centre toward its darker rim,
 * while a directional afternoon sun band shifts across the smooth flat top according to p_sunAngle.
 * c0 is the deep basalt outer stone, c1 the warm amber inner soak, c2 the afternoon sunlit specular sheen.
 */
export const basaltCobble = defineShape({
  name: 'basalt-cobble',
  about: 'A flat river-worn basalt cobble whose warm sheen spreads outward from centre to edge in afternoon sun.',
  params: {
    scale: 1,
    sunAngle: 0.75,
    glowDepth: 1,
    sheen: 1,
    shapeSeed: 0.2,
    calm: 0,
    glow: 0.5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_scale, 0.0);
  float live = step(max(0.75 * px, 0.05), sc);

  vec2 p = uv / max(sc, 1e-3);
  // Flat oblong river-cobble silhouette: slightly broader resting base, smoothly rounded upper tabletop crown.
  float ang = atan(p.y, p.x);
  float asym = 1.0 + 0.07 * cos(ang * 2.0 + p_shapeSeed * 6.283) + 0.045 * sin(ang * 3.0 - p_shapeSeed * 5.2);
  // Superellipse-like flat pebble profile with clean halo margin inside the quad.
  vec2 ep = vec2(p.x * 1.14, (p.y + 0.03) * 1.42);
  float r2 = pow(abs(ep.x), 2.35) + pow(abs(ep.y), 2.35);
  float r = pow(max(r2, 1e-5), 1.0 / 2.35) / max(asym, 0.72);
  float d = (r - 0.72) * sc;

  // Dramatic periodic afternoon sun-soak wave (0..1..0 across U = 0..1 so loop closes seamlessly):
  // starts as a small warm heart inside dark basalt and blooms outward until the edges turn golden too.
  float breath = 0.5 - 0.5 * cos(U * 6.2831853);
  float soakWave = mix(0.20, 1.0, mix(breath, 0.62, p_calm));
  float soakRadius = clamp((0.28 + 0.62 * p_glowDepth) * soakWave, 0.14, 1.25);

  float radial = clamp(r / 0.72, 0.0, 1.0);
  // Warm amber core blooms steadily outward toward the rim as soakRadius rises.
  float warmMask = 1.0 - smoothstep(soakRadius * 0.18, soakRadius * 0.92 + 0.06, radial);
  float edgeWarm = smoothstep(0.62, 0.98, soakRadius) * (1.0 - smoothstep(0.76, 1.02, radial));
  float mineralTex = 0.5 + 0.5 * sin(p.x * 18.0 + p_shapeSeed * 11.0) * cos(p.y * 22.0 - p_shapeSeed * 8.0);
  // Subtle terraced rim bevel showing the flat tabletop face of the river cobble.
  float topFace = 1.0 - smoothstep(0.56, 0.84, radial);

  // Directional afternoon sun sheen across the smooth top face, controlled by p_sunAngle.
  vec2 sunDir = vec2(cos(p_sunAngle), sin(p_sunAngle));
  float sunProj = dot(ep, sunDir);
  float sheenBand = smoothstep(0.05, 0.72, sunProj) * topFace * clamp(p_sheen, 0.25, 2.0);
  float rimGlint = smoothstep(0.35, 0.82, sunProj) * smoothstep(0.52, 0.86, radial) * (1.0 - smoothstep(0.86, 0.99, radial)) * clamp(p_sheen, 0.25, 2.0);
  float flatCrown = smoothstep(0.38, 0.88, sunProj + 0.25 * topFace) * topFace * (0.45 + 0.55 * soakWave) * clamp(p_sheen * 0.75, 0.2, 1.4);

  // Soft themes blend smoothly; flat themes render crisp painterly warmth rings stepping outward across the basalt.
  float flatTheme = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float steppedWarm = mix(warmMask, smoothstep(0.24, 0.36, warmMask) * 0.52 + smoothstep(0.58, 0.72, warmMask) * 0.48, flatTheme * 0.7);
  float totalWarm = clamp(steppedWarm * 0.88 + edgeWarm * 0.45 - mineralTex * 0.07, 0.0, 1.0);

  vec3 stone = mix(c0, c1, totalWarm);
  stone = mix(stone, c2, clamp(sheenBand * 0.42 + rimGlint * 0.55 + flatCrown * 0.38, 0.0, 1.0));

  float inkD = d * max(1.0, 0.11 / max(sc * 0.45, 1e-3));
  float bodyA = fillw(d, max(sc * 0.48, 0.05)) * live;
  float haloA = EDGE * 0.32 * p_glow * halo(max(d, 0.0), 0.12 * sc + 0.015) * live;
  float alpha = max(bodyA, haloA);
  return vec4(inked(stone, inkD), alpha);
}`,
});

/**
 * Grounded riverbank contact shadow & sunlit warm rim lying beneath the basalt stones.
 * In soft themes it draws a soft warm sunlit halo + directional shadow; in flat themes it draws
 * a sleek grounded riverbank shadow band & crisp warm outer rim ring (never a giant solid platter).
 * c0 is the shaded riverbank side, c1 the warm sunlit glow, c2 the bright sunward rim.
 */
export const cobbleSunPool = defineShape({
  name: 'cobble-sun-pool',
  about: 'A grounded directional riverbank shadow and subtle sunlit halo resting beneath the basalt cobbles.',
  params: {
    scale: 1,
    sunAngle: 0.75,
    glowDepth: 1,
    calm: 0,
    glow: 0.55,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_scale, 0.0);
  float live = step(max(0.75 * px, 0.06), sc);

  vec2 p = uv / max(sc, 1e-3);
  vec2 sunDir = vec2(cos(p_sunAngle), sin(p_sunAngle));
  vec2 shadowP = (p + sunDir * 0.12) * vec2(1.05, 1.75);
  vec2 poolP = (p - sunDir * 0.05) * vec2(1.02, 1.68);

  float breath = 0.5 - 0.5 * cos(U * 6.2831853);
  float pulseAmt = mix(breath, 0.55, p_calm);
  float rPool = length(poolP);
  float rShadow = length(shadowP);

  float softTheme = smoothstep(0.15, 0.35, EDGE);

  // Soft themes: glowing warm riverbank bed + directional underside shadow (cleanly inside quad).
  float poolGlow = exp(-pow(rPool * 1.55, 2.0)) * (0.30 + 0.24 * pulseAmt * p_glowDepth);
  float shadowBand = exp(-pow(rShadow * 1.78, 2.0)) * 0.28;
  float softA = clamp(max(poolGlow, shadowBand), 0.0, 0.54) * live;

  // Flat themes: sleek hollow sunlit riverbank ring + compact cast shadow crescent (never a giant filled disc).
  float ringW = max(0.05 * (0.8 + 0.25 * pulseAmt), 0.7 * px / max(sc, 1e-3));
  float dRim = (abs(rPool - (0.76 + 0.04 * pulseAmt)) - ringW) * sc;
  float dShadow = (rShadow - 0.52) * sc;
  float flatA = max(fillw(dRim, max(ringW * sc * 2.0, 0.04)), fillw(dShadow, max(sc * 0.35, 0.05))) * live;

  float sunBias = clamp(0.5 + 0.58 * dot(normalize(p + vec2(1e-4)), sunDir), 0.0, 1.0);
  vec3 col = mix(c0, c1, clamp(sunBias * 0.72 + 0.22 * pulseAmt, 0.0, 1.0));
  col = mix(col, c2, clamp(smoothstep(0.66, 0.98, sunBias) * (0.45 + 0.35 * pulseAmt), 0.0, 1.0));

  float a = mix(flatA, softA, softTheme);
  return vec4(col, a);
}`,
});

/**
 * Concentric thermal warmth waves expanding smoothly outward from the sun-soaked basalt cobbles.
 * Uses two staggered periodic waves over U (0..1) so U = 0 and U = 1 join seamlessly.
 * c0 is the warm outer shimmer ring, c1 the golden middle ring, c2 the bright inner release glint.
 */
export const cobbleWarmthWave = defineShape({
  name: 'cobble-warmth-wave',
  about: 'Concentric warm golden thermal rings breathing outward from the sun-soaked basalt stones.',
  params: {
    width: 0.055,
    reach: 1,
    calm: 0,
    glow: 0.65,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = max(p_width, 0.0) * 0.5;
  float live = step(0.004, halfW);

  // Flattened riverbank perspective with ample headroom so rings and soft halos never touch the quad border.
  vec2 ep = vec2(uv.x * 1.12, uv.y * 1.82);
  float r = length(ep);

  float t1 = U;
  float t2 = fract(U + 0.5);
  float env1 = sin(t1 * 3.14159265);
  float env2 = sin(t2 * 3.14159265);

  float r1 = mix(0.28, 0.78, mix(t1, 0.45, p_calm * 0.65));
  float r2 = mix(0.28, 0.78, mix(t2, 0.72, p_calm * 0.65));

  float w1 = halfW * env1;
  float w2 = halfW * env2;
  float drawW1 = max(w1, 0.55 * px) * step(0.003, w1);
  float drawW2 = max(w2, 0.55 * px) * step(0.003, w2);

  float d1 = abs(r - r1) - drawW1;
  float d2 = abs(r - r2) - drawW2;

  float a1 = max(fillw(d1, max(drawW1 * 2.2, 0.03)), EDGE * 0.42 * p_glow * halo(max(d1, 0.0), drawW1 * 2.5 + 0.025)) * step(0.003, w1);
  float a2 = max(fillw(d2, max(drawW2 * 2.2, 0.03)), EDGE * 0.42 * p_glow * halo(max(d2, 0.0), drawW2 * 2.5 + 0.025)) * step(0.003, w2);

  float a = max(a1, a2) * live;
  float innerHot = 1.0 - smoothstep(0.28, 0.88, r);
  vec3 col = mix(c0, c1, clamp(innerHot * 0.75 + 0.15, 0.0, 1.0));
  col = mix(col, c2, clamp(innerHot * innerHot * 0.65, 0.0, 1.0));
  return vec4(col, a);
}`,
});
