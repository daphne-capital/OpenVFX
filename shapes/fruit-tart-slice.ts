import { defineShape } from '../core/index.ts';

export const fruitTart = defineShape({
  name: 'fruit-tart-halves',
  about: 'A fluted pastry case, glossy seeded preserve and a row of halved berries seen in section.',
  params: { gap: 0, depth: 0.18, berry: 1, cut: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x) - p_gap;
    float y = uv.y;
    float edge = 0.60 + 0.16 * y;
    float top = p_depth - 0.09;
    float seam = -x + 0.006 * p_cut - 0.12 * (1.0 - p_cut);
    float crust = max(abs(y + 0.19) - 0.082, x - edge);
    float jam = max(max(y - top, -0.14 - y), x - edge + 0.034);
    float lip = length(vec2(x - edge + 0.034, y - top + 0.014)) - 0.057;
    float wall = max(abs(x - edge + 0.02) - 0.04, abs(y - (top - 0.185) * 0.5) - (top + 0.185) * 0.5);
    float shell = min(crust, min(lip, wall));
    float d = min(jam, shell);
    vec3 pastry = mix(c2 * 0.62, c2, smoothstep(-0.265, -0.17, y));
    float flute = cos(x * 57.0 + 0.6);
    pastry *= 0.89 + flute * 0.11;
    vec3 flesh = mix(c1, c0, smoothstep(-0.14, top, y));
    vec2 pit = vec2(fract(x * 4.4) - 0.5, (y + 0.116) / (top + 0.116) - 0.49);
    float fruit = length(pit * vec2(1.0, 1.18));
    flesh = mix(flesh, c0 * (0.96 - 0.48 * pit.y), fillw(fruit - 0.39, 0.3));
    flesh = mix(flesh, c2, fillw(length((pit + vec2(0.15, -0.08)) * vec2(1.6, 1.0)) - 0.084, 0.1));
    flesh = mix(flesh, c2, fillw(abs(y + 0.116) - 0.014, 0.04));
    flesh = mix(flesh, mix(c0, c2, 0.45), fillw(abs(y - top + 0.024) - 0.014, 0.04));
    vec3 col = mix(pastry, flesh, fillw(jam, 0.1));
    float bx = mod(x, 0.265) - 0.136;
    float by = y - top;
    vec2 b = vec2(bx, by - 0.069 * p_berry) / p_berry;
    float berry = max(length(vec2(b.x * (1.0 + b.y * 2.2), b.y * 0.77)) - 0.108, max(-by - 0.048, x - 0.524));
    vec3 skin = mix(c1, c0, smoothstep(-0.09, 0.085, b.y - b.x * 0.42));
    float heart = length(vec2(b.x * 1.55, b.y + 0.07)) - 0.087;
    skin = mix(skin, mix(c0, c2, 0.55), fillw(heart, 0.08));
    float seeds = min(length(vec2(abs(b.x) - 0.061, b.y - 0.008)), length(vec2(abs(b.x) - 0.029, b.y - 0.068)));
    skin = mix(skin, c2 * 1.28, fillw(seeds - 0.012, 0.026));
    col = mix(col, skin, fillw(berry, 0.12));
    d = min(d, berry);
    col = mix(col, c2 * 1.24, p_cut * fillw(x - 0.022, 0.04));
    d = max(d, seam - 0.012 * (1.0 - p_cut));
    return vec4(inked(col, d), fillw(d, 0.25));
  }`,
});

export const paringKnife = defineShape({
  name: 'tart-paring-knife',
  about: 'A tapered blade with a mirror bevel, bolster and a two-rivet grip.',
  params: { breadth: 1, sheen: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y / p_breadth;
    float belly = -0.16 + 0.29 * pow(max(0.0, (0.18 - x) / 1.08), 3.0);
    float blade = max(max(y - 0.13, belly - y), x - 0.2);
    float handle = length(vec2(x - clamp(x, 0.26, 0.81), (y - 0.026) * 1.16)) - 0.115;
    float bolster = max(abs(x - 0.214) - 0.048, abs(y - 0.012) - 0.137);
    float d = min(min(handle, bolster), blade);
    vec3 metal = mix(c1, c0, 0.12 + 0.44 * smoothstep(-0.12, 0.14, y));
    float shine = abs(x - 0.45 * y - p_sheen);
    metal = mix(metal, c0, fillw(shine - 0.063, 0.08));
    metal = mix(metal, c0, fillw(y - belly - 0.047, 0.06));
    vec3 grip = mix(c2, c1, 0.21 + 0.27 * smoothstep(-0.08, 0.11, y));
    float stud = length(vec2(abs(x - 0.562) - 0.156, y - 0.025));
    grip = mix(grip, c0, fillw(stud - 0.035, 0.055));
    vec3 col = mix(metal, grip, fillw(handle, 0.11));
    col = mix(col, mix(c0, c1, 0.25), fillw(bolster, 0.08));
    return vec4(inked(col, d), fillw(d, 0.18));
  }`,
});
