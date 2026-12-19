import { defineShape } from '../core/index.ts';

// Work in cloth coordinates so the embroidery follows the folds all the way to the hem.
export const mistStandard = defineShape({
  name: 'mist-standard',
  about: 'A diamond-tipped crossbar and a wind-bent ceremonial banner with a compass rose.',
  params: { span: 0.44, wave: 0.06, phase: 0, hoist: 1, point: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y + (1.0 - p_hoist) * 1.06;
    float drop = clamp((0.61 - y) * 0.8, 0.0, 1.0);
    float bend = p_wave * drop * sin(5.0 * drop - p_phase);
    float x = uv.x - bend;
    float fold = sin(12.0 * x + p_phase - 3.0 * drop);
    y -= drop * (p_wave * 0.48 * fold + 0.025 * sin(7.0 * x));
    float side = abs(x) - p_span;
    float hem = -0.78 + p_point * abs(x) / p_span - y;
    float cloth = max(max(side, hem * 0.8), y - 0.57);
    float loopX = abs(abs(uv.x) - p_span * 0.73);
    float loops = max(loopX - 0.065, abs(y - 0.624) - 0.098);
    float bar = max(abs(uv.x) - p_span - 0.20, abs(y - 0.665) - max(0.043, 0.56 * PIXEL));
    float tip = abs(abs(uv.x) - p_span - 0.207) + abs(y - 0.665) - 0.094;
    float rod = min(bar, tip * 0.707);
    float edge = min(cloth, min(loops, rod));
    float reveal = -uv.y - 0.19 - p_hoist * 0.73 + 0.042 * sin(13.0 * uv.x + p_phase);
    edge = max(edge, reveal);
    vec3 dye = mix(c1, c0, 0.48 + 0.38 * fold + 0.12 * cos(14.0 * x - drop));
    float frame = abs(max(side, hem * 0.8) + 0.064) - 0.018;
    float stitch = min(frame, abs(y - 0.494) - 0.017);
    vec2 q = vec2(x * 0.44 / p_span, y - 0.024);
    float seal = abs(length(q) - 0.201) - 0.019;
    vec2 a = abs(q) * vec2(1.18, 0.84);
    float star = max(a.x, a.y) + 2.38 * min(a.x, a.y) - 0.287;
    float mark = min(seal, star * 0.5);
    float trim = min(stitch, mark);
    vec3 thread = c2 * (0.9 + 0.1 * fold);
    vec3 rgb = mix(dye, thread, fillw(trim, 0.085));
    rgb = mix(rgb, c1, fillw(loops, 0.09));
    rgb = mix(rgb, mix(c2, c0, 0.36 * step(0.665, y)), fillw(rod, 0.05));
    return vec4(inked(rgb, edge * 1.8), fillw(edge, 0.19));
  }`,
});

// Keep both banks in one local frame: the inner edges separate as the crossbar rises.
export const partedMist = defineShape({
  name: 'parted-mist',
  about: 'Two low rolling fog banks with wind-sheared, illuminated edges.',
  params: { drift: 0, gap: 0, depth: 0.3, level: -0.23, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float side = smoothstep(-0.24, 0.24, x) * 2.0 - 1.0;
    float cx = 0.27 + 0.37 * p_gap;
    float span = 0.59 - 0.32 * p_gap;
    vec2 v = vec2(x * 4.4 - side * p_drift, uv.y * 7.2 + p_phase);
    vec2 curl = v + 0.34 * vec2(sin(v.y), cos(v.x));
    float roll = EDGE > 0.2 ? fbm(curl) : 0.32 + 0.45 * vnoise(curl);
    float tuft = 0.054 * sin(x * 9.0 - p_drift + p_phase) + 0.029 * cos(x * 18.0 + p_drift);
    float y = uv.y - p_level - tuft;
    float h = p_depth * (0.83 - 0.29 * p_gap);
    vec2 q = vec2((abs(x) - cx) / span, y / max(h, 0.01));
    float d = (length(q) - 0.91 + (0.5 - roll) * 0.73) * min(h, span);
    float lit = clamp(0.42 + 0.27 * q.y + 0.8 * (roll - 0.45), 0.0, 1.0);
    vec3 rgb = mix(c0, c1, EDGE > 0.2 ? lit : step(0.48, lit));
    rgb = mix(rgb, c2, fillw(abs(d + 0.032) - 0.015, 0.12) * smoothstep(-0.2, 0.5, q.y));
    float cover = EDGE > 0.2 ? (1.0 - smoothstep(-0.16, 0.075, d)) * (0.42 + 0.57 * roll) : fill(d);
    return vec4(inked(rgb, d * 1.7), cover);
  }`,
});
