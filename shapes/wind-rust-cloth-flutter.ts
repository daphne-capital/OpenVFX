import { defineShape } from '../core/define.ts';

export const rustPatch = defineShape({
  name: 'rust-patch',
  about: 'A loose selvage with a travelling fold, a double hem and a ragged cut across the free end.',
  params: { phase: 0, bend: 0.3, folds: 4, fray: 0.14, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    // Leave room for both the turned corners and the soft edge as a scrap shrinks.
    vec2 cloth = uv * 1.28;
    float x = cloth.x;
    float wave = p_phase + x * p_folds;
    float roll = sin(wave + 0.48 * sin(1.7 * x + p_grain));
    float mid = p_bend * (0.72 - 0.26 * x) * roll;
    float span = 0.45 + 0.11 * cos(wave + 0.7) + 0.045 * x;
    float y = (cloth.y - mid) / span;
    float tooth = abs(fract(1.55 * y + p_grain) - 0.5) * 2.0;
    float tear = max(tooth * 0.42, 0.9 - abs(y + 0.23) * 2.7);
    float left = -0.90 + p_fray * tear + 0.045 * y;
    float right = 0.86 - 0.065 * y - 0.05 * cos(y * 2.4 + p_grain);
    float d = max(max(left - x, x - right), (abs(y) - 1.0) * span);
    float slope = cos(wave + 0.26 * y);
    float face = smoothstep(-0.88, 0.32, slope);
    vec3 dye = mix(c1 * 0.44, mix(c0, c2, 0.22) * 0.82, face);
    float ridge = smoothstep(0.38, 0.97, slope);
    dye = mix(dye, c2, ridge * 0.43);
    float hem = 1.0 - smoothstep(0.035, 0.092, abs(abs(y) - 0.77));
    dye = mix(dye, c2, 0.76 * hem);
    return vec4(inked(dye, d), fill(d));
  }`,
});
