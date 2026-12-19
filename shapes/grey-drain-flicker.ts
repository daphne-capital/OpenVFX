import { defineShape } from '../core/define.ts';

/** An uneven film exposure. The corners lose their dye before the central strip. */
export const silverFrame = defineShape({
  name: 'grey-drain-flicker-film',
  about: 'A band of dye closing between two grainy silver shoulders, then a neutral exposure.',
  params: { layer: 0, phase: 0, drain: 0, grain: 0.1, falloff: 0.5, tint: 0, still: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.08 * sin(p_phase), 0.04 * cos(p_phase));
  float r = dot(q, q);
  float vignette = smoothstep(0.08, 1.85, r);
  float silver = vnoise(q * vec2(4.0, 2.2) + p_phase);
  float dust = hash21(floor(q * vec2(215.0 * ASPECT, 215.0)) + p_phase);
  float grain = p_grain * (dust - 0.5 + 0.38 * (silver - 0.5));
  float slope = q.y + 0.17 * q.x + 0.13 * (silver - 0.5);
  float distanceToGate = abs(slope) + 0.36 * q.x * q.x;
  float front = 1.8 - 2.12 * p_drain;
  float bleach = mix(smoothstep(front - 0.27, front + 0.27, distanceToGate), p_drain, p_still);
  vec3 dye = mix(c1, c0, smoothstep(-0.76, 0.12, slope));
  dye = mix(dye, c2, smoothstep(0.08, 0.74, slope));
  float luma = 0.213 * dye.r + 0.715 * dye.g + 0.072 * dye.b;
  vec3 grey = mix(vec3(0.36 + 0.34 * luma), dye, p_tint);
  float shade = 1.0 - p_falloff * vignette;
  if (p_layer < 0.5) {
    float edge = 4.0 * bleach * (1.0 - bleach);
    return vec4(dye * (shade + grain), (1.0 - bleach) * (0.63 + 0.37 * edge));
  }
  if (p_layer < 1.5) return vec4(grey * (shade + grain), bleach);
  return vec4(grey * (shade + 1.6 * grain), bleach * (0.84 + 0.16 * vignette));
}`,
});
