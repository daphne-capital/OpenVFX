// Full-screen flash shapes for fx.post: an instant colour-role wash (`flashWash`), a lingering warm peripheral edge
// vignette (`flashEdge`), and an anchored optical glare (`flashBloom`).
import { defineShape } from '../core/define.ts';

export const flashWash = defineShape({
  name: 'flash-wash',
  about:
    'A full-screen flash wash blending core, primary and secondary by p_mix, with a subtle radial sheen and per-play directional shimmer.',
  params: {
    /** Blend from c0 (0) through c1 (1) to c2 (2). */
    mix: 0,
    /** Gentle outer-edge tinting toward c2 so even a core flash keeps chromatic warmth and reads on light backdrops. */
    tint: 0.2,
    /** Per-play angle offset, 0..1. */
    seed: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float r = length(q) / max(length(vec2(ASPECT, 1.0)), 1.0);
  float ang = atan(q.y, q.x);
  float shimmer = 0.08 * sin(ang * 2.0 + p_seed * 6.2831853) * r;
  float t = clamp(p_mix + p_tint * smoothstep(0.0, 0.72, r) + shimmer, 0.0, 1.0);
  // Some light-backdrop palettes darken the core. Keep a luminous centre without dropping its colour.
  float invert = smoothstep(0.0, 0.25, length(c1) - length(c0));
  t = mix(t, max(t, 0.85 - 0.8 * r), invert);
  float outer = smoothstep(0.38, 0.92, r) * p_tint;
  vec3 col = mix(mix(c0, c1, t), c2, mix(outer, 1.0, max(0.0, p_mix - 1.0)));
  float a = clamp(1.0 - 0.08 * r * r + shimmer * 0.45, 0.0, 1.0);
  return vec4(col, a);
}`,
});

export const flashEdge = defineShape({
  name: 'flash-edge',
  about:
    'A warm peripheral edge glow that keeps the screen centre clear and lingers briefly after a screen flash. Also ' +
    'serves as a calm reduced-motion screen cue.',
  params: {
    /** How far inward the edge glow reaches, 0.1..0.85. */
    width: 0.48,
    /** Per-play directional warmth variation, 0..1. */
    seed: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float maxR = length(vec2(ASPECT, 1.0));
  float r = length(q) / max(maxR, 1.0);
  // Smooth superellipse follows the rectangular screen frame without any sharp 45-degree diagonal crease.
  float squircle = pow(pow(abs(uv.x), 3.4) + pow(abs(uv.y), 3.4), 1.0 / 3.4);
  float edge = mix(r, squircle, 0.62);
  float inner = clamp(0.76 - p_width * 0.54, 0.22, 0.72);
  float mask = smoothstep(inner, 1.04, edge);
  float ang = atan(q.y, q.x);
  float glowVar = 0.82 + 0.18 * cos(ang * 2.0 + p_seed * 6.2831853);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.72, mask));
  return vec4(col, clamp(pow(mask, 1.45) * glowVar, 0.0, 1.0));
}`,
});

export const flashBloom = defineShape({
  name: 'flash-bloom',
  about:
    'An anchored optical glare radiating from the effect origin with a soft rotated anamorphic flare, layered over a ' +
    'screen flash for impact or camera punch.',
  params: {
    /** Reach of the glare in normalised screen height units. */
    radius: 0.95,
    /** Per-play rotation of the soft anamorphic sheen, 0..1. */
    seed: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q) / max(p_radius, 0.1);
  float core = pow(clamp(1.0 - r, 0.0, 1.0), 2.0);
  // Smooth Gaussian anamorphic lens flare rotated by seed (zero sharp centre diamond).
  vec2 rq = rot2(p_seed * 6.2831853) * (q / max(p_radius, 0.1));
  float flare = exp(-rq.y * rq.y * 22.0 - rq.x * rq.x * 2.2) * 0.34;
  float a = clamp(core + flare * clamp(1.0 - r * 0.85, 0.0, 1.0), 0.0, 1.0);
  vec3 col = mix(c1, max(c0, c1), smoothstep(0.12, 0.82, core));
  return vec4(col, a);
}`,
});
