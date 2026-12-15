// Digital glitch shapes: a horizontal strip warp for scene images, a fallback slice-and-block fault,
// and chromatic primary/accent ghost split strips.
import { defineShape } from '../core/define.ts';

/**
 * Horizontal strip tear warp: jumps horizontal slices of the scene picture sideways at stepped random offsets
 * inside a localised area around the effect origin.
 */
export const glitchWarp = defineShape({
  name: 'glitch-warp',
  about: 'Shifts horizontal strips of the scene image sideways at random stepped offsets within an area.',
  params: { area: 1.4, strength: 1, strips: 9, steps: 5, burst: 0 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float a = max(p_area, 0.1);
  vec2 box = abs(q) / vec2(a * 1.15, a);
  float mask = (1.0 - smoothstep(0.72, 1.0, box.x)) * (1.0 - smoothstep(0.72, 1.0, box.y));
  if (mask <= 0.001) return vec2(0.0);

  float tick = floor(U * max(p_steps, 1.0)) + floor(fract(PLAY * 13.7 + p_burst * 0.37) * 53.0);
  float row = floor((q.y / a + 1.0) * 0.5 * max(p_strips, 2.0));
  float r1 = hash21(vec2(row, tick));
  float r2 = hash21(vec2(row + 19.3, tick + 7.1));
  float on = step(0.28, r2);
  float shift = (r1 * 2.0 - 1.0) * on * 0.44 * p_strength;
  float vShift = (r2 - 0.5) * on * 0.06 * p_strength;
  return vec2(shift, vShift) * mask * UNIT * 0.5;
}`,
});

/**
 * Fallback displaced glitch slices and corrupted scan blocks when the host supplies no scene image.
 * Mixes chunky displaced bands and crisp thin scan tears inside [-0.86, 0.86]^2 so quad borders stay clean.
 */
export const glitchSlices = defineShape({
  name: 'glitch-glitch-slices-2',
  about: 'Horizontal displaced glitch slices and corrupted scan segments: c0 primary, c1 hot core, c2 secondary.',
  params: { strips: 9, strength: 1, steps: 5, burst: 0, fill: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_fill <= 0.01 || abs(uv.y) > 0.84 || abs(uv.x) > 0.9) return vec4(0.0);

  float n = clamp(p_strips, 3.0, 20.0);
  float cellH = 1.68 / n;
  float sy = (uv.y + 0.84) / cellH;
  float row = floor(sy);
  float fy = (fract(sy) - 0.5) * cellH;

  float tick = floor(U * max(p_steps, 1.0)) + floor(fract(PLAY * 17.3 + p_burst * 0.41) * 47.0);
  float r0 = hash21(vec2(row, tick));
  float r1 = hash21(vec2(row + 13.7, tick + 5.3));
  float r2 = hash21(vec2(row + 31.1, tick + 11.9));
  float r3 = hash21(vec2(row + 53.7, tick + 19.1));

  // Leave real clean gaps between corrupted rows so the fault reads as broken data, not uniform stripes.
  if (r0 < 0.42) return vec4(0.0);

  // Mix of bold chunky blocks and razor-thin scan slices with random vertical jitter inside each row.
  float chunky = step(0.58, r3);
  float hw = mix(mix(0.14, 0.38, r1), mix(0.28, 0.56, r1), chunky) * clamp(0.68 + 0.32 * p_strength, 0.5, 1.15);
  float maxOff = max(0.0, 0.82 - hw);
  float cx = clamp((r2 * 2.0 - 1.0) * 0.48 * p_strength, -maxOff, maxOff);
  float hh = cellH * mix(mix(0.1, 0.18, r1), mix(0.28, 0.42, r1), chunky) * clamp(p_fill, 0.0, 1.0);
  float cy = (r3 - 0.5) * max(0.0, cellH * 0.86 - 2.0 * hh);

  vec2 q = abs(vec2(uv.x - cx, fy - cy)) - vec2(hw, hh);
  float d = min(max(q.x, q.y), 0.0) + length(max(q, 0.0));

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.55 * px, hh);

  float scan = 0.82 + 0.18 * sin(uv.y * 54.0 + r1 * 6.283);
  float body = fillw(d, clamp(hh * 3.0, 0.14, 0.5)) * vis;
  float edgeFade = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));
  float glowA = EDGE * 0.44 * p_bloom * halo(max(d, 0.0), 0.09) * edgeFade * vis;
  float a = max(body, glowA);

  vec3 base = mix(c2, c0, step(0.32, r2));
  vec3 hi = mix(base, c1, smoothstep(0.6, 0.95, r1) * 0.68);
  vec3 lit = hi * scan;

  float inkD = d * max(1.0, 0.16 / max(hh, 0.001));
  vec3 col = mix(c0, inked(lit, inkD), clamp(body / max(a, 0.0001), 0.0, 1.0));
  return vec4(col, a);
}`,
});

/**
 * Chromatic ghost copies: splits a glitched frame into horizontally separated c0 (primary) and c1 (accent)
 * displaced ghost strips, with brief c2 (core) tear highlights where they overlap.
 */
export const glitchGhosts = defineShape({
  name: 'glitch-ghosts',
  about: 'Chromatic ghost copies split horizontally in c0 (primary) and c1 (accent), with c2 (core) overlap seams.',
  params: { strips: 9, split: 0.16, strength: 1, steps: 5, burst: 0, fill: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_fill <= 0.01 || abs(uv.y) > 0.84 || abs(uv.x) > 0.92) return vec4(0.0);

  float n = clamp(p_strips, 3.0, 20.0);
  float cellH = 1.68 / n;
  float sy = (uv.y + 0.84) / cellH;
  float row = floor(sy);
  float fy = (fract(sy) - 0.5) * cellH;

  float tick = floor(U * max(p_steps, 1.0)) + floor(fract(PLAY * 23.1 + p_burst * 0.53) * 43.0);
  float r0 = hash21(vec2(row + 3.1, tick));
  float r1 = hash21(vec2(row + 21.7, tick + 9.1));
  float r2 = hash21(vec2(row + 41.3, tick + 3.7));
  float r3 = hash21(vec2(row + 61.9, tick + 17.3));

  float rowY = ((row + 0.5) * cellH - 0.84) / 0.84;
  float env = 1.0 - 0.3 * rowY * rowY;
  if (r0 < 0.36) return vec4(0.0);

  float chunky = step(0.52, r3);
  float sep = clamp(p_split, 0.03, 0.32);
  float hw = mix(mix(0.14, 0.32, r1), mix(0.24, 0.44, r1), chunky) * env;
  float maxBase = max(0.0, 0.84 - hw - sep);
  float baseX = clamp((r2 * 2.0 - 1.0) * 0.38 * p_strength, -maxBase, maxBase);
  float hh = cellH * mix(mix(0.12, 0.2, r0), mix(0.28, 0.42, r0), chunky) * clamp(p_fill, 0.0, 1.0);
  float cy = (r3 - 0.5) * max(0.0, cellH * 0.86 - 2.0 * hh);

  // Left ghost copy (c0 primary) and right ghost copy (c1 accent).
  vec2 qL = abs(vec2(uv.x - (baseX - sep), fy - cy)) - vec2(hw, hh);
  vec2 qR = abs(vec2(uv.x - (baseX + sep), fy - cy)) - vec2(hw, hh);
  float dL = min(max(qL.x, qL.y), 0.0) + length(max(qL, 0.0));
  float dR = min(max(qR.x, qR.y), 0.0) + length(max(qR, 0.0));
  float dMin = min(dL, dR);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.55 * px, hh);

  float aL = fillw(dL, clamp(hh * 3.0, 0.14, 0.5)) * vis;
  float aR = fillw(dR, clamp(hh * 3.0, 0.14, 0.5)) * vis;
  float body = max(aL, aR);
  float overlap = aL * aR;

  float edgeFade = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));
  float gL = EDGE * 0.46 * p_bloom * halo(max(dL, 0.0), 0.09) * edgeFade * vis;
  float gR = EDGE * 0.46 * p_bloom * halo(max(dR, 0.0), 0.09) * edgeFade * vis;
  float a = max(body, max(gL, gR));

  vec3 tint = (c0 * (aL + gL) + c1 * (aR + gR)) / max(aL + aR + gL + gR, 0.0001);
  vec3 lit = mix(tint, c2, overlap * mix(0.35, 0.55, EDGE) * step(0.5, r1));

  float inkD = dMin * max(1.0, 0.16 / max(hh, 0.001));
  vec3 col = mix(tint, inked(lit, inkD), clamp(body / max(a, 0.0001), 0.0, 1.0));
  return vec4(col, a);
}`,
});
