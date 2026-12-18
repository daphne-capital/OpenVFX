import { defineShape } from '../core/index.ts';

// Work in circular lanes. Wrapping the sector index makes the last grain and
// the first grain neighbours even as the pattern crosses the negative x axis.
export const dustOrbit = defineShape({
  name: 'dust-orbit',
  about: 'A belt of unevenly spaced grains, each with a short wake and a pool of light.',
  params: { radius: 0.65, spread: 0.12, count: 36, grain: 0.02, order: 0, bloom: 1, phase: 0, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float tau = 6.2831853;
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.000001) - p_turn;
    float arc = tau * p_radius / p_count;
    float body = 0.0;
    float light = 0.0;
    vec3 tint = vec3(0.0);
    for (int j = 0; j < 3; j++) {
      float lane = float(j) - 1.0;
      float sector = a * p_count / tau + lane * 0.37 + PLAY * 5.0;
      float key = mod(floor(sector), p_count);
      vec2 seed = vec2(key, float(j) + PLAY * 11.0);
      float shift = hash21(seed);
      float depth = hash21(seed + 6.9);
      float wave = sin(a * 3.0 + p_phase + PLAY * tau);
      float x = (fract(sector) - 0.5 + (shift - 0.5) * 0.58 * (1.0 - p_order)) * arc;
      float y = r - p_radius - p_spread * (lane * 0.62 + (depth - 0.5) * 0.72 * (1.0 - p_order) + 0.14 * wave);
      float weight = mix(0.4 + shift * 0.68 + 0.16 * wave, 1.0 - 0.56 * abs(lane), p_order);
      float scale = EDGE > 0.2 ? 1.0 : 1.32;
      float rad = max(PIXEL * 0.55, min(arc * (0.21 + 0.14 * p_order), p_grain * weight * scale));
      float wake = (1.0 - p_order) * max(-x, 0.0) * 0.21;
      float d = length(vec2(x + wake, y)) - rad;
      float dotMask = fillw(d, rad);
      float dye = mix(depth, (mod(key + float(j), 3.0) + 0.5) / 3.0, p_order);
      vec3 hue = mix(mix(c1, c0, step(0.33, dye)), c2, step(0.68, dye));
      float shine = halo(max(d, 0.0), rad * (1.0 + 2.8 * p_bloom));
      float mask = max(dotMask, shine * p_bloom * 0.54);
      tint += mix(hue, c0, 0.24 * shine) * mask;
      light += mask;
      body = max(body, mask);
    }
    return vec4(tint / max(light, 0.001), body);
  }`,
});

export const dustVeil = defineShape({
  name: 'dust-veil',
  about: 'Three rolling banks of backlit powder around an open centre.',
  params: { radius: 0.65, spread: 0.12, bloom: 1, phase: 0, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x + 0.000001) - p_turn;
    float curl = sin(3.0 * a + p_phase + PLAY * 6.2831853);
    float grit = vnoise(vec2(cos(a), sin(a)) * length(uv) * 19.0 + PLAY * 9.0);
    float bank = 0.5 + 0.5 * sin(3.0 * a + 0.65 * sin(5.0 * a) + PLAY * 6.2831853);
    float d = abs(length(uv) - p_radius - p_spread * (0.24 * curl + 0.32 * (grit - 0.5)));
    float width = p_spread * (0.06 + bank * 0.38) * (0.6 + 0.7 * grit);
    float fog = halo(max(d - width * 0.3, 0.0), width + p_spread * p_bloom);
    float opacity = EDGE > 0.2 ? fog * (0.25 + 0.54 * bank) : fillw(d - width * (0.68 + p_bloom * 0.42), width);
    return vec4(mix(c0, c1, bank * grit), opacity);
  }`,
});
