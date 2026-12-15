// Full-screen flat opacity shape for transition.fade: no edge, no centre, no motion.
import { defineShape } from '../core/define.ts';

/**
 * A flat full-screen opacity wash. When `recoloured` is 0, draws c0 tinted toward c1 by `tint` (the theme's dark role
 * by default). When `recoloured` is 1, smoothly blends c0 -> c1 -> c2 across `phase` (0 fade-out, 0.5 hold, 1 fade-in)
 * so every colour in a game's colour list or stop ramp is seen across the transition.
 */
export const fadeScreen = defineShape({
  name: 'fade-screen',
  about: 'A flat full-screen colour wash with no shape or motion. Animate alpha for a plain fade.',
  params: { recoloured: 0, tint: 0, phase: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec3 plain = mix(c0, c1, clamp(p_tint, 0.0, 1.0));
  float p = clamp(p_phase, 0.0, 1.0);
  vec3 custom = p < 0.5
    ? mix(c0, c1, smoothstep(0.0, 0.5, p))
    : mix(c1, c2, smoothstep(0.5, 1.0, p));
  return vec4(mix(plain, custom, step(0.5, p_recoloured)), 1.0);
}`,
});
