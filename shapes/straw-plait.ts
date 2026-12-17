import { defineShape } from '../core/define.ts';

/** Three bundles of split stems. A double-frequency depth wave alternates
 * which bundle is on top at successive meetings of the sine curves. */
export const strawPlait = defineShape({
  name: 'straw-plait',
  about: 'A plait growing down from a tied end, with loose, split straw below the last tuck.',
  params: { front: 0, beats: 8, spread: 0.54, radius: 0.15, thickness: 0.075, fray: 0.06, bow: 0, natural: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (0.70 - uv.y) / 1.40;
  float lock = clamp(t, 0.0, p_front);
  float loose = max(0.0, t - p_front);
  float split = smoothstep(0.0, 0.62, loose);
  float end = max(-t, t - 1.0);
  float brush = smoothstep(-0.015, 0.16, end);
  float wave = lock * p_beats * 1.04719755;
  float arc = p_bow * sin(3.14159265 * t);
  float best = -10.0;
  vec3 colour = c0;
  float dist = 2.0;
  for (int i = 0; i < 3; ++i) {
    float k = float(i);
    float a = wave + k * 2.0943951;
    float side = sin(a);
    float depth = sin(2.0 * a);
    float x = arc + side * (p_radius + p_spread * split * (1.0 - 0.18 * brush) + brush * 0.075);
    x += split * 0.045 * sin(5.0 * t + k * 3.0 + PLAY * 6.0);
    float slope = p_radius * cos(a) * p_beats * 0.748;
    float band = p_thickness * (1.0 + 0.12 * depth) * (1.0 - 0.48 * brush);
    band *= mix(sqrt(1.0 + slope * slope), 1.0, smoothstep(0.0, 0.1, max(loose, -t)));
    float q = (uv.x - x) / band;
    float rib = q * 2.5 + 0.09 * sin(17.0 * t + k) + 0.5;
    float fibre = fract(rib);
    float cut = p_fray * sin(9.3 * floor(rib) + 4.1 * k + PLAY * 5.0);
    float tip = end - 0.113 - cut;
    float d = max(abs(uv.x - x) - band, tip);
    d = max(d, min((0.09 - min(fibre, 1.0 - fibre)) * band, end - 0.018));
    float rank = d <= 0.0 ? depth - 0.7 * abs(q) : -3.0 - d;
    if (rank > best) {
      best = rank;
      vec3 dye = i == 0 ? c0 : (i == 1 ? c1 : c2);
      vec3 straw = mix(dye, c0, 0.08 + 0.68 * p_natural);
      float sheen = 0.74 + 0.20 * depth + 0.16 * fibre;
      sheen *= 1.0 - 0.40 * smoothstep(0.52, 1.0, abs(q));
      colour = straw * sheen + 0.24 * straw * (1.0 - smoothstep(0.0, 0.17, abs(fibre - 0.68)));
      dist = d;
    }
  }
  return vec4(inked(colour, dist * 3.8), fillw(dist, 0.065));
}`,
});
