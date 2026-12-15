// Custom SDF shapes for ui.skill-tree-node-unlock: a brass orrery node kindling from its centre outward,
// nested rotating celestial gimbal rings with orbiting beads, an ignition star flare, and an expanding bloom ring.
import { defineShape } from '../core/define.ts';

/**
 * Brass orrery node that brightens from its centre outward like a planet catching lamplight.
 * c0: illuminated node body (primary), c1: engraved brass bezel & meridian bands (secondary), c2: hot lamplight centre (core).
 */
export const orreryOrb = defineShape({
  name: 'orrery-orb',
  about: 'A brass orrery skill node that kindles from its centre outward with meridian bands and a warm rim bezel.',
  params: { radius: 0.56, kindle: 0.5, bloom: 0.2, spin: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rad = max(p_radius, 0.04);
  float dOrb = r - rad;
  float soft = step(0.2, EDGE);
  float cov = fillw(dOrb, max(rad * 1.4, 0.1));

  // Rotate local coordinates gently for etched brass meridian arcs across the planet face.
  vec2 rp = rot2(p_spin) * (uv / rad);
  float merid1 = 1.0 - smoothstep(0.03, 0.09, abs(rp.y));
  float merid2 = 1.0 - smoothstep(0.03, 0.09, abs(rp.x * 1.65 - 0.15 * (1.0 - rp.y * rp.y)));
  float bezel = 1.0 - smoothstep(0.0, rad * 0.14, abs(r - rad * 0.88));
  float brassMark = clamp(max(bezel, max(merid1, merid2) * 0.65 * step(r, rad * 0.84)), 0.0, 1.0);

  // Centre-outward kindling wave: expands radially from 0 to rad as p_kindle rises 0..1.
  float k = clamp(p_kindle, 0.0, 1.0);
  float litFront = smoothstep(k * 1.18 + 0.08, max(k * 1.18 - 0.36, -0.05), r / rad);
  float lampSpec = 1.0 - smoothstep(0.0, rad * 0.52, length(uv - vec2(-rad * 0.22, rad * 0.24)));

  // Soft-theme warm lamplight shading + gentle outer glow decaying inside quad.
  vec3 softBase = mix(c1, c0, clamp(0.25 + 0.75 * litFront, 0.0, 1.0));
  softBase = mix(softBase, c1, brassMark * 0.55);
  softBase = mix(softBase, c2, clamp(litFront * (0.45 + 0.4 * k) * (1.0 - smoothstep(0.0, rad * 0.72, r)) + lampSpec * 0.48 * k, 0.0, 0.92));

  // Flat themes: crisp cel-shaded brass node with bright kindling core disc and solid bezel ring.
  float flatLit = step(r / rad, k * 1.05);
  vec3 flatBase = mix(c1, c0, flatLit);
  flatBase = mix(flatBase, c1, step(0.55, brassMark));
  flatBase = mix(flatBase, c2, step(r, rad * (0.28 + 0.24 * k)) * step(0.15, k));

  vec3 bodyCol = mix(flatBase, softBase, soft);
  bodyCol = inked(bodyCol, dOrb * max(1.0, 0.1 / max(rad, 0.01)));

  float quadFade = 1.0 - smoothstep(0.68, 0.98, r);
  float outerGlow = EDGE * halo(max(dOrb, 0.0), max(p_bloom, 0.03)) * (0.35 + 0.5 * k) * quadFade * step(0.04, rad);
  float a = mix(cov, max(cov, outerGlow), soft);
  vec3 finalCol = mix(c0, bodyCol, clamp(cov / max(a, 0.001), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/**
 * Nested rotating celestial orrery gimbal rings with engraved cardinal ticks and orbiting moon-beads.
 * c0: brass gimbal rings (secondary), c1: orbiting moon-beads & cardinal notches (accent), c2: bright highlights (core).
 */
export const orreryRings = defineShape({
  name: 'orrery-rings',
  about: 'Up to four rotating celestial orrery rings with degree notches and orbiting brass moon-beads.',
  params: { inner: 0.48, outer: 0.84, count: 2, width: 0.042, spin: 0, bead: 0.055, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float hw = p_width * 0.5;
  // Cut off cleanly before thinning into a dotted hairline on flat themes while keeping rings solid in pixel art.
  float on = step(0.013, hw);
  float drawHw = max(hw, 0.72 * PIXEL);
  int cnt = int(clamp(floor(p_count + 0.5), 1.0, 4.0));

  float dRingA = 1e4;
  float dRingB = 1e4;
  float dBeads = 1e4;
  for (int i = 0; i < 4; i++) {
    if (i < cnt) {
      float fi = float(i);
      float frac = cnt > 1 ? fi / float(cnt - 1) : 0.35;
      float ringR = mix(p_inner, p_outer, frac);
      float isOdd = step(0.5, mod(fi, 2.0));
      float dir = isOdd < 0.5 ? 1.0 : -1.0;
      float turn = p_spin * dir * (1.0 + 0.35 * fi) + p_phase * 6.2831853 + fi * 1.5707963;

      float dR = abs(r - ringR) - drawHw;
      if (isOdd < 0.5) {
        dRingA = min(dRingA, dR);
      } else {
        dRingB = min(dRingB, dR);
      }

      // Orbiting moon-bead riding directly on this gimbal ring.
      vec2 beadPos = ringR * vec2(cos(turn), sin(turn));
      float dB = length(uv - beadPos) - max(p_bead * (1.0 - 0.1 * fi), 0.9 * PIXEL);
      // Opposite smaller counterweight pip 180 degrees across.
      float dB2 = length(uv + beadPos) - max(p_bead * 0.58, 0.75 * PIXEL);
      dBeads = min(dBeads, min(dB, dB2));
    }
  }

  float dRings = min(dRingA, dRingB);
  float soft = step(0.2, EDGE);
  float edgeFade = 1.0 - smoothstep(0.78, 0.98, r);

  float ringACov = fillw(dRingA, max(drawHw * 2.2, 0.05)) * on;
  float ringBCov = fillw(dRingB, max(drawHw * 2.2, 0.05)) * on;
  float ringCov = max(ringACov, ringBCov);
  float beadCov = fillw(dBeads, max(p_bead * 1.6, 0.05)) * on * step(0.005, p_bead);
  float solidCov = max(ringCov, beadCov);

  float ringAGlow = EDGE * halo(max(dRingA, 0.0), max(p_width * 2.1, 0.03)) * 0.45 * edgeFade * on;
  float ringBGlow = EDGE * halo(max(dRingB, 0.0), max(p_width * 2.1, 0.03)) * 0.48 * edgeFade * on;
  float beadGlow = EDGE * halo(max(dBeads, 0.0), max(p_bead * 2.2, 0.04)) * 0.65 * edgeFade * on * step(0.005, p_bead);
  float aSoft = max(solidCov, max(max(ringAGlow, ringBGlow), beadGlow));

  vec3 ringACol = mix(c0, c2, 0.24 * (1.0 - smoothstep(0.0, max(drawHw, 0.004), abs(dRingA + drawHw))));
  vec3 ringBCol = mix(c1, c2, 0.24 * (1.0 - smoothstep(0.0, max(drawHw, 0.004), abs(dRingB + drawHw))));
  vec3 ringsMix = mix(ringACol, ringBCol, clamp(ringBCov / max(ringCov, 0.001), 0.0, 1.0));
  vec3 beadCol = mix(c1, c2, 0.52 * (1.0 - smoothstep(-p_bead, 0.0, dBeads)));
  vec3 glowBase = mix(c0, c1, step(ringAGlow, max(ringBGlow, beadGlow)));
  vec3 softCol = mix(glowBase, mix(ringsMix, beadCol, clamp(beadCov / max(solidCov, 0.001), 0.0, 1.0)), clamp(solidCov / max(aSoft, 0.001), 0.0, 1.0));

  float useAccentFlat = step(min(dRingB, dBeads), dRingA);
  vec3 flatCol = mix(c0, c1, useAccentFlat);
  flatCol = mix(flatCol, c2, step(dBeads, -p_bead * 0.42));
  float dUnion = min(dRings, dBeads);
  flatCol = inked(flatCol, dUnion * max(1.0, 0.15 / max(drawHw, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(solidCov, aSoft, soft));
}`,
});

/**
 * Crisp multi-ray celestial star flare bursting behind the node on unlock.
 * c0: star rays (accent), c1: blazing flare centre (core), c2: outer soft aura (primary).
 */
export const orreryFlare = defineShape({
  name: 'orrery-flare',
  about: 'A sharp alternating-ray celestial star flare that snaps open when a skill node unlocks.',
  params: { radius: 0.88, rays: 8, sharp: 2.2, inner: 0.22, rot: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rad = max(p_radius, 0.0);
  float on = step(max(0.015, 1.5 * px), rad);
  float r = length(uv);
  float ang = atan(uv.y, uv.x + 1e-6) + p_rot;

  float cnt = max(floor(p_rays + 0.5), 4.0);
  float sector = floor((ang / 6.2831853 + 1.0) * cnt);
  float s = abs(fract((ang / 6.2831853 + 1.0) * cnt) - 0.5) * 2.0;
  // Alternating major and minor compass rays for a crisp celestial astrolabe star.
  float alt = mod(sector, 2.0) < 0.5 ? 1.0 : 0.64;
  float edge = mix(p_inner, alt, pow(clamp(1.0 - s, 0.0, 1.0), p_sharp)) * max(rad, 0.001);
  float d = r - edge;

  float soft = step(0.2, EDGE);
  float edgeFade = 1.0 - smoothstep(0.75, 0.98, r);
  float cov = fillw(d, max(rad * 0.8, 0.06)) * on;
  float bloom = EDGE * halo(max(d, 0.0), max(rad * 0.28, 0.04)) * 0.55 * edgeFade * on;
  float aSoft = max(cov, bloom);

  float hot = 1.0 - smoothstep(0.0, max(rad * 0.45, 0.01), r);
  vec3 softCol = mix(c2, c0, clamp(cov / max(aSoft, 0.001), 0.0, 1.0));
  softCol = mix(softCol, c1, hot * cov);

  vec3 flatCol = mix(c0, c1, step(r, rad * 0.34));
  flatCol = inked(flatCol, d * max(1.0, 0.12 / max(rad * 0.25, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(cov, aSoft, soft));
}`,
});

/**
 * Smooth round warm unlock wave expanding cleanly from the node rim and thinning to nothing.
 * c0: warm unlock halo (primary), c1: bright inner rim (core).
 */
export const orreryWave = defineShape({
  name: 'orrery-wave',
  about: 'A round warm unlock wave expanding from a kindling skill node and thinning cleanly away.',
  params: { radius: 0.72, width: 0.07, bloom: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float sd = r - p_radius;
  float hw = p_width * 0.5;
  float on = step(max(0.004, 1.35 * px), hw);
  float drawHw = max(hw, 0.72 * PIXEL);
  float d = abs(sd) - drawHw;

  float soft = step(0.2, EDGE);
  float edgeFade = 1.0 - smoothstep(0.76, 0.98, r);

  float bodySoft = fillw(d, max(drawHw * 2.4, 0.06));
  float haloSoft = EDGE * halo(max(d, 0.0), max(p_bloom, 0.02)) * 0.58 * edgeFade;
  float aSoft = max(bodySoft, haloSoft) * step(0.0015, hw);
  float inner = 1.0 - smoothstep(-drawHw, drawHw, sd);
  vec3 softCol = mix(c0, c1, inner * 0.52 * bodySoft);

  float aFlat = stroke(sd, max(hw, 0.72 * PIXEL)) * on;
  vec3 flatCol = mix(c1, c0, step(-hw * 0.3, sd));
  flatCol = inked(flatCol, d * max(1.0, 0.16 / max(drawHw, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(aFlat, aSoft, soft));
}`,
});
