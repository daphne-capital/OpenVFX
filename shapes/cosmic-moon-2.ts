// The Moon rising behind a line of pines: a disc whose colour, softness and craters are set from the effect.
import { defineShape } from '../core/define.ts';

/**
 * A moon disc seen above a horizon at world height 0, with a row of dark pines standing on it. The quad is centred at
 * world height `cy`, so the shape knows where the horizon is inside it. Below the horizon nothing is drawn; between
 * the horizon and the treetops the disc shows as a dark silhouette; above, as the moon. `pale` turns the disc from
 * the low warm colour `c0` to the high pale one `c1`, and `soft` is how blurred its edge is (low air scatters it).
 * `c2` tints the seas and the rim. `maria` is how dark the grey seas on the disc are, `tree` the height of the pines in units
 * (0 for none) and `pitch` the width of one pine.
 */
export const risingMoon = defineShape({
  name: 'cosmic-moon-rising',
  about: 'A moon disc that changes from a warm low colour to a pale high one, softer near the horizon, rising behind pine silhouettes.',
  params: { radius: 0.72, cy: 0, pale: 0, soft: 0.2, maria: 0.5, tree: 1, pitch: 0.9 },
  glsl: `float pineTop(float x) {
  float cell = floor(x / p_pitch);
  float f = fract(x / p_pitch);
  float hgt = p_tree * (0.55 + 0.45 * hash21(vec2(cell, 3.0 + PLAY * 13.0)));
  float tent = 1.0 - abs(2.0 * f - 1.0);
  return max(0.0, hgt * (pow(tent, 0.85) + 0.07 * sin(tent * 17.0))) + 0.12;
}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float hard = fill(d);
  float blur = 1.0 - smoothstep(-p_soft, 0.0, d);
  float disc = mix(hard, blur, clamp(EDGE * 1.5, 0.0, 1.0));
  // The surface: the seas are darker patches, the rim takes the third colour.
  float sea = smoothstep(0.45, 0.72, fbm(uv * 2.6 + PLAY * 7.0));
  vec3 rgb = mix(c0, c1, p_pale);
  rgb = mix(rgb, mix(rgb, c2, 0.7) * 0.85, 0.7 * p_maria * sea);
  rgb = mix(rgb, c2, 0.45 * smoothstep(0.55, 1.0, r / max(p_radius, 0.001)));
  // World position: the horizon is at height 0.
  float wy = p_cy + uv.y * SIZE.y;
  float wx = uv.x * SIZE.x;
  float s = max(SIZE.y, 0.001);
  float tree = fill((wy - pineTop(wx)) / s);
  float above = fill(-wy / s);
  vec3 dark = c0 * 0.12;
  float shade = tree * step(0.001, p_tree);
  shade = max(shade, fill((wy - 0.12) / s));
  return vec4(mix(rgb, dark, shade), disc * above);
}`,
});
