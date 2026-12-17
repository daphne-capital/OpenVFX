import { defineShape } from '../core/index.ts';

// Work in the bent rib's coordinates. A cut follows a curved sweep back to its
// station on the rib, so the two rows of leaflets never detach as the rib bows.
export const palmFrond = defineShape({
  name: 'palm-frond',
  about: 'An arched palm rib with staggered ranks of pointed, folded leaflets.',
  params: { bow: 0.2, breadth: 0.16, count: 11, phase: 0, flutter: 0.1, seed: 0, sweep: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float roll = sin(p_phase - 5.0 * x);
    float y = uv.y - x * (0.76 - x) * p_bow - p_flutter * x * x * roll;
    float side = sign(y);
    float h = abs(y);
    float pitch = 0.72 / p_count;
    float rake = p_sweep + 0.16 * sin(p_phase - x * 4.0) * p_flutter * 12.0;
    float foot = x - h * (rake + h * 2.2);
    float offset = 0.105 + pitch * 0.15 * side;
    float i = clamp(floor((foot - offset) / pitch + 0.5), 0.0, p_count - 1.0);
    float station = i * pitch + offset;
    float r = fract(sin((i + side * 0.42 + p_seed + PLAY) * 32.7) * 152.23);
    float fan = 0.38 + 0.62 * sin(3.14159 * (i + 0.9) / p_count);
    float len = p_breadth * fan * (0.92 + 0.23 * r - 0.14 * side * clamp(p_bow, -1.0, 1.0));
    float t = clamp(h / len, 0.0, 1.0);
    float mid = foot - station;
    float halfBlade = pitch * (0.56 - 0.54 * t * t + 0.03 * sin(t * 5.0));
    float blade = max((abs(mid) - halfBlade) * 0.85, h - len);
    float tip = clamp((x - 0.71) / 0.19, 0.0, 1.0);
    float lance = 0.19 * p_breadth * sin(tip * 3.14159);
    float ribWidth = max(0.004, 0.034 * (1.0 - x) + lance);
    float rib = max(abs(y) - max(ribWidth, 0.52 * PIXEL), max(-x, x - 0.90));
    float d = min(rib, blade);
    vec3 leaf = mix(c1, c0, 0.18 + 0.60 * r + 0.17 * side);
    float fold = smoothstep(-0.007, 0.007, mid + pitch * 0.12);
    leaf = mix(leaf, c2, fold * (0.28 + 0.35 * t + 0.19 * roll));
    vec3 col = mix(leaf, mix(c0, c2, 0.75), 1.0 - smoothstep(-0.003, 0.003, rib));
    return vec4(inked(col, d * 4.0), fillw(d, 0.045));
  }`,
});
