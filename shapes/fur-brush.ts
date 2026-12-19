import { defineShape } from '../core/define.ts';

export const furBrush = defineShape({
  name: 'fur-brush',
  about: 'Combed locks along a bent brush, with longer guard hairs and a travelling change of pigment.',
  params: { layer: 0, depth: 0.37, bend: 0.16, locks: 11, seed: 0, front: 0, blend: 0.23, gloss: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.x + 0.88) / 1.76;
  float x = clamp(t, 0.0, 1.0);
  float spine = -p_bend * sin(6.283185 * x) - 0.06 * cos(3.141593 * x);
  float y = uv.y - spine;
  float body = pow(max(0.0, sin(3.141593 * x)), 0.69) * (0.53 + 0.86 * x);
  float depth = p_depth * body;
  float seed = p_seed * 11.0;
  // Locks fan out from the spine and sweep back into the tip.
  float v = y / (0.15 + depth) + 0.047 * sin(15.0*x + 7.0*y + seed);
  float detail = min(p_locks, 0.30 / max(PIXEL, 0.001));
  float comb = v * detail + seed;
  float row = floor(comb);
  float h = hash21(vec2(row, seed));
  float lane = fract(comb) - 0.5;
  float grain = x * 5.4 - 2.9 * abs(v) + h;
  float lock = fract(grain + 0.51 * abs(lane));
  float tooth = pow(1.0 - abs(lane)*2.0, 1.6);
  float tip = tooth * smoothstep(0.0, 0.85, lock);
  float sweep = x * (5.0 + p_locks * 0.21) - 1.8 * abs(v) + 0.27 * sin(15.0*x + seed) + 0.34 * v;
  float tu = fract(sweep + 0.09 * sin(19.0 * v + 8.0 * x + seed));
  float tuft = smoothstep(0.0, 0.88, tu) * (1.0 - smoothstep(0.88, 1.0, tu));
  float fuzz = sin(62.0 * v + seed + 8.0*x) * 0.026 + 0.036 * sin(39.0*x + seed);
  float border = depth * (0.84 + 0.24 * tuft + fuzz + 0.13 * tip);
  float d = max(abs(y) - border, abs(uv.x) - 0.88);
  float fibre = sin(comb * 17.0 + 3.4 * sin(8.0*x + seed)) * (1.0 - smoothstep(0.005, 0.035, PIXEL));
  float distanceAlong = x - 0.11 * abs(v) + 0.04 * (h-0.5) + 0.025 * fibre;
  float tint = smoothstep(-p_blend, p_blend, p_front - distanceAlong);
  float band = 4.0 * tint * (1.0 - tint);
  vec3 dye = mix(c0, c1, tint);
  float lightSide = smoothstep(-0.72, 0.56, v);
  float shade = 0.36 + 0.29 * lightSide + 0.23 * lock + 0.07 * fibre + 0.14 * tuft;
  vec3 coat = mix(dye, c2, 0.10 + 0.41 * band);
  if (p_layer < 0.5) {
    return vec4(inked(coat * shade, d * 1.9), fillw(d, 0.18));
  }
  if (p_layer < 1.5) {
    float cut = (abs(lane) - 0.46 * (1.0 - lock * lock)) * (0.15 + depth) / p_locks;
    float edge = max(cut, d - depth * (0.025 + 0.075 * h));
    vec3 hair = mix(dye, c2, 0.09 + 0.53 * band + 0.16 * h);
    return vec4(hair * (shade + 0.20 * lock + 0.09 * h), fillw(edge, 0.035));
  }
  float streak = abs(lane + 0.15 - 0.11 * lock) - p_gloss * (0.14 + 0.18 * band);
  float ends = abs(lock - 0.60) - 0.32 * (0.5 + h);
  float highlight = max(max(streak, ends) * (0.15 + depth) / p_locks, d + 0.012);
  return vec4(mix(dye, c2, 0.55 + 0.42 * band), fillw(highlight, 0.018));
}`,
});
