// Fracture shapes for structural collapses: jagged horizontal floor seams and downward stress cracks
// sweeping down a building, tower or bridge from top to bottom.
import { defineShape } from '../core/define.ts';

/**
 * Progressive top-to-bottom structural fracture lines inside a building silhouette.
 * Place the quad at `[0, height * 0.5]` with `size: [hw, hh]` leaving margin outside `w` and `h`, and pass the
 * same `hw`, `hh`, `w`, `h` as parameters so crack thickness and jaggedness stay true at any aspect ratio.
 * `progress` sweeps 0..1 from the top tier down to the bottom; each tier snaps open and thins cleanly to 0.
 * c0 is the main fracture line, c1 the hot fresh rupture core, c2 the cooled stress edge.
 */
export const collapseCracks = defineShape({
  name: 'collapse-cracks',
  about: 'Jagged horizontal floor fractures and downward stress cracks snapping open in sequence from top to bottom.',
  params: {
    hw: 2.2,
    hh: 2.6,
    w: 2.8,
    h: 4.0,
    tiers: 4,
    progress: 0.5,
    width: 0.095,
    jag: 0.16,
    bloom: 1,
  },
  glsl: `float crackKink(float x, float s) {
  float i = floor(x);
  float f = x - i;
  return mix(hash21(vec2(i, s)), hash21(vec2(i + 1.0, s)), f) * 2.0 - 1.0;
}
float crackSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * p_hw, uv.y * p_hh);
  float s0 = 5.0 + fract(PLAY * 13.7 + SEED * 7.3) * 61.0;
  float px = max(PIXEL * max(p_hw, p_hh), 0.008);
  // Keep a clean margin inside the quad edge so soft glows never clip into flat sides.
  float edgeMask = (1.0 - smoothstep(0.84, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.96, abs(uv.y)));

  float body = 0.0;
  float hot = 0.0;
  float glowA = 0.0;
  float dRim = 9.0;
  float tierCount = clamp(floor(p_tiers + 0.5), 1.0, 6.0);
  float tierStep = p_h / max(tierCount, 1.0);

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float live = fi < tierCount ? 1.0 : 0.0;
    float frac = tierCount <= 1.5 ? 0.5 : fi / max(tierCount - 1.0, 1.0);
    float yk = mix(p_h * 0.44, -p_h * 0.36, frac);
    // Start tier 0 slightly pre-cracked at progress = 0 so the very first frame already reads as a fracture.
    float tk = mix(-0.04, 0.60, frac);
    float lu = clamp((p_progress - tk) / 0.40, 0.0, 1.0);
    float on = live * step(0.001, lu) * step(lu, 0.999);

    // Crack tears rapidly across the width, holds briefly, then thins to zero so flat themes never ghost.
    float open = smoothstep(0.0, 0.14, lu);
    float thin = smoothstep(0.0, 0.06, lu) * (1.0 - smoothstep(0.36, 0.92, lu));
    float w = p_width * thin * on;
    float vis = step(px * 0.35, w) * on;

    // Jagged horizontal floor seam across [-halfW, +halfW].
    float halfW = p_w * 0.5 * (0.28 + 0.72 * open);
    float xSample = p.x / max(p_w * 0.16, 0.18) + fi * 4.3;
    float zig = (crackKink(xSample, s0 + fi * 9.0) + 0.45 * crackKink(xSample * 2.3, s0 + fi * 19.0 + 3.0)) * p_jag;
    float dx = max(abs(p.x) - halfW, 0.0);
    float dy = abs((p.y - yk) - zig);
    float dMain = length(vec2(dx, dy));

    // Three downward stress fissures (two interior + one near a wall) telegraphing the vertical buckle.
    float b1x = (hash21(vec2(s0 + 1.0, fi * 7.0 + 2.0)) - 0.5) * p_w * 0.58;
    float b2x = (hash21(vec2(s0 + 4.0, fi * 7.0 + 5.0)) - 0.5) * p_w * 0.58;
    float wallSide = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float b3x = wallSide * p_w * 0.44;
    float sl1 = (hash21(vec2(s0 + 9.0, fi * 7.0 + 3.0)) - 0.5) * p_w * 0.22;
    float sl2 = (hash21(vec2(s0 + 13.0, fi * 7.0 + 6.0)) - 0.5) * p_w * 0.22;
    float drop = tierStep * 0.82 * smoothstep(0.04, 0.40, lu);
    float dB1 = crackSeg(p, vec2(b1x, yk), vec2(b1x + sl1, yk - drop));
    float dB2 = crackSeg(p, vec2(b2x, yk), vec2(b2x + sl2, yk - drop * 0.85));
    float dB3 = crackSeg(p, vec2(b3x, yk + tierStep * 0.12), vec2(b3x - wallSide * p_w * 0.06, yk - drop * 0.72));
    float dBranch = min(min(dB1, dB2), dB3);

    float d = min(dMain, dBranch + w * 0.24);
    float wSafe = max(w, px * 0.7);
    float scale = 1.0 / max(max(p_hw, p_hh), 0.5);
    float dUv = (d - wSafe) * scale;
    float dCoreUv = (d - wSafe * 0.44) * scale;

    float tierBody = fill(dUv * 2.8) * vis;
    float fresh = 1.0 - smoothstep(0.08, 0.52, lu);
    float tierHot = fill(dCoreUv * 2.8) * vis * fresh;
    float tierGlow = EDGE * p_bloom * halo(max(d - wSafe, 0.0) * scale, 0.15) * thin * on;

    body = max(body, tierBody);
    hot = max(hot, tierHot);
    glowA = max(glowA, tierGlow);
    dRim = min(dRim, dUv + (1.0 - vis) * 9.0);
  }

  float aBody = body * edgeMask;
  float aGlow = glowA * 0.7 * edgeMask;
  float a = max(aBody, aGlow);
  vec3 coreRgb = mix(c0, c1, clamp(hot / max(body, 1e-4), 0.0, 1.0));
  vec3 bodyRgb = inked(mix(c2, coreRgb, clamp(aBody * 1.25, 0.0, 1.0)), dRim * 1.4);
  vec3 rgb = mix(c0, bodyRgb, clamp(aBody / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
