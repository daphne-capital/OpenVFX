// A row of heavy three-toed footprints pressed into soft ground, taking on rain water one after another.
import { defineShape } from '../core/define.ts';

/**
 * A line of footprints along x, stepping a little left and right of the line. Each print is a hollow (c0) that takes
 * on water (c1) from the middle outward as `fill` goes from 0 to 1, stirred by ripples (c2); `slump` (0 to 1) then
 * softens and shrinks its edges. `stag` staggers the prints so they fill one after another along the row; `scale`
 * shrinks them all for an ending. Everything is measured in units, so the quad may be wide and short.
 */
export const printRow = defineShape({
  name: 'print-row',
  about: 'A row of footprint hollows that fill with rain water one at a time, then slump: c0 the hollow, c1 the water, c2 its ripples.',
  params: { n: 6, span: 1.3, size: 0.3, stride: 0.12, fill: 0, slump: 0, stag: 0.55, scale: 1, phase: 0, depth: 1, ripple: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float n = max(p_n, 1.0);
  float cellW = 2.0 * p_span / n;
  float i = clamp(floor((q.x + p_span) / cellW), 0.0, n - 1.0);
  float order = i / max(n - 1.0, 1.0);
  vec2 c = vec2(-p_span + (i + 0.5) * cellW, p_stride * (mod(i, 2.0) - 0.5) * 2.0);
  float k = min(p_size, cellW * 0.5) * p_scale * (1.0 - 0.3 * p_slump);
  vec2 l = (q - c) / max(k, 0.001);
  // The print: a heel pad and three toes, in print space where the foot is about 2 long.
  float dHeel = (length((l - vec2(-0.25, 0.0)) / vec2(0.64, 0.52)) - 1.0) * 0.5;
  float dT1 = length(l - vec2(0.56, -0.42)) - 0.25;
  float dT2 = length(l - vec2(0.8, 0.0)) - 0.27;
  float dT3 = length(l - vec2(0.56, 0.42)) - 0.25;
  float dp = min(dHeel, min(dT1, min(dT2, dT3)));
  float dUv = dp * k / max(SIZE.y, 0.001);
  // The staggered fill: this print's share, 0 to 1.
  float fw = clamp(p_fill * (1.0 + p_stag) - p_stag * order, 0.0, 1.0);
  // Water: it rises from the middle of the hollow, stopping short of a wall whose thickness is the print's depth.
  float wall = 0.02 + 0.1 * p_depth;
  float dW = (dp + wall + (1.0 - fw) * 0.5) * k / max(SIZE.y, 0.001);
  float water = fill(dW) * step(0.001, fw);
  // Ripples: a ring spreading from the heel, drawn once the print holds water.
  float rr = fract(p_phase + order * 2.3 + 0.31 * mod(i, 3.0));
  float ringD = abs(length(l - vec2(-0.1, 0.0)) - rr * 0.65) - 0.035;
  float ripples = fillw(ringD * k / max(SIZE.y, 0.001), 0.04) * (1.0 - rr) * water * smoothstep(0.55, 0.9, fw) * p_ripple;
  // The edge: crisp where the theme is flat, soft and fading as the print slumps where the theme is soft.
  float w = 0.01 + 0.07 * p_slump;
  float softCov = 1.0 - smoothstep(-w, w, dUv);
  float cov = mix(fill(dUv), softCov, clamp(EDGE * 1.4, 0.0, 1.0));
  cov *= 1.0 - 0.5 * p_slump * clamp(EDGE * 1.4, 0.0, 1.0);
  vec3 body = mix(mix(c0, INK, 0.3), c1, water * 0.92);
  body = mix(body, c2, ripples * 0.85);
  return vec4(inked(body, dp * 0.3), cov * step(0.002, p_scale));
}`,
});
