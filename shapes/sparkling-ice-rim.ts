import { defineShape } from '../core/define.ts';

export const iceBevel = defineShape({
  name: 'ice-bevel',
  about: 'A chipped outer lip and split planes of ice around an open centre.',
  params: { cuts: 32, width: 0.12, relief: 1, phase: 0, freeze: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float turn = atan(uv.y, uv.x) / 6.2831853 + 0.5;
    float cell = turn * p_cuts;
    float id = floor(cell);
    float x = fract(cell);
    vec2 seed = vec2(mod(id, p_cuts), p_phase);
    float h = hash21(seed);
    float tip = 0.23 + 0.54 * hash21(seed + 7.2);
    float tooth = max(0.0, min(x / tip, (1.0 - x) / (1.0 - tip)));
    float depth = tooth * (0.18 + 0.88 * h * h) * p_relief;
    float r = length(uv) - 0.685;
    float w = p_width * p_freeze;
    float outer = w * (0.38 + depth);
    float inner = -w * (0.45 + 0.22 * tooth);
    // The thinnest faces break away first, leaving islands instead of a hairline.
    float fracture = (0.12 + 0.32 * h) - p_freeze;
    float d = max(max(r - outer, inner - r), fracture * 0.24);
    float v = (r - inner) / max(outer - inner, 0.0001);
    float ridge = 0.30 + 0.32 * tooth;
    vec3 face = mix(c1, c0, step(ridge, v));
    face = mix(face, c2, step(tip, x) * step(ridge, v));
    face = mix(face, c0, 0.76 * step(v, 0.13));
    float gleam = pow(max(0.0, cos(12.56637 * turn - 7.0 * U + p_phase)), 8.0);
    face = mix(face, c2, gleam * (0.2 + 0.7 * tooth));
    return vec4(inked(face, d * 3.0), fillw(d, 0.055));
  }`,
});

export const iceCatch = defineShape({
  name: 'ice-catch',
  about: 'Four tapered rays of a reflection on a crystal edge.',
  params: { waist: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) * vec2(1.28, 1.0);
    float d = max(q.x, q.y) * p_waist + min(q.x, q.y) - 0.92 * p_waist;
    return vec4(mix(c0, c1, smoothstep(0.04, 0.6, length(q))), fillw(d, 0.16));
  }`,
});
