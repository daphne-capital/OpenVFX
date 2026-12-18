import { defineShape } from '../core/define.ts';

// Turn the theme colour about the neutral axis. Custom palettes use their own stops instead.
const prism = `vec3 spectrum(float t, float custom) {
  float a = 6.2831853 * (t + PLAY);
  vec3 n = normalize(vec3(1.0));
  vec3 grey = n * dot(c0, n);
  vec3 hue = grey + (c0 - grey) * cos(a) + cross(n, c0) * sin(a);
  float x = fract(t) * 3.0;
  vec3 stops = mix(mix(c0, c1, min(x, 1.0)), c2, clamp(x - 1.0, 0.0, 1.0));
  return mix(clamp(hue, 0.0, 1.0), mix(stops, c0, max(x - 2.0, 0.0)), custom);
}`;

export const prismScale = defineShape({
  name: 'prism-shield-scale',
  about: 'A recessed circular rail with a long index at each second.',
  params: { divisions: 20, depth: 0.09, seconds: 5 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.x, uv.y + 0.00001) / 6.2831853;
    float index = floor(a * p_divisions + 0.5);
    float major = 1.0 - step(0.5, mod(index, round(p_divisions / p_seconds)));
    float across = abs(a - index / p_divisions) * 5.6;
    float len = p_depth * mix(0.47, 1.0, major);
    float notch = max(across - max(0.016 + 0.014 * major, PIXEL * 0.56), abs(r - 0.87 - len * 0.5) - len * 0.5);
    float rail = abs(r - 0.745) - max(0.021, PIXEL * 0.54);
    return vec4(mix(c0, mix(c1, c2, major), step(notch, rail)), fillw(min(rail, notch), 0.07));
  }`,
});

export const prismTime = defineShape({
  name: 'prism-shield-time',
  about: 'A draining spectral arc with a bright cut jewel at the moving end.',
  params: { left: 1, band: 0.13, phase: 0, custom: 0, gem: 0.09 },
  glsl: `${prism}
  vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = fract(atan(-uv.x, uv.y + 0.00001) / 6.2831853 + 1.0);
    float angle = 6.2831853 * p_left;
    vec2 tip = vec2(-sin(angle), cos(angle));
    vec2 v = uv - tip * 0.745;
    float radial = abs(r - 0.745) - p_band * 0.5;
    float d = a <= p_left ? radial : min(length(v), length(uv - vec2(0.0, 0.745))) - p_band * 0.5;
    d += 0.17 * (1.0 - smoothstep(0.0, 0.026, p_left));
    vec3 paint = spectrum(a > p_left && a > 0.75 ? p_phase : min(a, p_left) + p_phase, p_custom);
    paint = mix(paint, c2, 0.24 * smoothstep(0.12, 0.48, (r - 0.745) / p_band));
    float jewel = abs(dot(v, tip)) + abs(dot(v, vec2(tip.y, -tip.x))) - p_gem;
    paint = mix(paint, mix(c1, c2, fillw(jewel + 0.026, 0.07)), fillw(jewel, 0.09));
    float edge = min(d, jewel);
    return vec4(inked(paint, edge * 3.0), max(fillw(edge, 0.15), EDGE * 0.38 * halo(max(edge, 0.0), 0.105)));
  }`,
});

export const prismCrest = defineShape({
  name: 'prism-shield-crest',
  about: 'A pointed shield with a prismatic bevel, split face and polished upper edge.',
  params: { rim: 0.13, phase: 0, custom: 0 },
  glsl: `${prism}
  vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float bow = max(0.0, 0.12 - uv.y);
    float side = (x - 0.76 + 0.73 * bow * bow) / sqrt(1.0 + 2.13 * bow * bow);
    float d = max(side, uv.y - 0.86 + 0.33 * x);
    float bevel = fillw(d + p_rim, 0.13);
    vec3 rim = spectrum(0.52 * uv.x - 0.18 * uv.y + p_phase, p_custom);
    float facet = step(0.0, uv.x) * 0.12 + 0.12 * smoothstep(-0.6, 0.8, uv.y);
    vec3 face = mix(c1, c0, facet) * (0.43 + 0.14 * facet);
    vec3 metal = mix(rim, c2, 0.55 * fillw(abs(d + 0.036) - 0.013, 0.04));
    vec3 paint = mix(metal, face, bevel);
    return vec4(inked(paint, 1.7 * d), fillw(d, 0.32));
  }`,
});

export const prismCounter = defineShape({
  name: 'prism-shield-counter',
  about: 'A single seven-segment countdown digit with clipped corners.',
  params: { mask: 109, weight: 0.12 },
  glsl: `float bar(vec2 v, float len, float bitValue) {
    vec2 q = abs(v);
    float cut = max(q.y - p_weight, q.x + q.y - len);
    return cut + 2.0 * (1.0 - mod(floor(p_mask / bitValue), 2.0));
  }
  vec4 shape(vec2 uv) {
    float d = bar(uv - vec2(0.0, 0.66), 0.35, 1.0);
    d = min(d, bar(uv, 0.35, 64.0));
    d = min(d, bar(uv + vec2(0.0, 0.66), 0.35, 8.0));
    vec2 v = abs(uv.yx) - vec2(0.33, 0.36);
    float rightBit = uv.y > 0.0 ? 2.0 : 4.0;
    float leftBit = uv.y > 0.0 ? 32.0 : 16.0;
    d = min(d, bar(v, 0.32, uv.x > 0.0 ? rightBit : leftBit));
    if (p_mask == 6.0) {
      float stem = max(abs(uv.x) - p_weight, abs(uv.y) - 0.68);
      float flag = max(abs(uv.y - uv.x - 0.58) - p_weight, abs(uv.x + 0.13) - 0.17);
      float foot = max(abs(uv.x) - 0.31, abs(uv.y + 0.59) - p_weight);
      d = min(stem, min(flag, foot));
    }
    vec3 bright = max(c0, max(c1, c2));
    return vec4(mix(bright, c0, 0.16 * smoothstep(-0.7, 0.7, uv.y)), fillw(d, 0.16));
  }`,
});
