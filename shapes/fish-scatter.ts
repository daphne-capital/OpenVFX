import { defineShape } from '../core/index.ts';

// Coordinates run from the fork of the tail toward the nose. Bend the rear
// half about the spine, so the tail can kick without shaking the eye.
export const skippingFish = defineShape({
  name: 'skipping-fish',
  about: 'A fork-tailed fish with a silver belly, a swept fin and a round eye.',
  params: { side: 1, beat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * p_side, uv.y);
    q.y -= p_beat * pow(max(0.0, 0.22 - q.x), 2.0);
    float x = q.x;
    float y = q.y;
    float body = (length(vec2((x - 0.17) / 0.69, y / 0.345)) - 1.0) * 0.35;
    float fork = max(max(x + 0.32, -0.72 - x - 0.6 * abs(y)), abs(y) + 0.69 * (x + 0.32) - 0.075);
    fork = max(fork, -0.94 - x);
    float dorsal = max(max(0.21 - y, y - 0.54), abs(x + 0.64 * y - 0.135) - 0.68 * (0.56 - y));
    float d = min(min(body, fork), dorsal);
    float stripe = y + 0.055 + 0.18 * (x - 0.23) * (x - 0.23);
    vec3 scales = mix(c0, c1, fillw(stripe, 0.25));
    scales = mix(scales, c2, fillw(stripe + 0.105, 0.2));
    float fin = max(abs(y - 0.38 * x + 0.11) - 0.075, abs(x - 0.06) - 0.16);
    scales = mix(scales, c0, fillw(fin, 0.13));
    vec3 col = mix(c1, scales, fillw(body, 0.4));
    float eye = length(q - vec2(0.55, 0.068));
    col = mix(col, c2, fillw(eye - 0.115, 0.12));
    col = mix(col, c0 * 0.18, fillw(eye - max(0.064, 0.52 * PIXEL), 0.07));
    return vec4(inked(col, d), fillw(d, 0.26));
  }`,
});

export const shoalSwell = defineShape({
  name: 'shoal-swell',
  about: 'A tapered shelf of rolling water with broken foam along its crest.',
  params: { phase: 0, chop: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float a = x * 13.0 - p_phase;
    float b = x * 24.0 + p_phase * 0.71;
    float wave = p_chop * (0.22 * sin(a) + 0.11 * sin(b) + 0.06 * sin(a + b));
    float lip = uv.y - wave;
    float rim = max(abs(x) - 0.97, abs(lip) - 0.43 * (1.0 - x*x));
    float crest = lip - 0.43 * (1.0 - x*x);
    vec3 water = mix(c0, c1, fillw(crest + 0.22 + 0.09 * sin(b), 0.18));
    float white = crest + 0.105 + 0.08 * cos(a) + 0.045 * sin(2.0 * b);
    water = mix(water, c2, fillw(-white, 0.15));
    return vec4(water, fillw(rim, 0.16));
  }`,
});
