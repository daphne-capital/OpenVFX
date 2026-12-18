import { defineShape } from '../core/index.ts';

// Evaluate the nearest cell on a moving lattice. Feather whole lamps by their
// centre, rather than clipping half a dot against the edge of the field.
export const scrollingDotGrid = defineShape({
  name: 'scrolling-dot-grid',
  about: 'A travelling lattice of round lamps with a rolling diagonal light wave.',
  params: { pitch: 0.22, travel: 0, phase: 0, pulse: 0.5, radius: 0.2, spread: 1.8, pin: 0.45, layer: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float halfStep = 0.5 * (1.0 - mod(floor(2.0 / p_pitch + 0.5), 2.0));
    vec2 drift = vec2(p_travel, 0.0) + vec2(halfStep);
    vec2 field = uv / 0.89;
    vec2 cell = floor(field / p_pitch - drift + 0.5);
    vec2 centre = (cell + drift) * p_pitch;
    vec2 q = field - centre;
    float window = 1.0 - smoothstep(1.0 - 0.5 * p_pitch, 1.0, abs(centre.x));
    if (abs(centre.y) > 1.0 - 0.45 * p_pitch || window * p_power < 0.025) {
      return vec4(c0, 0.0);
    }
    float angle = 6.2831853 * (PLAY + dot(centre, vec2(0.43, 0.32)) - p_phase);
    float beam = 0.5 + 0.5 * cos(angle);
    float wave = beam * beam;
    float energy = mix(1.0, 0.43 + 0.81 * wave, p_pulse);
    float r = p_pitch * p_radius * energy * window * p_power;
    float d = length(q);
    float tint = smoothstep(0.12, 0.9, beam);
    vec3 paint = mix(c0, c1, tint);
    if (p_layer < 0.5) {
      float reach = min(0.49 * p_pitch, r * p_spread);
      if (EDGE < 0.2) {
        float rim = d - min(reach, r * (0.95 + 0.22 * p_spread));
        return vec4(inked(paint, rim * 4.0), fillw(rim, p_pitch));
      }
      float haze = halo(d, max(0.001, reach)) * (1.0 - smoothstep(0.36, 0.5, d / p_pitch));
      return vec4(paint, haze * 0.74 * energy * window * p_power);
    }
    if (p_layer < 1.5) {
      float body = d - r;
      return vec4(mix(paint, c2, 0.22 * wave), fillw(body, p_pitch * 0.42));
    }
    float hot = length(q - vec2(-0.12, 0.12) * r) - r * p_pin;
    return vec4(paint, fillw(hot, p_pitch * 0.2));
  }`,
});
