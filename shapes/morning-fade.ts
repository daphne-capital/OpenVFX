import { defineShape } from '../core/index.ts';

// The light enters from just beyond the top edge. Project onto a line across
// the fan so neighbouring shafts keep the same vanishing point on wide views.
export const morningFade = defineShape({
  name: 'morning-fade',
  about: 'Low morning sunlight, with a diffuse veil, a fan of shafts and a bright shoulder.',
  params: { layer: 0, side: -0.6, spread: 1, tilt: 0.7, rays: 6, rise: 2, soft: 1, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = clamp(T / p_rise, 0.0, 1.0);
    float open = smoothstep(0.0, 1.0, t);
    float depth = 1.28 - uv.y;
    float x = (uv.x - p_side) * ASPECT;
    float along = x - p_tilt * depth;
    float across = along / (depth + 0.36);
    float r = length(vec2(x * 0.72, depth - 0.18)) / p_spread;
    float bloom = exp(-r * r * 1.35);
    if (p_layer < 0.5) {
      float air = exp(-0.58 * depth - 0.42 * abs(along) / p_spread);
      float wash = 0.12 + 0.84 * air + 0.38 * bloom;
      return vec4(mix(c0, c1, bloom * 0.42), wash * open);
    }
    if (p_layer < 1.5) {
      float phase = PLAY * 5.8 + p_drift * 0.14 * sin(T * 0.65);
      float band = across * p_rays + phase;
      float waves = 0.5 + 0.3 * sin(4.2 * band) + 0.2 * sin(7.1 * band + 2.0);
      float stripe = smoothstep(0.32, 0.54 + 0.43 * p_soft, waves);
      float fan = exp(-2.9 * across * across / (p_spread * p_spread));
      float reach = 1.0 - smoothstep(0.35, 2.95, depth);
      float reveal = smoothstep(0.08 + 0.12 * depth, 1.0, t);
      return vec4(mix(c0, c1, 0.35 * stripe), stripe * fan * reach * reveal);
    }
    float glow = 0.86 * exp(-4.6 * r * r) + 0.19 * exp(-2.3 * r);
    return vec4(mix(c0, c1, bloom * bloom), glow * smoothstep(0.16, 1.0, t));
  }`,
});
