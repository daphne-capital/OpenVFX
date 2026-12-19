import { defineShape } from '../core/index.ts';

export const faultBed = defineShape({
  name: 'fault-bed',
  about: 'A hewn bed of sediment with a chipped ledge, cross joints and wavy mineral seams.',
  params: { span: 0.6, half: 0.08, level: 0, shift: 0, dip: 0.1, salt: 1, rough: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x - p_shift;
    float h = p_half;
    float s = p_salt;
    float bow = 0.023 * sin(5.0 * uv.x + PLAY * 6.28) + uv.x * p_dip;
    float y = (uv.y - bow - p_level) / h;
    float a = x / p_span;
    float grain = vnoise(vec2(a * 13.0 + s, y * 1.6 + s));
    float ripple = vnoise(vec2(a * 6.0 + s, s));
    float t = y + p_rough * (0.26 * (ripple - 0.5) + 0.11 * (grain - 0.5));
    float chip = abs(t * 0.85 + 0.24 * sin(s)) + 0.18 * abs(t - 0.3);
    float end = abs(x) - p_span + h * (0.42 * chip + 0.25 * t * sin(s) + 0.3 * p_rough * grain);
    float d = max(end, (abs(t) - 1.04) * h);
    float strata = t + 0.28 * sin(4.4 * a + s) + 0.22 * ripple;
    float vein = abs(strata - 0.04) - 0.095 * smoothstep(0.08, 0.52, grain);
    float fleck = vnoise(vec2(a * 52.0, y * 6.0) + vec2(s, s));
    float cut = a * 2.36 + s + 0.13 * abs(t - 0.22) - 0.045 * t + 0.055 * grain;
    float split = abs(fract(cut) - 0.5);
    float joint = 1.0 - smoothstep(0.012, 0.046, split + 0.022 * (1.0 - t));
    float face = smoothstep(-0.54, -0.48, end / h - 0.29 * t);
    vec3 bed = mix(c0, c1, 0.12 + 0.16 * step(0.53, grain) + 0.23 * step(strata, -0.24));
    bed = mix(bed, c2, 0.55 * fillw(vein * h, 0.018));
    bed *= 0.86 + 0.23 * fleck + 0.10 * step(0.79, fleck);
    bed = mix(bed, mix(c0, c2, 0.49), smoothstep(0.58, 0.67, t + 0.18 * grain));
    bed *= 1.0 - 0.38 * face - 0.34 * smoothstep(0.58, 0.65, -t + 0.11 * grain);
    bed *= 1.0 - 0.78 * joint;
    return vec4(inked(bed, d * 2.7), fillw(d, 0.085));
  }`,
});
