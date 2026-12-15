import { defineShape } from '../core/define.ts';

/**
 * Carved octagonal-round kettlestone flagstone disc with radial tempo notches.
 * As `phase` advances (0..1 per beat bar), notches ignite crisply one by one,
 * cool to a warm lingering carved line, and the entire ring relights on each downbeat stomp (`stomp`).
 */
export const kettleStoneSlab = defineShape({
  name: 'kettle-stone-slab',
  about: 'A carved kettlestone tempo ring: c0 lit groove & bevel, c1 carved flagstone body, c2 active tempo notches & stomp relight.',
  params: {
    notches: 8,
    phase: 0,
    stomp: 0,
    glow: 1.1,
    notchW: 1.0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float nCount = max(3.0, floor(p_notches + 0.5));
  float ph = fract(p_phase);
  float st = clamp(p_stomp, 0.0, 1.0);
  float gl = clamp(p_glow, 0.3, 2.2);
  float nw = clamp(p_notchW, 0.5, 1.8);
  float flatMode = step(0.5, p_solid);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Start at top (pi/2) and advance clockwise around the kettlestone ring.
  float cw = fract((1.5707963 - ang) / 6.2831853);

  // Subtle 8-faceted hewn flagstone silhouette well inside r <= 0.70 (zero quad clipping).
  float facet = 0.024 * cos(ang * 8.0);
  float slabR = 0.67 + facet;
  float dSlab = r - slabR;
  float inSlab = fill(dSlab);

  // Concentric carved circular tempo groove at r = 0.46 and inner stomp ring at r = 0.22.
  float grooveHalf = (0.026 + 0.010 * nw) * (PIXEL > 0.07 ? 1.25 : 1.0);
  float dOuterTrack = abs(r - 0.46) - grooveHalf;
  float dInnerTrack = abs(r - 0.22) - grooveHalf * 0.72;
  float inOuterTrack = 1.0 - smoothstep(-0.014, 0.016, dOuterTrack);
  float inInnerTrack = 1.0 - smoothstep(-0.014, 0.016, dInnerTrack);
  float inTracks = max(inOuterTrack, inInnerTrack);

  // Chiselled stone bevel rim near outer edge of the kettlestone.
  float bevel = smoothstep(0.56, 0.65, r) * (1.0 - smoothstep(0.65, 0.69, r));

  // Bold radial tempo notch wedges carved around the ring (r in [0.30, 0.62]).
  float sector = cw * nCount;
  float idx = floor(sector);
  float cellFrac = fract(sector) - 0.5;
  float angularDist = abs(cellFrac) * (6.2831853 / nCount) * max(r, 0.2);
  float halfNotchArc = (0.056 * nw) * (PIXEL > 0.07 ? 1.12 : 1.0);
  float radialBox = max(0.30 - r, r - 0.62);
  float dNotch = max(angularDist - halfNotchArc, radialBox);
  float inNotch = 1.0 - smoothstep(-0.015, 0.016, dNotch);

  // Sequential beat ignition: notch idx flares sharply when curPos hits it, then cools to a dim carved line.
  float curPos = ph * nCount;
  float distBehind = curPos - idx;
  float isLit = step(0.0, distBehind);
  float isCurrent = step(0.0, distBehind) * step(distBehind, 1.0);
  float freshStrike = exp(-max(distBehind, 0.0) * 2.2) * isCurrent;
  float cooledLine = 0.34 * isLit * (1.0 - 0.35 * clamp(distBehind / nCount, 0.0, 1.0));
  float notchEnergy = clamp(max(freshStrike, cooledLine) + st * 0.96, 0.0, 1.25);

  // Stone base: carved flagstone (c1) with subtle stone grain and chiselled c0 bevel.
  float stoneTex = 0.5 + 0.5 * sin(uv.x * 16.0 + sin(uv.y * 14.0));
  vec3 stoneCol = mix(c1, mix(c1, c0, 0.32), bevel * 0.8 + stoneTex * 0.14 * (1.0 - step(0.07, PIXEL)));

  // Carved circular tracks: subdued carved c0 groove at rest, blazing c2 on the stomp relight.
  float trackFlare = clamp((0.32 + 0.68 * st) * min(gl, 1.5), 0.0, 1.0);
  vec3 trackCol = mix(c0, c2, 0.22 + 0.72 * st);
  stoneCol = mix(stoneCol, trackCol, inTracks * (0.36 + 0.58 * trackFlare));

  // Tempo notches: recessed stone socket when unlit -> cooled warm c0/c2 line -> blazing c2/c0 strike!
  vec3 unlitCol = mix(c1, c0, 0.16);
  vec3 cooledCol = mix(c0, c2, 0.45);
  vec3 hotCol = mix(c2, c0, 0.55 + 0.35 * freshStrike);
  vec3 notchCol = mix(unlitCol, cooledCol, clamp(cooledLine * 2.2, 0.0, 1.0));
  notchCol = mix(notchCol, hotCol, clamp((freshStrike + st * 0.95) * min(gl, 1.5), 0.0, 1.0));
  stoneCol = mix(stoneCol, notchCol, inNotch);

  // Soft outer rim glow + active notch bloom on soft themes; clean ink outline on flat themes.
  vec3 col = inked(stoneCol, dSlab);
  float rimGlow = EDGE * (1.0 - flatMode) * (0.40 + 0.42 * st) * clamp(gl * 0.85, 0.3, 1.4) * halo(max(dSlab, 0.0), 0.20);
  float notchGlow = EDGE * (1.0 - flatMode) * max(freshStrike, st * 0.85) * clamp(gl * 0.9, 0.3, 1.5) * halo(max(dNotch, 0.0), 0.13);

  vec3 haloCol = mix(c1, c2, clamp(0.32 + st * 0.58, 0.0, 1.0));
  vec3 outCol = mix(haloCol, col, inSlab);
  outCol = mix(outCol, mix(c2, c0, 0.58), clamp(notchGlow * 0.92, 0.0, 0.92) * inSlab);

  float outA = max(inSlab, rimGlow);
  if (flatMode > 0.5) {
    outA = inSlab;
  }
  return vec4(outCol, outA);
}`,
});
