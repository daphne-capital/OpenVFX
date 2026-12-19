import { defineShape } from '../core/define.ts';

// A comb of oblique ice needles on either side of a curved spine. Work in
// coordinates along each needle so its smaller offshoots follow the same bend.
export const windowRime = defineShape({
  name: 'window-rime',
  about: 'Fern ice on a vertical surface with a scalloped, receding wet edge.',
  params: { phase: 0, reach: 0, fans: 4, grain: 1, layer: 0 },
  glsl: `float frond(vec2 q, float salt) {
  float cell = floor(q.x + 0.5);
  float h = hash21(vec2(cell + salt, p_phase));
  float t = q.y / (0.66 + 0.64 * h);
  float x = q.x - cell + (h - 0.5) * 0.3 + 0.21 * sin(3.8 * t + h * 6.28);
  float a = abs(x);
  float side = step(0.0, x);
  float v = (t - a * (0.29 + 0.11 * h) - a * a * 0.16) * 7.5 + side * 0.43;
  float j = floor(v + 0.5);
  float len = (0.23 + 0.24 * hash21(vec2(cell + salt, j + side))) * (1.0 - t * t);
  float tip = clamp(1.0 - t, 0.0, 1.0);
  float rib = abs(v - j) * 0.13;
  float barbs = abs(fract((a - rib * 1.4) * 13.0) - 0.5) * 0.056;
  float needle = min(rib - 0.016 * p_grain, max(barbs - 0.007 * p_grain, rib - 0.044));
  float d = min(a - (0.012 + 0.042 * tip) * p_grain, max(needle, (a - len) * 0.36));
  return max(d, (t - 1.0) * 0.35);
}
vec4 shape(vec2 uv) {
  vec2 place = uv + vec2(p_phase, 2.4);
  float haze = vnoise(place * 5.0);
  float grit = vnoise(place * 26.0);
  float speck = hash21(floor(place * 95.0));
  vec2 box = abs(uv) - vec2(0.865, 0.835);
  float edge = max(box.x, box.y) - 0.048 + 0.043 * (grit - 0.5) + 0.062 * (haze - 0.5);
  vec2 offset = uv + vec2(0.056, 0.04);
  float wet = length(offset * vec2(0.96, 1.16)) + 0.127 * (haze - 0.5) + 0.044 * (grit - 0.5) - p_reach;
  float boundary = max(edge, -wet);
  float coat = fillw(boundary, 0.065);
  if (p_layer < 0.5) {
    float shine = abs(uv.x - uv.y * 0.34 + 0.48);
    float reflection = fillw(shine - 0.048, 0.06) + fillw(abs(shine - 0.092) - 0.009, 0.02);
    float rim = fillw(wet - 0.034, 0.045);
    vec3 ice = mix(c0, c1, clamp(0.09 + 0.55 * haze + 0.23 * grit + 0.13 * speck, 0.0, 1.0));
    ice = mix(ice, c2, 0.22 * reflection + 0.55 * rim);
    float opacity = EDGE > 0.2 ? 0.29 + 0.21 * haze + 0.19 * reflection + 0.25 * rim : 1.0;
    return vec4(inked(ice, boundary * 3.0), coat * opacity);
  }
  float side = sign(uv.y - 0.09 * sin(uv.x * 4.0));
  float t = 0.94 - uv.y * side;
  float stem = frond(vec2((uv.x + 0.17 * side * t) * p_fans + 0.22 * side, t), 7.0 * side);
  float flank = frond(vec2((uv.y - 0.24 * abs(uv.x)) * p_fans * 0.76, (0.96 - abs(uv.x)) * 1.95), 17.0);
  float d = min(stem, flank);
  float veins = fillw(d - 0.12 * PIXEL, 0.018);
  float sugar = fillw(1.01 - speck - 0.12 * grit + max(0.0, -edge) * 0.28, 0.04);
  vec3 frost = mix(c0, c1, 0.18 + 0.37 * haze);
  return vec4(mix(frost, c2, fillw(d + 0.007, 0.012)), coat * max(veins, sugar));
}`,
});

export const warmExhale = defineShape({
  name: 'warm-exhale',
  about: 'A narrow breath spreading into a rolling fan as it touches glass.',
  params: { phase: 0, roll: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = U;
  float head = -0.62 + 1.25 * (1.0 - pow(1.0 - t, 3.0));
  float tail = -0.9 + 1.29 * t * t;
  float s = clamp((uv.x - tail) / (head - tail), 0.0, 1.0);
  vec2 q = vec2(uv.x, uv.y - uv.x * 0.26);
  float cloud = vnoise(q * vec2(4.5, 3.2) + vec2(p_phase - 3.8 * t * p_roll, 2.0));
  float w = (0.055 + 0.52 * s) * (0.64 + 0.55 * cloud) * smoothstep(0.0, 0.2, t);
  float d = max(abs(q.y) - w, max(tail - uv.x, uv.x - head));
  d = max(d, length(vec2(max(0.0, uv.x - head + w * 0.52), q.y * 0.52)) - w * 0.55);
  float fade = smoothstep(0.42, 1.0, t);
  float cloudTip = length((q - vec2(head - 0.19, 0.02)) * vec2(1.1, 0.78)) - (0.16 + 0.17 * cloud) * smoothstep(0.0, 0.33, t);
  d = min(d, cloudTip) + 0.15 * fade;
  float holes = max(d, 0.95 * fade - cloud + 0.09);
  float a = EDGE > 0.2 ? halo(max(0.0, d), 0.19) * (0.28 + 0.62 * cloud) * (1.0 - fade) : fillw(holes, 0.13);
  return vec4(mix(c0, c1, cloud), a);
}`,
});
