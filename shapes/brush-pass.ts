import { defineShape } from '../core/index.ts';

// One pass of a loaded flat brush. The grain belongs to the paper, not to the moving tip.
export const brushPass = defineShape({
  name: 'brush-pass',
  about: 'Press down at the heel, spread the wet bristles and lift to a ragged point.',
  params: { head: 1, pressure: 1, bend: 0.1, grain: 1, seed: 0, pigment: 1, slant: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x * 0.55 + 0.5;
    float t = clamp(x, 0.0, 1.0);
    float phase = p_seed * 6.28;
    float bow = p_bend * sin(t * 3.14159) + 0.04 * sin(t * 10.0 + phase);
    float y = uv.y - bow - p_slant * (t - 0.5);
    float spread = 0.34 + 0.22 * smoothstep(0.0, 0.11, t) + 0.07 * sin(t * 8.0 + phase);
    spread *= 1.0 - 0.81 * smoothstep(0.58, 1.0, t);
    float tooth = vnoise(vec2(41.0 * x, 9.0 * y + phase));
    float fibers = vnoise(vec2(x * 4.2 + phase, y * 24.0));
    float rim = spread * p_pressure + (tooth - 0.5) * 0.13 * p_grain * p_pressure;
    float side = abs(y) - rim;
    float heel = (0.018 + y * 0.038 + 0.012 * tooth - x) * ASPECT;
    float tip = (x - p_head + 0.045 * y + (0.5 - fibers) * 0.065 * p_grain) * ASPECT;
    float d = max(side, max(heel, tip));
    d = max(d, (x - 1.015) * ASPECT);
    float dry = smoothstep(0.38, 1.0, t) + 0.45 * smoothstep(0.17, 0.55, abs(y));
    float split = (dry * p_grain * 0.38 - fibers - 0.07) * 0.35;
    d = max(d, split);
    vec3 shade = mix(c0, c1, smoothstep(-0.3, 0.12, y + 0.18 * (fibers - 0.5)));
    shade = mix(shade, c2, smoothstep(0.12, 0.29, y + 0.17 * (tooth - 0.5)));
    float sheen = smoothstep(0.56, 0.85, fibers) * (0.15 + 0.4 * dry);
    float edge = smoothstep(-0.16, -0.015, d) * (0.52 + 0.65 * tooth);
    vec3 glint = mix(shade, (c0 + c1 + c2) / 3.0, 0.8);
    float streaks = smoothstep(0.62, 0.79, fibers) * smoothstep(0.08, 0.45, abs(y));
    vec3 paint = mix(shade * (0.028 + 0.24 * sheen) + glint * (0.82 * edge + 0.3 * streaks), shade, p_pigment);
    return vec4(paint, fillw(d, 0.16));
  }`,
});
