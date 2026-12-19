import { defineShape } from '../core/define.ts';

// Two broken ridges frame a recess. Keep the rock profile fixed while the light changes.
export const grotto = defineShape({
  name: 'cave-relight-grotto',
  about: 'A scalloped chamber with two ranks of tapering limestone teeth and a wet ledge.',
  params: { relief: 1, phase: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    float u = x + p_phase;
    float chip = vnoise(vec2(u * 16.0, y * 9.0));
    float arch = pow(abs(x), 3.0);
    float rim = max(abs(x) - 0.935 + 0.065 * chip, abs(y + 0.08 * arch) - 0.91 + 0.39 * arch + 0.10 * chip);
    float point = 1.0 - abs(fract(7.5 * u + 0.28 * sin(21.0 * u)) * 2.0 - 1.0);
    float fang = 1.0 - abs(fract(11.0 * u + 0.27 * sin(16.0 * u)) * 2.0 - 1.0);
    float upper = 0.64 - 0.35 * arch - p_relief * (0.34 * point * point + 0.14 * fang) - 0.07 * chip;
    float lower = -0.70 + 0.28 * arch + p_relief * 0.2 * fang * fang * (0.25 + arch) + 0.06 * chip;
    float rock = min(upper - y, y - lower);
    float vein = abs(fract(4.0 * y + chip * 0.4 + 0.45 * x) - 0.5);
    float distant = 1.0 - smoothstep(0.0, 0.025, min(0.37 - 0.29 * fang - y, y + 0.47 - 0.2 * point));
    float cut = step(0.55, chip + 0.17 * point);
    vec3 mineral = mix(c0, c2, cut);
    float bounce = 0.38 + 0.54 * p_power;
    vec3 wall = mix(c0, c1, 0.32 + 0.4 * chip) * bounce * (0.48 + 0.37 * distant);
    vec3 ridge = mineral * bounce * (0.64 + 0.26 * chip + 0.10 * step(0.42, vein));
    ridge = mix(ridge, c1 * bounce, 1.0 - smoothstep(0.012, 0.085, -rock));
    float recess = min(rock - 0.025, 0.5 - distant);
    float edge = max(rim, min(recess, 0.81 - abs(x)));
    return vec4(inked(mix(wall, ridge, fillw(rock, 0.16)), edge), fillw(edge, 0.22));
  }`,
});

export const dripstone = defineShape({
  name: 'cave-relight-dripstone',
  about: 'A crystal growing down from the ceiling with a bevel and a luminous fractured tip.',
  params: { power: 1, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = 0.5 + 0.5 * uv.y;
    float x = uv.x - p_lean * (1.0 - h);
    float w = min(0.45 + 0.35 * h, 2.4 * (h - 0.035));
    float d = max(abs(x) - w, uv.y - 0.92 + 0.28 * abs(x));
    float cut = step(x, -0.18 + h * 0.34);
    float tip = 1.0 - smoothstep(0.26, 0.30, h + 0.15 * x);
    vec3 facet = mix(c0, c1, 0.22 + 0.68 * cut);
    facet = mix(facet, c2, 0.8 * tip + 0.19 * step(abs(x + 0.21), 0.08));
    return vec4(inked(facet * (0.15 + p_power * (1.06 - h * 0.85)), d), fillw(d, 0.36));
  }`,
});

export const caveShaft = defineShape({
  name: 'cave-relight-shaft',
  about: 'Split shafts of light spreading from a mineral point through damp air.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 0.5 - 0.5 * uv.y;
    float q = uv.x / (0.07 + 0.85 * t);
    float edge = max(abs(q) - 0.94, abs(uv.y) - 0.96);
    float ray = 1.0 - smoothstep(0.03, 0.17, abs(q + 0.31));
    float beam = 1.0 - smoothstep(0.12, 1.0, abs(q));
    vec3 col = mix(c0, c1, 0.45 * beam + 0.25 * ray);
    col = mix(col, c2, 0.65 * (1.0 - smoothstep(0.0, 0.31, t)));
    float a = (0.12 + 0.48 * beam + 0.21 * ray) * (1.0 - 0.58 * t);
    if (EDGE < 0.2) {
      a = 1.0;
      col *= 0.21 + 0.28 * step(0.64, beam) + 0.24 * step(0.6, ray);
    }
    return vec4(col * p_power, fillw(edge, 0.22) * a);
  }`,
});

export const cavePool = defineShape({
  name: 'cave-relight-pool',
  about: 'An oval reflection on a rippled shelf, broken into short slivers of light.',
  params: { phase: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float wave = sin(uv.y * 23.0 + p_phase) + 0.42 * sin(uv.y * 44.0 + p_phase * 1.3);
    float r = length(vec2(uv.x + wave * 0.042, uv.y));
    float d = r - 0.86 + 0.044 * wave;
    float glint = abs(uv.x + 0.12 * wave) + 0.35 * abs(uv.y) + 0.10 * sin(uv.y * 32.0);
    float line = 1.0 - smoothstep(0.02, 0.078, abs(r - 0.66 - 0.03 * wave));
    float gleam = 1.0 - smoothstep(0.14, 0.21, glint);
    float band = 1.0 - smoothstep(0.18, 0.85, r);
    if (EDGE < 0.2) band = 0.85 * step(0.56, r) + 0.16 * step(0.72, r);
    vec3 col = mix(c0, c1, EDGE < 0.2 ? 1.0 - band : band);
    col = mix(col, c2, max(gleam, line * 0.61));
    return vec4(inked(col * p_power, d), fillw(d, 0.5));
  }`,
});
