import { defineShape } from '../core/define.ts';

export const caveMouth = defineShape({
  name: 'cave-entrance-blur',
  about: 'A broken stone vault, its soft projected silhouette, threshold fog and loose angular stones.',
  params: { layer: 0, opening: 0.55, height: 0.48, teeth: 0.19, mist: 0.12, tint: 0, blur: 0.063, swell: 0, gust: 0, eddy: 0 },
  glsl: `float pointOfRock(float x, float center, float span) {
  return max(0.0, 1.0 - abs(x - center) / span);
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.04;
  float a = abs(x);
  float seed = PLAY * 7.0;
  float chips = vnoise(uv * 13.0 + seed) - 0.5;
  float ledge = vnoise(uv * vec2(5.0, 7.0) - seed) - 0.5;
  float floorY = -0.52 + 0.042 * ledge + 0.026 * x;
  float rock = max(max(a - 0.83 + 0.24 * y, y - 0.81 + abs(x + 0.09) * 0.23),
                   max(y * 0.66 + abs(x - 0.035) - 0.91, floorY - y - 0.05));
  rock = max(rock + 0.115 * ledge + 0.057 * chips, a - 0.92 + 0.36 * abs(y + 0.42) + 0.035 * chips);
  // A shallow apron ties the scattered blocks back to the threshold.
  float apron = max(a - 0.87 + 0.055 * chips, abs(y + 0.55 + 0.027 * ledge) - 0.115 + 0.045 * a);
  rock = min(rock, apron);
  if (p_layer < 0.5) {
    float seam = vnoise(vec2(x * 6.0 + y * 2.7, y * 3.0) + seed);
    float facet = floor(clamp(seam + 0.18 * chips, 0.0, 0.99) * 5.0) / 5.0;
    float rim = smoothstep(-0.13, -0.03, rock) * smoothstep(-0.45, 0.75, y - x * 0.45);
    // Skylight catches upward-facing shelves, not just the thin outer rim.
    float shelf = smoothstep(0.35, 0.75, facet) * smoothstep(-0.56, 0.55, y - 0.35 * x);
    vec3 stone = mix(c1, c0, facet) * (0.26 + 0.36 * facet + 0.21 * p_tint);
    stone = mix(stone, c2 * (0.58 + 0.32 * p_tint), 0.72 * shelf);
    stone = mix(stone, c2, rim * 0.66);
    return vec4(inked(stone, rock), fillw(rock, 0.44));
  }
  if (p_layer < 1.5) {
    // A skewed, flattened vault with a few long pendants cutting into its roof.
    float q = (x + 0.07 * y - 0.025) / (p_opening + p_swell);
    float tooth = pointOfRock(q, -0.52, 0.115) + 0.52 * pointOfRock(q, -0.33, 0.07)
                + 0.36 * pointOfRock(q, 0.07, 0.08) + 0.84 * pointOfRock(q, 0.47, 0.13);
    float ceiling = p_height + p_swell - 0.2 * abs(q + 0.09) - 0.53 * max(0.0, abs(q) - 0.55) - p_teeth * tooth;
    float d = max(max((abs(q) - 1.0) * p_opening + 0.10 * y, y - ceiling), floorY - y);
    d += ledge * 0.095 + chips * 0.048;
    float penumbra = smoothstep(-p_blur * 1.8, p_blur, d);
    float depth = smoothstep(-0.36, 0.0, d + 0.08 * ledge);
    vec3 shade = mix(c1, c0, 0.36 * depth) * (0.022 + 0.15 * depth + 0.21 * p_tint);
    shade = mix(shade, c1, 0.4 * penumbra);
    float body = fillw(d, 0.33);
    if (EDGE > 0.2) body = mix(body, 1.0 - penumbra, 0.89);
    return vec4(inked(shade, d * 1.6), body);
  }
  if (p_layer < 2.5) {
    float haze = vnoise(vec2(4.5 * (x - p_gust), 13.0 * y + p_eddy) + seed);
    float wisp = y + 0.44 - 0.055 * sin(6.0 * x + 4.0 * p_eddy) - 0.08 * (haze - 0.5);
    float band = abs(wisp) - p_mist * (0.12 + haze) * (1.0 - a);
    float curl = abs(y + 0.35 + 0.052 * sin(8.0 * x - 4.0 * p_gust) - 0.04 * haze);
    float upper = curl - p_mist * (0.51 - abs(x - p_gust) + 0.2 * ledge);
    float fog = max(min(band, upper), a - p_opening - 0.12 + 0.1 * ledge);
    vec3 vapor = mix(c0, c2, clamp(haze + 0.25 * step(upper, band), 0.0, 1.0)) * (0.48 + 0.5 * haze);
    float density = fillw(fog, 0.56);
    if (EDGE > 0.2) density *= 0.33 + haze * 0.61;
    return vec4(inked(vapor, fog * 3.0), density);
  }
  // Unequal fractured blocks at either foot of the arch.
  float blocks = 2.0;
  float face = 0.0;
  for (int i = 0; i < 7; i++) {
    float f = float(i);
    float r = hash21(vec2(f, seed));
    float side = mod(f, 2.0) * 2.0 - 1.0;
    float span = (0.19 - 0.02 * f) * (0.86 + 0.28 * r);
    vec2 b = vec2(x * side - (0.7 - 0.068 * f + 0.11 * (r - 0.5)), y + 0.56 + 0.016 * f);
    float dist = max(max(abs(b.x + b.y * 0.22), b.y * 0.72 + abs(b.x - 0.03) * 0.64), max(-b.y * 2.6, b.y * 0.85)) - span;
    if (dist < blocks) {
      blocks = dist;
      face = step(0.03, b.y + b.x * 0.55) * 0.37 + step(span * 0.74, b.y + 0.25 * b.x) * 0.5;
    }
  }
  vec3 pebble = mix(c1, c2, face) * (0.19 + 0.64 * face + 0.15 * p_tint);
  return vec4(inked(pebble, blocks * 1.7), fillw(blocks, 0.23));
}`,
});
