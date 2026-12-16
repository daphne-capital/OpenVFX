// A soft descending cone of light with gentle internal light shafts, for blessings and heavenly beams.
// Opens from above via p_drop and narrows cleanly shut via p_open, so flat themes exit without grey patches or dithering.
import { defineShape } from '../core/define.ts';

export const blessingCone = defineShape({
  name: 'blessing-cone',
  about: 'A soft cone of light widening downward from above, filled with gently breathing light shafts.',
  params: {
    /** Half-width at the top of the cone, in uv units (0..1). */
    top: 0.22,
    /** Half-width at the bottom of the cone, in uv units (0..1). */
    bottom: 0.9,
    /** Width multiplier (0..1); animate from 0 to 1 on open and back to 0 to narrow cleanly shut. */
    open: 1,
    /** How far down from the top the cone has descended (0..1). */
    drop: 1,
    /** Number of soft light shafts across the cone (rounded to a whole number). */
    shafts: 4,
    /** Subtle shimmer strength along the shafts (0 calm .. 1 gentle breathing). */
    shimmer: 0.35,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float PI = 3.14159265;
  const float TAU = 6.2831853;
  // h = 0 at the top of the quad (sky), h = 1 at the bottom (floor).
  float h = clamp((1.0 - uv.y) * 0.5, 0.0, 1.0);
  float openW = clamp(p_open, 0.0, 1.0);
  float halfW = mix(p_top, p_bottom, h) * openW;
  float live = step(0.015, openW) * step(0.02, p_drop);

  // Normalized lateral position across the cone (-1..1 inside).
  float nx = uv.x / max(halfW, 0.001);
  float ax = abs(nx);

  // Vertical envelope: seamless top melt, smooth curtain drop, gentle elliptical curve hugging the floor ring.
  float topFade = smoothstep(0.0, 0.28, h);
  float dropMask = 1.0 - smoothstep(max(0.0, p_drop - 0.18), p_drop + 0.02, h);
  float curveBottom = h + 0.07 * min(ax * ax, 1.2);
  float botFade = 1.0 - smoothstep(0.86, 1.0, curveBottom);
  float vEnv = topFade * dropMask * botFade;

  // Gentle periodic light shafts radiating down the widening cone.
  float nShafts = max(1.0, floor(p_shafts + 0.5));
  float phase = SEED * TAU + U * TAU * 0.45 * p_shimmer;
  float shaftWave = 0.5 + 0.5 * cos(nx * nShafts * PI + phase * 0.35);
  float breath = 0.86 + 0.14 * sin(U * TAU + nx * 2.5 + SEED * 6.0) * p_shimmer;

  // Soft glowing themes (neon): lush wide volumetric cone + soft dappled shafts.
  float lateralSoft = pow(clamp(1.0 - ax, 0.0, 1.0), 1.35);
  float shaftSoft = pow(shaftWave, 1.65) * (1.0 - smoothstep(0.45, 1.0, ax));
  float softA = (lateralSoft * 0.68 + shaftSoft * 0.36 * breath) * vEnv;
  // Rich c2 outer flanks and lower apron, luminous c0 mid-cone, bright c1 shafts & upper spine.
  float outerWeight = clamp(smoothstep(0.32, 0.80, ax) * 0.85 + smoothstep(0.56, 0.95, h) * 0.50, 0.0, 1.0);
  vec3 softRgb = mix(c0, c2, outerWeight);
  float hiWeight = clamp(shaftSoft * 0.64 + lateralSoft * (1.0 - smoothstep(0.32, 0.88, h)) * 0.38, 0.0, 1.0);
  softRgb = mix(softRgb, c1, hiWeight);

  // Hard-edged flat themes (toon & pixel): crisp solid stylized sunbeam shafts with zero alpha fading.
  float vClip = step(0.08, h) * step(h, p_drop) * step(curveBottom, 0.97);
  float shaftCell = abs(fract((nx * 0.5 + 0.5) * nShafts + 0.5) - 0.5) * 2.0;
  float bandW = (0.38 + 0.2 * (1.0 - min(ax, 1.0))) * openW;
  float flatInside = step(ax, 0.98) * vClip;
  float dShaft = (shaftCell - bandW) * (halfW / max(nShafts, 1.0));
  float flatBody = fillw(dShaft, max(0.05, halfW * 0.16)) * flatInside;
  float flatCore = fillw(dShaft + 0.032 * openW, max(0.04, halfW * 0.12)) * flatInside * step(ax, 0.58);
  float outerBand = step(0.45, ax);
  float innerHi = step(0.5, flatCore);
  vec3 flatRgb = mix(c0, c2, outerBand);
  flatRgb = mix(flatRgb, c1, innerHi);
  float flatA = step(0.5, flatBody);

  float isSoft = smoothstep(0.20, 0.35, EDGE);
  float a = mix(flatA, softA, isSoft) * live;
  vec3 rgb = mix(flatRgb, softRgb, isSoft);
  return vec4(rgb, a);
}`,
});
