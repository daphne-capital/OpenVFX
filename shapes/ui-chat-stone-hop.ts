import { defineShape } from '../core/define.ts';

export const skippingMessage = defineShape({
  name: 'skipping-message',
  about: 'A rounded speech balloon with a pointed tail and three typing dots.',
  params: { side: 1, wave: 0, dot: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * p_side, uv.y - 0.12);
    vec2 b = abs(q) - vec2(0.47, 0.15);
    float panel = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - 0.39;
    float h = q.y + 0.98;
    float tail = max(max(-h, q.y + 0.30), abs(q.x + 0.55 - 0.30*h) - 0.42*h - 0.025);
    float d = min(panel, tail);
    vec3 paper = mix(c0, c1, 0.42 * fillw(q.y + 0.35, 0.12));
    paper = mix(paper, c2, 0.52 * fillw(panel + 0.105, 0.15) * smoothstep(0.27,0.47,q.y));
    float i = clamp(floor(q.x / 0.41 + 0.5), -1.0, 1.0);
    vec2 cell = vec2(q.x - i * 0.41, q.y - 0.035 - 0.063 * sin(p_wave - i * 1.8));
    float dotD = length(cell) - max(p_dot, min(0.156, PIXEL * 0.66));
    float luma = c0.r * 0.21 + c0.g * 0.72 + c0.b * 0.07;
    float peak = max(c0.r, max(c0.g, c0.b));
    vec3 dots = luma < 0.28 && peak < 0.76 ? c2 * 1.4 + c0 * 0.45 : c1 * 0.12;
    paper = mix(paper, dots, fillw(dotD, 0.14));
    return vec4(inked(paper, d), fillw(d, 0.45));
  }`,
});

export const crossingStone = defineShape({
  name: 'crossing-stone',
  about: 'A low river rock with a sloped crown, chipped corners and split facets.',
  params: { cut: 0.1, press: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y + p_cut * uv.x);
    float lip = q.y - 0.16 + abs(q.x - p_cut) * 0.28;
    float top = max(q.y - 0.73, abs(q.x + p_cut) * 0.86 + q.y * 0.58 - 0.84);
    float foot = max(-q.y - 0.75, abs(q.x - 0.5 * p_cut) - 0.54 * q.y - 1.03);
    float d = max(max(top, foot), abs(q.x + 0.09 * q.y) - 0.87);
    float plane = q.x - 0.34 * q.y + p_cut;
    vec3 side = c0 * (0.47 + 0.32 * step(plane, 0.53) + 0.19 * step(plane, -0.40));
    vec3 crown = mix(c1, c2, 0.25 + 0.62 * p_press);
    vec3 stone = mix(side, crown, fillw(-lip, 0.28));
    stone = mix(stone, c2, 0.66 * fillw(abs(lip) - 0.045, 0.08));
    return vec4(inked(stone, d), fillw(d, 0.45));
  }`,
});
