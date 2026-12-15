// Shapes for light.hearing-test-tone-rings: a recessed glass staircase set into an empty hall floor,
// an acoustic floor reflection frame, and expanding elliptical tone rings that bloom off each lit rung.
import { defineShape } from '../core/define.ts';

const TONE_HELPERS = `
vec4 overTone(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const hallAcousticFloor = defineShape({
  name: 'hall-acoustic-floor',
  about:
    'A recessed architectural floor strip beneath the glass staircase: c0 recessed floor tone, c1 lit guide rails, c2 acoustic grid sheen.',
  params: {
    climb: 0.5,
    tint: 1,
    solid: 0,
  },
  thin: '',
  glsl: `${TONE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Perspective-tapered recessed hallway trench holding the glass steps.
  float taper = mix(0.84, 0.56, clamp(uv.y * 0.5 + 0.5, 0.0, 1.0));
  vec2 q = vec2(abs(uv.x) - taper, abs(uv.y) - 0.86);
  float dBox = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.03;
  float edgeGuard = 1.0 - smoothstep(0.88, 0.99, max(abs(uv.x), abs(uv.y)));

  // Side inlay rails along the staircase trench.
  float dRail = abs(abs(uv.x) - taper) - max(0.022, 0.9 * px);
  float railY = step(abs(uv.y), 0.84);
  float railCov = fill(dRail) * railY * edgeGuard;

  // Soft travelling illumination climbing up the hall floor behind the lit step.
  // Flat/pixel themes keep the interior clear (0 alpha) to prevent grey veils or checkerboard dithering,
  // drawing crisp opaque solid side inlay rails instead.
  float litY = mix(-0.8, 0.8, clamp(p_climb, 0.0, 1.0));
  float wash = exp(-abs(uv.y - litY) * 3.0);
  float bodyA = fill(dBox) * edgeGuard * (1.0 - S) * (0.24 + 0.24 * wash * clamp(p_tint, 0.3, 1.8));

  // Subtle horizontal floor joints (soft themes only) + crisp opaque end-cap ticks along rails (flat themes).
  float joints = 1.0 - smoothstep(0.02, 0.06, abs(fract(uv.y * 4.0 + 0.5) - 0.5));
  vec3 floorRgb = mix(c0, c2, joints * 0.4 + wash * 0.45);
  vec4 col = vec4(floorRgb, clamp(bodyA, 0.0, 1.0));

  float dRailFlat = abs(abs(uv.x) - taper) - max(0.032, 1.15 * px);
  float railUse = mix(railCov, fill(dRailFlat) * railY * edgeGuard, S);
  vec3 railRgb = mix(c2, c1, 0.35 + 0.65 * wash);
  col = overTone(vec4(S > 0.5 ? inked(railRgb, dRailFlat) : railRgb, clamp(railUse * mix(0.78, 1.0, S), 0.0, 1.0)), col);
  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const glassStaircase = defineShape({
  name: 'glass-staircase',
  about:
    'A flight of thin glass steps (3 to 8 rungs) lighting in turn from bottom (c0) through middle (c1) to top (c2) with a longer final ring.',
  params: {
    rungs: 6,
    climb: 0.5,
    tint: 1,
    topGlow: 0,
    solid: 0,
    fadeOut: 1,
  },
  thin: '',
  glsl: `${TONE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rungs = clamp(floor(p_rungs + 0.5), 3.0, 8.0);
  float tintK = clamp(p_tint, 0.25, 2.0);
  float climbPos = clamp(p_climb, 0.0, 1.0) * (rungs - 1.0);
  float shrink = clamp(p_fadeOut, 0.0, 1.0);
  float edgeGuard = 1.0 - smoothstep(0.88, 0.99, max(abs(uv.x), abs(uv.y)));

  vec4 col = vec4(0.0);
  // Fixed 8-step loop (WGSL-portable and within the 8-step source rule).
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi, rungs - 0.5);
    float frac = fi / max(rungs - 1.0, 1.0);

    // Perspective step geometry: wider lower treads narrowing subtly toward the top step.
    float cy = mix(-0.72, 0.72, frac);
    float hw = mix(0.74, 0.46, frac) * mix(0.25, 1.0, shrink);
    float hh = (0.34 / max(rungs, 3.0)) * mix(1.0, 1.18, S) * mix(0.25, 1.0, shrink);
    hh = max(hh, max(0.032, 1.1 * px));

    vec2 sq = abs(uv - vec2(0.0, cy)) - vec2(hw, hh);
    float dStep = length(max(sq, 0.0)) + min(max(sq.x, sq.y), 0.0) - 0.018;

    // Step illumination: lights cleanly as climbPos reaches fi, holds warm afterglow, top step lingers longest.
    float reached = smoothstep(fi - 0.55, fi + 0.08, climbPos);
    float activePeak = exp(-abs(climbPos - fi) * 2.1);
    float isTop = step(rungs - 1.5, fi);
    float lit = clamp(reached * 0.42 + activePeak * 0.85 + isTop * p_topGlow * 0.95, 0.0, 1.0);

    // Thin beveled glass edge & translucent tinted glass body.
    float rimW = max(0.016 + 0.008 * tintK, 0.9 * px);
    float dRim = abs(dStep + rimW * 0.5) - rimW * 0.5;
    float fillCov = fill(dStep) * on * edgeGuard;
    float rimCov = max(fill(dRim), (1.0 - S) * EDGE * 0.6 * halo(max(dStep, 0.0), 0.05 + 0.04 * lit)) * on * edgeGuard;

    // Gradient from bottom (c0 = secondary) -> mid (c1 = primary) -> upper/top (c2 = accent).
    vec3 lowMid = mix(c0, c1, clamp(frac * 2.0, 0.0, 1.0));
    vec3 stepBase = mix(lowMid, c2, clamp((frac - 0.45) * 1.9, 0.0, 1.0));
    // Crisp specular glass sheen along the front lip of each step; in flat themes unlit steps stay quiet c0
    // and snap crisply into their pitch colour + bright front lip as the tone climbs onto them.
    float lip = smoothstep(-hh * 0.15, hh * 0.9, (uv.y - cy));
    vec3 softRgb = mix(stepBase, mix(c1, c2, 0.5 + 0.5 * frac), lip * 0.45 + lit * 0.42);
    vec3 flatRgb = mix(c0, stepBase, clamp(0.28 + lit * 0.95, 0.0, 1.0));
    flatRgb = mix(flatRgb, c2, step(0.45, lip) * step(0.35, lit) * 0.72);
    vec3 stepRgb = mix(softRgb, flatRgb, S);

    float bodyA = fillCov * mix(clamp(0.18 * tintK + lit * (0.42 + 0.22 * tintK), 0.14, 0.92), 1.0, S);
    float outA = max(bodyA, rimCov * mix(0.42 + 0.58 * lit, 1.0, S));
    // In flat themes the steps shrink cleanly to 0 without fading alpha (no grey ghost in toon or dither in pixel).
    float fadeA = mix(shrink, step(0.22, shrink), S);
    vec3 outRgb = S > 0.5 ? inked(stepRgb, dStep * max(1.0, 0.05 / max(hh, 0.02))) : stepRgb;
    col = overTone(vec4(outRgb, clamp(outA * fadeA, 0.0, 1.0)), col);
  }
  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const toneRing = defineShape({
  name: 'tone-ring',
  about:
    'An expanding elliptical acoustic tone ring blooming off a glass step: c0 ring body, c1 hot inner crest, c2 harmonic outer echo.',
  params: {
    radius: 0.5,
    width: 0.1,
    echo: 0,
    solid: 0,
  },
  thin: 'width',
  glsl: `${TONE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, mix(1e-4, 0.9 * px, S));
  float on = step(mix(0.002, max(0.026, 0.9 * px), S), p_width);
  float edgeGuard = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));

  // Elliptical acoustic ring lying flat around the glass step.
  vec2 ep = uv * vec2(1.12, 1.85);
  float r = length(ep);
  float dMain = abs(r - p_radius) - w * 0.5;
  float mainA = max(fill(dMain), (1.0 - S) * EDGE * 0.7 * halo(max(dMain, 0.0), w * 1.8 + 0.025)) * on * edgeGuard;

  float hot = 1.0 - clamp(abs(r - p_radius) / max(w * 0.5, 0.001), 0.0, 1.0);
  vec3 mainRgb = mix(c0, c1, hot * 0.7);
  vec4 col = vec4(mainRgb, clamp(mainA, 0.0, 1.0));

  // Optional secondary harmonic echo ring for the longer-ringing topmost step.
  if (p_echo > 0.05) {
    float r2 = max(0.08, p_radius * 0.68);
    float w2 = w * 0.72;
    float dEcho = abs(r - r2) - w2 * 0.5;
    float echoA = max(fill(dEcho), (1.0 - S) * EDGE * 0.55 * halo(max(dEcho, 0.0), w2 * 1.8 + 0.02)) * on * edgeGuard * clamp(p_echo, 0.0, 1.0);
    col = overTone(vec4(mix(c2, c1, 0.45), clamp(echoA * mix(0.85, 1.0, S), 0.0, 1.0)), col);
  }

  float inkD = dMain * max(1.0, 0.14 / max(w, 1e-4));
  return vec4(S > 0.5 && w > 0.045 ? inked(col.rgb, inkD) : col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});
