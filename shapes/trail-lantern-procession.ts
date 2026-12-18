import { defineShape } from '../core/define.ts';

export const processionLamp = defineShape({
  name: 'procession-lamp',
  about: 'Pleated paper globe with a bent handle, two collars and a silk tassel.',
  params: { flicker: 1, swing: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.12 - vec2(0.0, 0.07);
    float ax = abs(q.x);
    float ay = abs(q.y);
    float handle = abs(length(vec2(q.x, q.y - 0.61)) - 0.20) - max(0.034, PIXEL * 0.45);
    float collars = max(ax - 0.365, abs(ay - 0.57) - 0.083);
    float drop = clamp((-q.y - 0.61) * 2.75, 0.0, 1.0);
    float silk = max(abs(q.x - p_swing * drop) - 0.075 - 0.105 * drop * drop, abs(q.y + 0.81) - 0.21);
    float knot = length(vec2(q.x - p_swing * 0.27, q.y + 0.71)) - 0.088;
    float frame = min(min(handle, collars), min(silk, knot));
    float rib = cos(29.0 * (q.y + 0.12 * q.x * q.x));
    float globe = (length(q / vec2(0.695, 0.612)) - 1.0) * 0.62 - 0.012 * rib;
    float d = min(globe, frame);
    vec3 trim = mix(c1, c0, step(0.72, drop) + 0.6 * (1.0 - smoothstep(0.012, 0.041, abs(ay - 0.59))));
    float light = length((q - vec2(-0.07, -0.04)) * vec2(1.35, 1.08));
    float bright = 1.0 - smoothstep(0.20, 0.86, light);
    vec3 paper = mix(c1, c0, 0.33 + bright * 0.67);
    paper = mix(paper, c2, (1.0 - smoothstep(0.12, 0.53, light)) * p_flicker);
    paper = mix(paper, c1, 0.53 * (1.0 - smoothstep(-0.95, -0.38, rib)));
    vec3 paint = mix(trim, paper, fillw(max(globe, ay - 0.505), 0.12));
    return vec4(inked(paint, d), fillw(d, 0.24));
  }`,
});

export const processionLight = defineShape({
  name: 'procession-light',
  about: 'Soft falloff around the wick, or an irregular star of light behind the globe in flat art.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    if (EDGE > 0.2) return vec4(mix(c0, c1, r), halo(r, 0.94));
    vec2 q = abs(uv);
    float d = (sqrt(q.x) + sqrt(q.y) - 0.87) * 0.52;
    return vec4(mix(c0, c1, smoothstep(0.19, 0.64, r)), fill(d));
  }`,
});
